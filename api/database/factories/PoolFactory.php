<?php

namespace Database\Factories;

use App\Enums\AreaOfSelectionCriteria;
use App\Enums\AreaOfSelectionExclusionReason;
use App\Enums\AreaOfSelectionScope;
use App\Enums\AssessmentStepType;
use App\Enums\IndeterminateType;
use App\Enums\JobPosterArchiveType;
use App\Enums\OfficePresence;
use App\Enums\OperationalRequirement;
use App\Enums\PoolAreaOfSelection;
use App\Enums\PoolLanguage;
use App\Enums\PoolOpportunityLength;
use App\Enums\PoolSelectionLimitation;
use App\Enums\PoolSkillType;
use App\Enums\PositionDuration;
use App\Enums\ProcessIntent;
use App\Enums\ProvinceOrTerritory;
use App\Enums\SecurityStatus;
use App\Enums\SelectionScope;
use App\Enums\SkillCategory;
use App\Enums\SkillLevel;
use App\Enums\SpecificStaffingType;
use App\Models\Classification;
use App\Models\Community;
use App\Models\Department;
use App\Models\GeneralQuestion;
use App\Models\JobPosterArchive;
use App\Models\Location;
use App\Models\Pool;
use App\Models\ScreeningQuestion;
use App\Models\Skill;
use App\Models\User;
use App\Models\WorkStream;
use LogicException;

class PoolFactory extends BaseFactory
{
    /**
     * The name of the factory's corresponding model.
     *
     * @var string
     */
    protected $model = Pool::class;

    /**
     * Define the model's default state.
     *
     * @return array
     */
    public function definition()
    {
        $classification = $this->firstOrCreate(Classification::class);
        $department = $this->firstOrCreate(Department::class);
        $community = $this->firstOrCreate(Community::class);

        $name = $this->faker->unique()->company();

        // this is essentially the draft state
        return [
            'name' => $this->faker->localizedString($name),
            'classification_id' => $classification->id,
            'department_id' => $department->id,
            'community_id' => $community->id,
        ];
    }

    /**
     * Indicate that the pool is draft.
     */
    public function draft(): self
    {
        return $this->state(function (array $attributes) {
            $hasSpecialNote = $this->faker->boolean();

            return [
                'published_at' => null,
                'process_number' => $this->faker->word(),
                'contact_email' => $this->faker->email(),
                'opportunity_length' => $this->faker->enum(PoolOpportunityLength::class),
                'area_of_selection' => $this->faker->enum(PoolAreaOfSelection::class),
                'operational_requirements' => $this->faker->enums(OperationalRequirement::class, 2),
                'key_tasks' => $this->faker->localizedString(null, 'paragraph', true),
                'your_impact' => $this->faker->localizedString(null, 'paragraph', true),
                'what_to_expect' => $this->faker->localizedString(null, 'paragraph', true),
                'what_to_expect_admission' => $this->faker->localizedString(null, 'paragraph', true),
                'about_us' => $this->faker->localizedString(null, 'paragraph', true),
                'special_note' => $hasSpecialNote ? $this->faker->localizedString(null, 'paragraph', true) : null,
                'security_clearance' => $this->faker->enum(SecurityStatus::class),
                'advertisement_language' => $this->faker->enum(PoolLanguage::class),
                'is_remote' => $this->faker->boolean(),
                'is_hidden' => false,
                'advertisement_location' => function ($attributes) {
                    if ($attributes['is_remote']) {
                        return null;
                    }

                    return $this->faker->localizedString(null, 'country');
                },
                'work_stream_id' => function ($attributes) {
                    $community = Community::find($attributes['community_id']);

                    return $community
                        ->workStreams()
                        ->inRandomOrder()
                        ->firstOr(fn () => WorkStream::factory()->for($community)->create())
                        ->id;
                },
                'selection_scope' => $this->faker->enum(SelectionScope::class),
                'area_of_selection_scope' => $this->faker->enum(AreaOfSelectionScope::class),
                'area_of_selection_exclusion_reason' => function (array $attributes) {
                    return $attributes['area_of_selection_scope'] === AreaOfSelectionScope::EXCEPTION->name
                        ? $this->faker->enum(AreaOfSelectionExclusionReason::class)
                        : null;
                },
                'area_of_selection_criteria' => function (array $attributes) {
                    return $this->needsCustomAreaOfSelection($attributes['area_of_selection_scope'])
                        ? $this->faker->enums(AreaOfSelectionCriteria::class)
                        : null;
                },
                'custom_area_of_selection' => function (array $attributes) {
                    return $this->needsCustomAreaOfSelection($attributes['area_of_selection_scope'])
                        ? $this->faker->localizedString()
                        : null;
                },
                'position_duration' => $this->faker->enums(PositionDuration::class, 1),
                'indeterminate_staffing_type' => function (array $attributes) {
                    return in_array(PositionDuration::PERMANENT->name, $attributes['position_duration'])
                        ? $this->faker->enums(IndeterminateType::class, 1)
                        : null;
                },
                'specific_staffing_type' => function (array $attributes) {
                    return in_array(PositionDuration::TEMPORARY->name, $attributes['position_duration'])
                        ? $this->faker->enums(SpecificStaffingType::class, 2)
                        : null;
                },
                'employment_length_years' => function (array $attributes) {
                    return in_array(PositionDuration::TEMPORARY->name, $attributes['position_duration'])
                        ? $this->faker->numberBetween(0, 5)
                        : null;
                },
                'employment_length_months' => function (array $attributes) {
                    return in_array(PositionDuration::TEMPORARY->name, $attributes['position_duration'])
                        ? $this->faker->numberBetween(0, 12)
                        : null;
                },
                'process_intent' => ProcessIntent::POOL_CANDIDATES->name,
                'office_presence' => $this->faker->enums(OfficePresence::class, 1),
                'selection_limitations' => function (array $attributes) {
                    $possibleLimitations = match ($attributes['area_of_selection']) {
                        PoolAreaOfSelection::EMPLOYEES->name => PoolSelectionLimitation::limitationsForEmployees(),
                        PoolAreaOfSelection::PUBLIC->name => PoolSelectionLimitation::limitationsForPublic(),
                        default => []
                    };

                    return $this->faker->randomElements(
                        array_column($possibleLimitations, 'name'),
                        $this->faker->numberBetween(0, count($possibleLimitations))
                    );
                },
                'at_level' => function (array $attributes) {
                    return in_array(
                        PoolSelectionLimitation::AT_LEVEL_ONLY->name,
                        $attributes['selection_limitations'] ?? []
                    );
                },
            ];
        });
    }

    /**
     * Does the area of selection scope require a custom area of selection?
     */
    private function needsCustomAreaOfSelection(string $scope): bool
    {
        return in_array($scope, [
            AreaOfSelectionScope::EXCEPTION->name,
            AreaOfSelectionScope::CUSTOM->name,
        ]);
    }

    /**
     * Indicate that the pool is published.
     */
    public function published(): self
    {
        return $this->draft()->state([
            'published_at' => $this->faker->dateTimeBetween('-30 days', '-1 days'),
            'closing_date' => $this->faker->dateTimeBetween('+1 month', '+6 months'),
        ])->afterCreating(function (Pool $pool) {
            $hasEssentialTechnical = $pool->poolSkills()
                ->where('type', PoolSkillType::ESSENTIAL->name)
                ->whereHas('skill', fn ($q) => $q->where('category', SkillCategory::TECHNICAL->name))
                ->exists();

            if ($hasEssentialTechnical) {
                return; // already satisfied
            }

            $existingSkillIds = $pool->poolSkills()->pluck('skill_id')->all();

            $skill = Skill::where('category', SkillCategory::TECHNICAL->name)
                ->whereNotIn('id', $existingSkillIds)
                ->inRandomOrder()
                ->first();

            if (! $skill) {
                $skill = Skill::factory()->create([
                    'category' => SkillCategory::TECHNICAL->name,
                ]);
            }

            $pool->poolSkills()->firstOrCreate(
                ['skill_id' => $skill->id],
                [
                    'type' => PoolSkillType::ESSENTIAL->name,
                    'required_skill_level' => $this->faker->enum(SkillLevel::class),
                ]
            );

            $pool
                ->load(JobPosterArchive::$generationEagerLoads)
                ->storeArchive(JobPosterArchiveType::PUBLISHED);
        });
    }

    /**
     * Indicate that the pool is closed.
     */
    public function closed(): self
    {
        return $this->published()->state([
            'published_at' => $this->faker->dateTimeBetween('-6 months', '-2 months'),
            'closing_date' => $this->faker->dateTimeBetween('-1 months', '-1 day'),
        ])->afterCreating(function (Pool $pool) {
            $pool
                ->load(JobPosterArchive::$generationEagerLoads)
                ->storeArchive(JobPosterArchiveType::CLOSED);
        });
    }

    /**
     * Indicate that the pool is archived.
     */
    public function archived(): self
    {
        return $this->closed()->state([
            'published_at' => $this->faker->dateTimeBetween('-12 months', '-6 months'),
            'closing_date' => $this->faker->dateTimeBetween('-6 months', '-2 months'),
            'archived_at' => $this->faker->dateTimeBetween('-1 month', '-1 day'),
        ]);
    }

    /**
     * Add a bookmark for a specific user
     *
     * @param  string  $userId  The user to attach the bookmark to
     * @return static
     */
    public function withBookmark(string $userId)
    {
        return $this->afterCreating(function (Pool $pool) use ($userId) {
            $pool->poolBookmarks()->attach($userId);

            return $pool;
        });
    }

    /**
     * Attach the users to the related pool.
     * Creates a new user if no userIds passed in.
     *
     * @param  array|null  $userIds  - Id of the users to attach the role to
     * @return void
     */
    public function withProcessOperators(?array $userIds = null)
    {
        return $this->afterCreating(function (Pool $pool) use ($userIds) {
            if (is_null($userIds) || count($userIds) === 0) {
                $pool->addProcessOperators(User::factory()->create()->id);
            } else {
                foreach ($userIds as $userId) {
                    $pool->addProcessOperators($userId);
                }
            }
        });
    }

    /**
     * Attach locations to the pool.
     *
     * @param  int  $count  How many locations to attach (default: 1)
     * @param  bool  $hasMainOffice  Mark the first location as the main office (default: true)
     * @param  bool  $hasLandAgreement  Place the last location in Yukon or Nunavut (default: false)
     * @return static
     */
    public function withLocations(int $count = 1, bool $hasMainOffice = true, bool $hasLandAgreement = false): self
    {
        return $this->afterCreating(function (Pool $pool) use ($count, $hasMainOffice, $hasLandAgreement) {
            $states = array_fill(0, $count, []);

            if ($hasLandAgreement) {
                $states[$count - 1] = [
                    'province_territory' => $this->faker->randomElement([
                        ProvinceOrTerritory::YUKON->name,
                        ProvinceOrTerritory::NUNAVUT->name,
                    ]),
                ];
            }

            $locations = Location::factory()->count($count)->sequence(...$states)->create();

            $pool->locations()->attach($locations->mapWithKeys(
                fn (Location $location, int $index) => [
                    $location->id => ['is_main_office' => $hasMainOffice && $index === 0],
                ]
            ));
        });
    }

    /**
     * Add essential and non-essential pool skills to the pool.
     *
     * @param  int|null  $essentialCount  How many essential skills to add (default: 1)
     * @param  int|null  $nonEssentialCount  How many non-essential skills to add (default: 1)
     * @return static
     */
    public function withPoolSkills(?int $essentialCount = 2, ?int $nonEssentialCount = 2): self
    {
        return $this->afterCreating(function (Pool $pool) use ($essentialCount, $nonEssentialCount) {
            $totalCount = $essentialCount + $nonEssentialCount;

            // Track skills already attached
            $existingSkillIds = $pool->poolSkills()->pluck('skill_id')->all();

            for ($i = 0; $i < $totalCount; $i++) {
                $type = $i < $essentialCount
                    ? PoolSkillType::ESSENTIAL->name
                    : PoolSkillType::NONESSENTIAL->name;

                $skillId = Skill::whereNotIn('id', $existingSkillIds)
                    ->inRandomOrder()
                    ->value('id');

                if (! $skillId) {
                    $skillId = Skill::factory()->create()->id;
                }

                $pool->poolSkills()->firstOrCreate(
                    ['skill_id' => $skillId],
                    [
                        'type' => $type,
                        'required_skill_level' => $this->faker->enum(SkillLevel::class),
                    ]
                );

                // Track this skill to avoid duplicates in this loop
                $existingSkillIds[] = $skillId;
            }
        });
    }

    /**
     * Add additional assessment steps to the pool.
     * Ensures every essential PoolSkill is linked to at least one step.
     *
     * @param  int  $count  Number of additional (not total) steps to create (default 1).
     * @param  array|null  $types  Optional array of types to cycle/choose from.
     * @param  bool  $assignSkills  If true (default), assign all essentials to at least one step
     * @return static
     */
    public function withAssessmentSteps(int $count = 1, ?array $types = null, bool $assignSkills = true): self
    {
        return $this->afterCreating(function (Pool $pool) use ($count, $types, $assignSkills) {
            $defaultTypes = AssessmentStepType::uncontrolledStepTypes();
            $allTypes = $types ?: $defaultTypes;

            $sortOrder = $pool->assessmentSteps()->max('sort_order') ?? 1;

            for ($i = 0; $i < $count; $i++) {
                $stepType = $this->faker->randomElement(
                    array_map(fn ($enum) => $enum->name, $allTypes)
                );
                $pool->assessmentSteps()->create([
                    'type' => $stepType,
                    'sort_order' => ++$sortOrder,
                    'title' => $this->faker->localizedString(),
                ]);
            }

            if ($assignSkills) {
                $this->ensureEssentialSkillsAssignedToSteps($pool);
                $this->ensureEachStepHasAnEssentialSkill($pool);
            }
        });
    }

    /**
     * Add screening questions to the pool.
     *
     * Creates the specified number of ScreeningQuestion records associated with the given pool.
     * Each screening question is assigned a sequential sort order starting from 1.
     * Screening questions are associated with the second assessment step.
     *
     * @param  int  $count  Number of screening questions to add (default: 2)
     * @return static
     *
     * @see createQuestions() Uses internal helper to perform batch creation and sort order assignment.
     */
    public function withScreeningQuestions(int $count = 2): self
    {
        return $this->afterCreating(function (Pool $pool) use ($count) {
            $screeningStep = $pool->assessmentSteps()
                ->where('type', AssessmentStepType::SCREENING_QUESTIONS_AT_APPLICATION->name)
                ->first();

            if (! $screeningStep) {
                $screeningStep = $pool->assessmentSteps()->create([
                    'type' => AssessmentStepType::SCREENING_QUESTIONS_AT_APPLICATION->name,
                    'title' => $this->faker->localizedString(),
                ]);
            }

            $this->createQuestions(
                ScreeningQuestion::class,
                $count,
                $pool->id,
                $screeningStep->id
            );
        });
    }

    /**
     * Add general questions to the pool.
     *
     * Creates the specified number of GeneralQuestion records associated with the given pool.
     * Each general question is assigned a sequential sort order starting from 1.
     * General questions are not associated with any assessment step.
     *
     * @param  int  $count  Number of general questions to add (default: 2)
     * @return static
     *
     * @see createQuestions() Uses internal helper to perform batch creation and sort order assignment.
     */
    public function withGeneralQuestions(int $count = 2): self
    {
        return $this->afterCreating(function (Pool $pool) use ($count) {
            $this->createQuestions(GeneralQuestion::class, $count, $pool->id);
        });
    }

    /**
     * Helper for creating questions with per-question sort_order.
     *
     * @param  class-string  $factory  Model factory (GeneralQuestion or ScreeningQuestion)
     * @param  int  $count  Number to create
     * @param  int  $poolId
     * @param  int|null  $assessmentStepId
     */
    private function createQuestions($factory, $count, $poolId, $assessmentStepId = null)
    {
        $sequence = [];
        for ($i = 1; $i <= $count; $i++) {
            $sequence[] = ['sort_order' => $i];
        }
        $attributes = ['pool_id' => $poolId];
        if ($assessmentStepId !== null) {
            $attributes['assessment_step_id'] = $assessmentStepId;
        }
        $factory::factory()
            ->count($count)
            ->sequence(...$sequence)
            ->create($attributes);
    }

    /**
     * Ensure assessment steps have assigned skills
     *
     * @param  Pool  $pool  The pool being created
     */
    private function ensureEssentialSkillsAssignedToSteps(Pool $pool): void
    {
        if ($pool->assessmentSteps()->count() <= 1) {
            return;
        }

        $steps = $pool->assessmentSteps()->with('poolSkills')->get();

        $essentialSkillIds = $pool->poolSkills()
            ->where('type', PoolSkillType::ESSENTIAL->name)
            ->pluck('id')
            ->values();

        if ($essentialSkillIds->isEmpty()) {
            $skill = $this->firstOrCreate(Skill::class);

            $poolSkill = $pool->poolSkills()->create([
                'skill_id' => $skill->id,
                'type' => PoolSkillType::ESSENTIAL->name,
                'required_skill_level' => $this->faker->enum(SkillLevel::class),
            ]);

            $essentialSkillIds = collect([$poolSkill->id]);
        }

        foreach ($essentialSkillIds as $skillId) {
            $alreadyAssigned = $steps->contains(
                fn ($step) => $step->poolSkills->contains('id', $skillId)
            );

            if (! $alreadyAssigned) {
                $steps->random()->poolSkills()->attach($skillId);
            }
        }
    }

    /**
     * Ensure each assessment step has at least one essential skill attached
     *
     * @param  Pool  $pool  The pool being created
     */
    private function ensureEachStepHasAnEssentialSkill(Pool $pool): void
    {
        $steps = $pool->assessmentSteps()->with('poolSkills')->get();

        $essentialSkillIds = $pool->poolSkills()
            ->where('type', PoolSkillType::ESSENTIAL->name)
            ->pluck('id')
            ->values();

        if ($essentialSkillIds->isEmpty()) {
            throw new LogicException('Cannot assign assessment steps without essential skills.');
        }

        // Track which essential skills have already been used
        $unusedSkillIds = $essentialSkillIds->shuffle()->values();

        foreach ($steps as $step) {
            $hasEssential = $step->poolSkills
                ->where('type', PoolSkillType::ESSENTIAL->name)
                ->isNotEmpty();

            if ($hasEssential) {
                continue;
            }

            // Prefer an unused essential skill if possible
            $skillId = $unusedSkillIds->shift() ?? $essentialSkillIds->random();

            $step->poolSkills()->attach($skillId);
        }
    }

    /**
     * Create a new pool or get an existing pool based on the given attributes.
     *
     * @param  array  $attributes  The attributes of the pool.
     * @return Pool The created or existing pool.
     */
    public function createOrGetExisting($attributes = [])
    {
        $pool = Pool::where('name->en', $attributes['name']['en'])
            ->where('name->fr', $attributes['name']['fr'])
            ->first();

        if ($pool) {
            return $pool;
        }

        return $this->create($attributes);
    }
}
