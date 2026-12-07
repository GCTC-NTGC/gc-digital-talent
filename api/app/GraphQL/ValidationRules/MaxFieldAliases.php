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
use GraphQL\Validator\QueryValidationContext;
use GraphQL\Validator\Rules\ValidationRule;

/**
 * Blocks requesting the same field under many aliases, e.g. { a: skills { id } b: skills { id } ... z: skills { id } }.
 */
class MaxFieldAliases extends ValidationRule
{
    // The app needs 3: pool skills, essential skills and asset skills under one pool.
    public const MAX_ALIASES = 3;

    // Enum label lookups: no database work, and one page requests 13 at once.
    public const MAX_ALIASES_BY_FIELD = ['localizedEnumOptions' => 50, 'localizedEnumStrings' => 50];

    public function getVisitor(QueryValidationContext $context): array
    {
        // @phpstan-ignore-next-line NodeVisitor does not know about the mapping between node kind and node type
        return [
            NodeKind::OPERATION_DEFINITION => function (OperationDefinitionNode $operation) use ($context): void {
                $this->checkSelectionSets($context, [$operation->selectionSet], []);
            },
        ];
    }

    /**
     * Checks one level of the result. Fields with the same name or alias are merged into one result, so their selections are checked together.
     *
     * @param  SelectionSetNode[]  $selectionSets
     * @param  array<string, true>  $checkedGroups  groups of fields already checked, so a fragment used many times is only checked once
     * @return array<string, true> $checkedGroups, plus the groups checked here
     */
    private function checkSelectionSets(QueryValidationContext $context, array $selectionSets, array $checkedGroups): array
    {
        [$allFields] = $this->collectFields($context, $selectionSets, []);

        /** @var array<string, FieldNode[]> $fieldsByResultKey */
        $fieldsByResultKey = [];
        foreach ($allFields as $field) {
            $fieldsByResultKey[($field->alias ?? $field->name)->value][] = $field;
        }

        // Fields sharing a result key always have the same name (another rule rejects anything else).
        /** @var array<string, string[]> $resultKeysByField */
        $resultKeysByField = [];
        foreach ($fieldsByResultKey as $resultKey => $fields) {
            $resultKeysByField[$fields[0]->name->value][] = $resultKey;
        }

        foreach ($resultKeysByField as $fieldName => $resultKeys) {
            $maxAliases = self::MAX_ALIASES_BY_FIELD[$fieldName] ?? self::MAX_ALIASES;
            if (count($resultKeys) > $maxAliases) {
                $context->reportError(new Error(
                    "Field \"{$fieldName}\" cannot be requested under more than {$maxAliases} aliases.",
                    $fieldsByResultKey[$resultKeys[0]],
                ));
            }
        }

        return array_reduce($fieldsByResultKey, function (array $checked, array $fields) use ($context): array {
            $childSets = [];
            foreach ($fields as $field) {
                if ($field->selectionSet !== null) {
                    $childSets[] = $field->selectionSet;
                }
            }
            $group = implode(',', array_map('spl_object_id', $fields));
            if ($childSets === [] || isset($checked[$group])) {
                return $checked;
            }

            return $this->checkSelectionSets($context, $childSets, $checked + [$group => true]);
        }, $checkedGroups);
    }

    /**
     * Fields of the given selection sets, with fragments expanded.
     *
     * @param  SelectionSetNode[]  $selectionSets
     * @param  array<string, true>  $expandedFragments  each fragment adds the same fields, so it is expanded once
     * @return array{FieldNode[], array<string, true>} the fields, and $expandedFragments plus the fragments expanded here
     */
    private function collectFields(QueryValidationContext $context, array $selectionSets, array $expandedFragments): array
    {
        $selections = array_merge(...array_map(fn (SelectionSetNode $set) => iterator_to_array($set->selections), $selectionSets));

        return array_reduce($selections, function (array $collected, SelectionNode $selection) use ($context): array {
            [$fields, $expanded] = $collected;

            if ($selection instanceof FieldNode) {
                return [[...$fields, $selection], $expanded];
            }

            if ($selection instanceof InlineFragmentNode) {
                [$inner, $expanded] = $this->collectFields($context, [$selection->selectionSet], $expanded);

                return [[...$fields, ...$inner], $expanded];
            }

            if ($selection instanceof FragmentSpreadNode) {
                $name = $selection->name->value;
                $fragment = $context->getFragment($name);
                if ($fragment === null || isset($expanded[$name])) {
                    return $collected;
                }
                [$inner, $expanded] = $this->collectFields($context, [$fragment->selectionSet], $expanded + [$name => true]);

                return [[...$fields, ...$inner], $expanded];
            }

            return $collected;
        }, [[], $expandedFragments]);
    }
}
