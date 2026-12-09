<?php

namespace App\GraphQL\ValidationRules;

use GraphQL\Error\Error;
use GraphQL\Language\AST\FieldNode;
use GraphQL\Language\AST\FragmentSpreadNode;
use GraphQL\Language\AST\InlineFragmentNode;
use GraphQL\Language\AST\NodeKind;
use GraphQL\Language\AST\OperationDefinitionNode;
use GraphQL\Language\AST\SelectionNode;
use GraphQL\Language\AST\SelectionSetNode;
use GraphQL\Type\Definition\HasFieldsType;
use GraphQL\Type\Definition\ListOfType;
use GraphQL\Type\Definition\NamedType;
use GraphQL\Type\Definition\Type;
use GraphQL\Validator\QueryValidationContext;
use GraphQL\Validator\Rules\ValidationRule;

/**
 * Blocks queries that loop back into a list of a type they are already inside,
 * e.g. skills { families { skills { id } } }.
 */
class NoListCycles extends ValidationRule
{
    public function getVisitor(QueryValidationContext $context): array
    {
        // @phpstan-ignore-next-line NodeVisitor does not know about the mapping between node kind and node type
        return [
            NodeKind::OPERATION_DEFINITION => function (OperationDefinitionNode $operation) use ($context): void {
                $rootType = $context->getSchema()->getOperationType($operation->operation);
                if ($rootType !== null) {
                    $this->checkSelectionSet($context, $operation->selectionSet, $rootType, [], []);
                }
            },
        ];
    }

    /**
     * @param  array<string, true>  $typesOnPath  types already above this point in the query
     * @param  array<string, true>  $checkedFragments  fragments already checked, so a fragment used many times is only checked once
     * @return array<string, true> $checkedFragments, plus the fragments checked here
     */
    private function checkSelectionSet(
        QueryValidationContext $context,
        SelectionSetNode $selectionSet,
        Type $parentType,
        array $typesOnPath,
        array $checkedFragments,
    ): array {
        return array_reduce(
            iterator_to_array($selectionSet->selections),
            fn (array $checked, SelectionNode $selection) => $this->checkSelection($context, $selection, $parentType, $typesOnPath, $checked),
            $checkedFragments,
        );
    }

    /**
     * @param  array<string, true>  $typesOnPath  types already above this point in the query
     * @param  array<string, true>  $checkedFragments  fragments already checked
     * @return array<string, true> $checkedFragments, plus the fragments checked here
     */
    private function checkSelection(
        QueryValidationContext $context,
        SelectionNode $selection,
        Type $parentType,
        array $typesOnPath,
        array $checkedFragments,
    ): array {
        $schema = $context->getSchema();

        if ($selection instanceof InlineFragmentNode) {
            $type = $selection->typeCondition !== null
                ? $schema->getType($selection->typeCondition->name->value)
                : $parentType;

            return $this->checkSelectionSet($context, $selection->selectionSet, $type ?? $parentType, $typesOnPath, $checkedFragments);
        }

        if ($selection instanceof FragmentSpreadNode) {
            $name = $selection->name->value;
            $fragment = $context->getFragment($name);
            // Marked checked before it is walked, which also stops fragments that include themselves.
            $key = $name.':'.implode(',', array_keys($typesOnPath));
            if ($fragment === null || isset($checkedFragments[$key])) {
                return $checkedFragments;
            }
            $type = $schema->getType($fragment->typeCondition->name->value);

            return $this->checkSelectionSet($context, $fragment->selectionSet, $type ?? $parentType, $typesOnPath, $checkedFragments + [$key => true]);
        }

        if (! $selection instanceof FieldNode || $selection->selectionSet === null) {
            return $checkedFragments;
        }

        // Skip fields we can't look up: typos (another rule reports them)
        // and built-in fields like __schema, which can't reach any data.
        if (! $parentType instanceof HasFieldsType || ! $parentType instanceof NamedType || ! $parentType->hasField($selection->name->value)) {
            return $checkedFragments;
        }

        $fieldType = $parentType->getField($selection->name->value)->getType();
        $namedType = Type::getNamedType($fieldType);
        $typeName = $namedType->name();

        if (Type::getNullableType($fieldType) instanceof ListOfType && isset($typesOnPath[$typeName])) {
            $context->reportError(new Error(
                "Field \"{$parentType->name()}.{$selection->name->value}\" cannot list {$typeName} again inside {$typeName}.",
                [$selection],
            ));

            return $checkedFragments;
        }

        return $this->checkSelectionSet($context, $selection->selectionSet, $namedType, $typesOnPath + [$typeName => true], $checkedFragments);
    }
}
