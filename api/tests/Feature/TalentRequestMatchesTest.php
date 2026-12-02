<?php

namespace Tests\Feature;

use App\Enums\ApplicationStatus;
use App\Enums\ArmedForcesStatus;
use App\Enums\CitizenshipStatus;
use App\Enums\EmployeeVerification;
use App\Enums\EmploymentCategory;
use App\Enums\FlexibleWorkLocation;
use App\Enums\GovEmployeeType;
use App\Enums\GovPositionType;
use App\Enums\IndigenousCommunity;
use App\Enums\LanguageAbility;
use App\Enums\OperationalRequirement;
use App\Enums\PlacementType;
use App\Enums\PositionDuration;
use App\Enums\PriorityWeight;
use App\Enums\TalentNominationGroupDecision;
use App\Enums\TalentRequestSource;
use App\Enums\WorkRegion;
use App\Facades\Notify;
use App\Models\Classification;
use App\Models\Community;
use App\Models\CommunityInterest;
use App\Models\Department;
use App\Models\Pool;
use App\Models\PoolCandidate;
use App\Models\Skill;
use App\Models\TalentNominationEvent;
use App\Models\TalentNominationGroup;
use App\Models\TalentRequest;
use App\Models\TalentRequestTrackedUser;
use App\Models\User;
use App\Models\UserSkill;
use App\Models\WorkExperience;
use App\Models\WorkStream;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use Tests\TestCase;
use Tests\UsesProtectedGraphqlEndpoint;

class TalentRequestMatchesTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesProtectedGraphqlEndpoint;

    protected User $admin;

    protected string $query = <<<'GRAPHQL'
        query TalentRequestMatches($where: TalentRequestMatchFilterInput) {
            talentRequestMatches(where: $where) {
                data {
                    user { id }
                    sources { value }
                    matchingQualifiedInPoolSources { pool { id } }
                    skillCount
                }
                paginatorInfo { total }
            }
        }
        GRAPHQL;

    protected function setUp(): void
    {
        parent::setUp();
        Notify::spy();

        $this->seed(RolePermissionSeeder::class);

        $this->admin = User::factory()->asAdmin()->create();
    }

    // A user with an available, talent-searchable qualified candidacy in $pool.
    private function matchingUser(Pool $pool, ?array $userAttributes = [], ?bool $isGovEmployee = false): User
    {
        $state = $isGovEmployee ? 'withGovEmployeeProfile' : 'withNonGovProfile';
        $user = User::factory()->$state()->create($userAttributes);
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $user->id,
            'pool_id' => $pool->id,
        ]);

        return $user;
    }

    private function runMatches(array $where = [], ?User $actingAs = null): TestResponse
    {
        return $this->actingAs($actingAs ?? $this->admin, 'api')
            ->graphQL($this->query, ['where' => $where]);
    }

    private function runMatchesOrdered(array $where, string $direction): TestResponse
    {
        $query = <<<'GRAPHQL'
            query ($where: TalentRequestMatchFilterInput, $orderBy: [AdvancedOrderByInput!]) {
                talentRequestMatches(where: $where, orderBy: $orderBy) {
                    data { user { id } skillCount }
                }
            }
            GRAPHQL;

        return $this->actingAs($this->admin, 'api')->graphQL($query, [
            'where' => $where,
            'orderBy' => [['scope' => 'orderBySkillCount', 'direction' => $direction]],
        ]);
    }

    private function runCountMatches(array $where = []): TestResponse
    {
        return $this->graphQL(
            'query ($where: TalentRequestMatchFilterInput) { countTalentRequestMatches(where: $where) }',
            ['where' => $where]
        );
    }

    private function runCountByPool(array $where = []): TestResponse
    {
        return $this->graphQL(
            'query ($where: TalentRequestMatchFilterInput) {
                countTalentRequestMatchesByPool(where: $where) { pool { id } count }
            }',
            ['where' => $where]
        );
    }

    private function runCountByCommunity(array $where = []): TestResponse
    {
        return $this->graphQL(
            'query ($where: TalentRequestMatchFilterInput) {
                countTalentRequestMatchesByCommunity(where: $where) {
                    community { id }
                    qualifiedInPoolCount
                    atLevelCount
                    advancementCount
                    lateralMovementCount
                    count
                }
            }',
            ['where' => $where]
        );
    }

    // A user with a current substantive classification (for AT_LEVEL matching), no pool candidacy.
    private function atLevelUser(Classification $classification, Community $community): User
    {
        $user = User::factory()->create([
            'work_email' => 'at.level.user@gc.ca',
            'work_email_verified_at' => now(),
        ]);
        WorkExperience::factory()->for($user)->create([
            'employment_category' => EmploymentCategory::GOVERNMENT_OF_CANADA->name,
            'gov_employment_type' => GovEmployeeType::INDETERMINATE->name,
            'gov_position_type' => GovPositionType::SUBSTANTIVE->name,
            'classification_id' => $classification->id,
            'end_date' => null,
        ]);
        CommunityInterest::factory()->consented()->create([
            'user_id' => $user->id,
            'community_id' => $community->id,
        ]);

        return $user;
    }

    // A user nominated for advancement: verified gov employee with a consented Community
    // Interest and an approved, non-expired TalentNominationGroup, no pool candidacy.
    private function advancementUser(
        Community $community,
        ?Classification $classification = null,
        ?string $advancementDecision = null,
        $advancementReferralExpiryDate = null,
    ): TalentNominationGroup {
        return $this->nominationGroupUser($community, 'advancement', $classification, $advancementDecision, $advancementReferralExpiryDate);
    }

    // A user nominated for lateral movement: verified gov employee with a consented Community
    // Interest and an approved, non-expired TalentNominationGroup, no pool candidacy.
    private function lateralMovementUser(
        Community $community,
        ?Classification $classification = null,
        ?string $lateralMovementDecision = null,
        $lateralMovementReferralExpiryDate = null,
    ): TalentNominationGroup {
        return $this->nominationGroupUser($community, 'lateral_movement', $classification, $lateralMovementDecision, $lateralMovementReferralExpiryDate);
    }

    private function nominationGroupUser(
        Community $community,
        string $nominationType,
        ?Classification $classification = null,
        ?string $decision = null,
        $referralExpiryDate = null,
    ): TalentNominationGroup {
        $user = User::factory()->create([
            'work_email' => str_replace('_', '.', $nominationType).'.user@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        CommunityInterest::factory()->consented()->for($user)->for($community)->create();
        $event = TalentNominationEvent::factory()->create([
            'community_id' => $community->id,
        ]);
        $group = TalentNominationGroup::create([
            'nominee_id' => $user->id,
            'talent_nomination_event_id' => $event->id,
            "{$nominationType}_decision" => $decision ?? TalentNominationGroupDecision::APPROVED->name,
        ]);
        // {nominationType}_referral_expiry_date is not mass-assignable; set it directly.
        $group->{"{$nominationType}_referral_expiry_date"} = $referralExpiryDate ?? now()->addMonths(6);
        $group->save();

        if ($classification) {
            $group->{Str::camel($nominationType).'Classifications'}()->attach($classification->id);
        }

        return $group;
    }

    public function testReturnsOnlyUsersWithAMatchingCandidacy(): void
    {
        $pool = Pool::factory()->create();

        $match = $this->matchingUser($pool);

        // unavailable candidacy (referrals paused) — should not match
        $unavailable = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->referring(false)->create([
            'user_id' => $unavailable->id,
            'pool_id' => $pool->id,
        ]);

        // no candidacy at all — should not match
        User::factory()->create();

        $this->runMatches()
            ->assertExactJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            [
                                'user' => ['id' => $match->id],
                                'sources' => [['value' => TalentRequestSource::QUALIFIED_IN_POOL->name]],
                                'matchingQualifiedInPoolSources' => [['pool' => ['id' => $pool->id]]],
                                'skillCount' => null,
                            ],
                        ],
                        'paginatorInfo' => ['total' => 1],
                    ],
                ],
            ]);
    }

    public function testExcludesCandidacyInANonTalentSearchablePool(): void
    {
        $searchablePool = Pool::factory()->create();
        $nonSearchablePool = Pool::factory()->published()->create([
            'is_hidden' => true,
        ]);

        $included = $this->matchingUser($searchablePool);

        $excluded = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $excluded->id,
            'pool_id' => $nonSearchablePool->id,
        ]);

        $this->runMatches()
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $included->id);
    }

    // The attribute filters narrow results, AND attributes alone don't match without a candidacy.
    public function testAttributeFilterNarrowsAndStillRequiresACandidacy(): void
    {
        $pool = Pool::factory()->create();

        $englishMatch = $this->matchingUser($pool, [
            'looking_for_english' => true,
            'looking_for_french' => false,
            'looking_for_bilingual' => false,
        ]);

        // right candidacy, wrong language — filtered out by the attribute filter
        $this->matchingUser($pool, [
            'looking_for_english' => false,
            'looking_for_french' => true,
            'looking_for_bilingual' => false,
        ]);

        // right language but no candidacy — excluded by the source-membership requirement
        User::factory()->create(['looking_for_english' => true]);

        $this->runMatches(['applicantFilter' => ['languageAbility' => LanguageAbility::ENGLISH->name]])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $englishMatch->id);
    }

    public function testFiltersOnFlexibleWorkLocation(): void
    {
        $pool = Pool::factory()->create();

        $remote = $this->matchingUser($pool, [
            'flexible_work_locations' => [FlexibleWorkLocation::REMOTE->name],
        ]);
        $this->matchingUser($pool, [
            'flexible_work_locations' => [FlexibleWorkLocation::ONSITE->name],
        ]);

        $this->runMatches([
            'applicantFilter' => ['flexibleWorkLocations' => [FlexibleWorkLocation::REMOTE->name]],
        ])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $remote->id);
    }

    public function testMatchingQualifiedInPoolsOnlyIncludesPoolsMatchingTheFilter(): void
    {
        $matchingClass = Classification::factory()->create();
        $otherClass = Classification::factory()->create();

        $matchingPool = Pool::factory()->create([
            'classification_id' => $matchingClass->id,
        ]);
        $otherPool = Pool::factory()->create([
            'classification_id' => $otherClass->id,
        ]);

        // one user qualified in both a matching and a non-matching pool
        $user = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $user->id,
            'pool_id' => $matchingPool->id,
        ]);
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $user->id,
            'pool_id' => $otherPool->id,
        ]);

        $this->runMatches([
            'applicantFilter' => [
                'qualifiedInClassifications' => [
                    ['group' => $matchingClass->group, 'level' => $matchingClass->level],
                ],
            ],
        ])
            ->assertJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            [
                                'user' => ['id' => $user->id],
                                'matchingQualifiedInPoolSources' => [['pool' => ['id' => $matchingPool->id]]],
                            ],
                        ],
                        'paginatorInfo' => ['total' => 1],
                    ],
                ],
            ]);
    }

    public function testUserQualifiedInTwoMatchingPoolsIsOneRowWithBothSources(): void
    {
        $poolA = Pool::factory()->create();
        $poolB = Pool::factory()->create();

        $user = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $user->id,
            'pool_id' => $poolA->id,
        ]);
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $user->id,
            'pool_id' => $poolB->id,
        ]);

        $response = $this->runMatches()
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $user->id)
            ->assertJsonCount(2, 'data.talentRequestMatches.data.0.matchingQualifiedInPoolSources');

        $poolIds = collect($response->json('data.talentRequestMatches.data.0.matchingQualifiedInPoolSources'))
            ->pluck('pool.id')
            ->all();

        $this->assertEqualsCanonicalizing([$poolA->id, $poolB->id], $poolIds);
    }

    public function testSkillCountCountsTheUsersMatchingSkills(): void
    {
        $pool = Pool::factory()->create();
        $user = $this->matchingUser($pool);

        $matchingSkill = Skill::factory()->create();
        $otherSkill = Skill::factory()->create();
        UserSkill::factory()->for($user)->create(['skill_id' => $matchingSkill->id]);
        UserSkill::factory()->for($user)->create(['skill_id' => $otherSkill->id]);

        // with a skills filter, skillCount is how many of the user's skills match it
        $this->runMatches(['applicantFilter' => ['skills' => [['id' => $matchingSkill->id]]]])
            ->assertJsonPath('data.talentRequestMatches.data.0.skillCount', 1);

        // with no skills filter, skillCount is null
        $this->runMatches()
            ->assertJsonPath('data.talentRequestMatches.data.0.skillCount', null);
    }

    public function testExcludeTrackedByRequestIdFiltersOutUsersTrackedByThatRequest(): void
    {
        $pool = Pool::factory()->create();
        $included = $this->matchingUser($pool);
        $tracked = $this->matchingUser($pool);

        $talentRequest = TalentRequest::factory()->create();
        TalentRequestTrackedUser::factory()->create([
            'talent_request_id' => $talentRequest->id,
            'user_id' => $tracked->id,
        ]);

        $this->runMatches([
            'excludeTrackedByRequestId' => $talentRequest->id,
            'applicantFilter' => [],
        ])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $included->id)
            ->assertJsonMissing([
                'user' => ['id' => $tracked->id],
            ]);
    }

    public function testFiltersByDepartments(): void
    {
        $department = Department::factory()->create();
        $pool = Pool::factory()->create();
        $inDepartment = $this->matchingUser($pool, [], true);
        $this->matchingUser($pool, [], false);

        $this->runMatches(['departments' => [$department->id]])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $inDepartment->id);
    }

    public function testFiltersByEmployeeVerification(): void
    {
        $pool = Pool::factory()->create();

        // withGovEmployeeProfile creates a user with a verified work email
        $govEmployee = $this->matchingUser($pool, [], true);
        $this->matchingUser($pool, [], false);

        $this->runMatches(['employeeVerification' => [EmployeeVerification::VERIFIED->name]])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $govEmployee->id);
    }

    public function testFiltersByPriorityWeight(): void
    {
        $pool = Pool::factory()->create();

        // priority_weight is generated on users: VETERAN armed forces → weight 20
        $veteran = $this->matchingUser($pool, [
            'armed_forces_status' => ArmedForcesStatus::VETERAN->name,
            'has_priority_entitlement' => false,
            'citizenship' => CitizenshipStatus::OTHER->name,
        ]);
        // not a veteran → weight 40 (OTHER)
        $this->matchingUser($pool, [
            'armed_forces_status' => ArmedForcesStatus::NON_CAF->name,
            'has_priority_entitlement' => false,
            'citizenship' => CitizenshipStatus::OTHER->name,
        ]);

        $this->runMatches(['priorityWeight' => [PriorityWeight::VETERAN->name]])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $veteran->id);
    }

    public function testFiltersByGeneralSearch(): void
    {
        $pool = Pool::factory()->create();

        $jane = $this->matchingUser($pool, [
            'first_name' => 'Jane',
            'last_name' => 'Doe',
            'email' => 'jane.doe@example.com',
        ]);
        $this->matchingUser($pool, [
            'first_name' => 'Bob',
            'last_name' => 'Smith',
            'email' => 'bob.smith@example.com',
        ]);

        $this->runMatches(['generalSearch' => 'Jane'])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $jane->id);
    }

    public function testFiltersByName(): void
    {
        $pool = Pool::factory()->create();

        $jane = $this->matchingUser($pool, ['first_name' => 'Jane', 'last_name' => 'Doe']);
        $this->matchingUser($pool, ['first_name' => 'Bob', 'last_name' => 'Smith']);

        $this->runMatches(['name' => 'Doe'])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $jane->id);
    }

    public function testFiltersByEmail(): void
    {
        $pool = Pool::factory()->create();

        $jane = $this->matchingUser($pool, ['email' => 'jane.doe@example.com']);
        $this->matchingUser($pool, ['email' => 'bob.smith@example.com']);

        $this->runMatches(['email' => 'jane.doe@example.com'])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $jane->id);
    }

    public function testOrdersBySkillCount(): void
    {
        $pool = Pool::factory()->create();

        $oneSkill = $this->matchingUser($pool);
        $twoSkills = $this->matchingUser($pool);

        $skillA = Skill::factory()->create();
        $skillB = Skill::factory()->create();

        UserSkill::factory()->for($oneSkill)->create(['skill_id' => $skillA->id]);

        UserSkill::factory()->for($twoSkills)->create(['skill_id' => $skillA->id]);
        UserSkill::factory()->for($twoSkills)->create(['skill_id' => $skillB->id]);

        $where = ['applicantFilter' => ['skills' => [['id' => $skillA->id], ['id' => $skillB->id]]]];

        $this->runMatchesOrdered($where, 'DESC')
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $twoSkills->id)
            ->assertJsonPath('data.talentRequestMatches.data.1.user.id', $oneSkill->id);

        $this->runMatchesOrdered($where, 'ASC')
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $oneSkill->id)
            ->assertJsonPath('data.talentRequestMatches.data.1.user.id', $twoSkills->id);
    }

    public function testOrdersByDepartmentName(): void
    {
        $pool = Pool::factory()->create();

        $depA = Department::factory()->create(['name' => ['en' => 'Apricot Agency', 'fr' => 'Agence abricot']]);
        $depB = Department::factory()->create(['name' => ['en' => 'Banana Bureau', 'fr' => 'Bureau banane']]);

        $userA = $this->matchingUser($pool, [], true);
        $expA = $userA->latest_current_government_work_experience;
        $expA->department_id = $depA->id;
        $expA->save();

        $userB = $this->matchingUser($pool, [], true);
        $expB = $userB->latest_current_government_work_experience;
        $expB->department_id = $depB->id;
        $expB->save();

        $query = <<<'GRAPHQL'
            query ($where: TalentRequestMatchFilterInput, $orderBy: [AdvancedOrderByInput!]) {
                talentRequestMatches(where: $where, orderBy: $orderBy) {
                    data { user { id } }
                }
            }
            GRAPHQL;

        $this->actingAs($this->admin, 'api')->graphQL($query, [
            'where' => [],
            'orderBy' => [['relation' => ['name' => 'department', 'column' => 'name->en'], 'direction' => 'ASC']],
        ])
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $userA->id)
            ->assertJsonPath('data.talentRequestMatches.data.1.user.id', $userB->id);

        $this->actingAs($this->admin, 'api')->graphQL($query, [
            'where' => [],
            'orderBy' => [['relation' => ['name' => 'department', 'column' => 'name->en'], 'direction' => 'DESC']],
        ])
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $userB->id)
            ->assertJsonPath('data.talentRequestMatches.data.1.user.id', $userA->id);
    }

    public function testMatchesAreFilteredByViewAuthorization(): void
    {
        $pool = Pool::factory()->create();
        $this->matchingUser($pool);

        // a viewer with no permission to see other users gets no error, but the
        // whereAuthorizedToView scope filters the results down to what their role allows
        $this->runMatches([], User::factory()->create())
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 0);
    }

    // The full per-role matrix of whereAuthorizedToView lives in UserAuthorizationScopeTest;
    // this confirms the scope is wired into talentRequestMatches and still filters per team —
    // a community recruiter sees a match in their community but not an equally-valid match elsewhere.
    public function testTeamScopedRecruiterSeesOnlyMatchesInTheirCommunity(): void
    {
        $community = Community::factory()->create();
        $pool = Pool::factory()->create([
            'community_id' => $community->id,
        ]);
        $visible = $this->matchingUser($pool);

        // an equally-valid match in another community the recruiter has no access to
        // (explicit community: PoolFactory firstOrCreates one, so it would otherwise reuse $community)
        $otherPool = Pool::factory()->create([
            'community_id' => Community::factory()->create()->id,
        ]);
        $this->matchingUser($otherPool);

        $recruiter = User::factory()->asCommunityRecruiter($community->id)->create();

        $this->runMatches([], $recruiter)
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $visible->id);
    }

    protected string $noWhereQuery = <<<'GRAPHQL'
        query TalentRequestMatches {
            talentRequestMatches {
                data {
                    user { id }
                    matchingAtLevelSources { id }
                    matchingAdvancementSources { id }
                }
            }
        }
        GRAPHQL;

    public function testRecruiterSeesOnlyAuthorizedSourcesWithoutAWhereArgument(): void
    {
        Model::preventLazyLoading(false); // production allows lazy loading, the test suite does not

        $community = Community::factory()->create();
        $pool = Pool::factory()->create(['community_id' => $community->id]);
        $user = $this->matchingUser($pool, [], true);

        $inTeam = CommunityInterest::factory()->consented()->for($user)->for($community)->create();
        $outOfTeam = CommunityInterest::factory()->consented()->for($user)
            ->for(Community::factory()->create())->create();

        $recruiter = User::factory()->asCommunityRecruiter($community->id)->create();

        $this->actingAs($recruiter, 'api')->graphQL($this->noWhereQuery)
            ->assertJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            [
                                'user' => ['id' => $user->id],
                                'matchingAtLevelSources' => [['id' => $inTeam->id]],
                            ],
                        ],
                    ],
                ],
            ])
            ->assertJsonMissing(['id' => $outOfTeam->id]);
    }

    public function testNomineeSeesNoNominationGroupSourcesWithoutAWhereArgument(): void
    {
        Model::preventLazyLoading(false); // production allows lazy loading, the test suite does not

        $group = $this->advancementUser(Community::factory()->create());
        $nominee = User::findOrFail($group->nominee_id);
        $nominee->addRole('applicant');

        $this->actingAs($nominee, 'api')->graphQL($this->noWhereQuery)
            ->assertJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            [
                                'user' => ['id' => $nominee->id],
                                'matchingAdvancementSources' => [],
                            ],
                        ],
                    ],
                ],
            ])
            ->assertJsonMissing(['id' => $group->id]);
    }

    public function testUnauthenticatedCannotQueryMatches(): void
    {
        $this->graphQL($this->query, ['where' => []])
            ->assertGraphQLErrorMessage('Unauthenticated.');
    }

    public function testCountTotalsMatchingUsersAndIsPublic(): void
    {
        $pool = Pool::factory()->create();
        $this->matchingUser($pool);
        $this->matchingUser($pool);

        // unavailable candidacy and a user with no candidacy — neither counts
        $unavailable = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->referring(false)->create([
            'user_id' => $unavailable->id,
            'pool_id' => $pool->id,
        ]);
        User::factory()->create();

        // no actingAs — the count is public, like the legacy search counts
        $this->runCountMatches()
            ->assertJson(['data' => ['countTalentRequestMatches' => 2]]);
    }

    public function testCountByPoolCountsDistinctUsersAndExcludesNonMatchingPools(): void
    {
        $matchingClass = Classification::factory()->create();
        $otherClass = Classification::factory()->create();

        $matchingPool = Pool::factory()->create([
            'classification_id' => $matchingClass->id,
        ]);
        $otherPool = Pool::factory()->create([
            'classification_id' => $otherClass->id,
        ]);

        // user qualified in both the matching and the non-matching pool
        $both = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create(['user_id' => $both->id, 'pool_id' => $matchingPool->id]);
        PoolCandidate::factory()->availableInSearch()->create(['user_id' => $both->id, 'pool_id' => $otherPool->id]);

        // user qualified only in the matching pool
        $this->matchingUser($matchingPool);

        $this->runCountByPool(
            ['applicantFilter' => ['qualifiedInClassifications' => [['group' => $matchingClass->group, 'level' => $matchingClass->level]]]]
        )->assertExactJson([
            'data' => [
                'countTalentRequestMatchesByPool' => [
                    ['pool' => ['id' => $matchingPool->id], 'count' => 2],
                ],
            ],
        ]);
    }

    public function testCommunitylessPoolExcludedFromCountsAndTotal(): void
    {
        $classification = Classification::factory()->create();
        $community = Community::factory()->create();

        $pool = Pool::factory()->create([
            'classification_id' => $classification->id,
            'community_id' => $community->id,
        ]);
        $this->matchingUser($pool);

        // matches every other filter, but its pool has no community attached
        $communitylessPool = Pool::factory()->create([
            'classification_id' => $classification->id,
        ]);
        $communitylessPool->forceFill(['community_id' => null])->save();
        $this->matchingUser($communitylessPool);

        $where = [
            'applicantFilter' => [
                'qualifiedInClassifications' => [['group' => $classification->group, 'level' => $classification->level]],
            ],
        ];

        // total excludes the communityless pool's candidate
        $this->runCountMatches($where)
            ->assertJson(['data' => ['countTalentRequestMatches' => 1]]);

        // by-pool breakdown only lists the community-attached pool
        $this->runCountByPool($where)->assertExactJson([
            'data' => [
                'countTalentRequestMatchesByPool' => [
                    ['pool' => ['id' => $pool->id], 'count' => 1],
                ],
            ],
        ]);

        // by-community breakdown is unaffected and matches the total
        $this->runCountByCommunity($where)
            ->assertJsonPath('data.countTalentRequestMatchesByCommunity.0.community.id', $community->id)
            ->assertJsonPath('data.countTalentRequestMatchesByCommunity.0.count', 1);
    }

    public function testCountByCommunityCountsBreakdownAndDedupesTotal(): void
    {
        $classification = Classification::factory()->create();
        $community = Community::factory()->create();

        $pool = Pool::factory()->create([
            'classification_id' => $classification->id,
            'community_id' => $community->id,
        ]);

        // pool-only user
        $this->matchingUser($pool);

        // at-level-only user: substantive classification + community interest, no pool candidacy
        $this->atLevelUser($classification, $community);

        // user matching both sources for this community — should count once in the total
        $bothUser = $this->matchingUser($pool, [
            'work_email' => 'both.sources.user@gc.ca',
            'work_email_verified_at' => now(),
        ]);
        WorkExperience::factory()->for($bothUser)->create([
            'employment_category' => EmploymentCategory::GOVERNMENT_OF_CANADA->name,
            'gov_employment_type' => GovEmployeeType::INDETERMINATE->name,
            'gov_position_type' => GovPositionType::SUBSTANTIVE->name,
            'classification_id' => $classification->id,
            'end_date' => null,
        ]);
        CommunityInterest::factory()->consented()->create([
            'user_id' => $bothUser->id,
            'community_id' => $community->id,
        ]);

        $this->runCountByCommunity([
            'applicantFilter' => [
                'qualifiedInClassifications' => [['group' => $classification->group, 'level' => $classification->level]],
                'talentSources' => [
                    TalentRequestSource::QUALIFIED_IN_POOL->name,
                    TalentRequestSource::AT_LEVEL->name,
                ],
            ],
        ])
            ->assertJsonPath('data.countTalentRequestMatchesByCommunity.0.community.id', $community->id)
            ->assertJsonPath('data.countTalentRequestMatchesByCommunity.0.qualifiedInPoolCount', 2)
            ->assertJsonPath('data.countTalentRequestMatchesByCommunity.0.atLevelCount', 2)
            ->assertJsonPath('data.countTalentRequestMatchesByCommunity.0.count', 3);
    }

    public function testCountByCommunityCountsAdvancementAndLateralMovementBreakdown(): void
    {
        $community = Community::factory()->create();

        $this->advancementUser($community);
        $this->lateralMovementUser($community);

        // approved for both nomination types — should count once in the total
        $bothUser = User::factory()->create([
            'work_email' => 'both.nominations.user@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        CommunityInterest::factory()->consented()->for($bothUser)->for($community)->create();
        $event = TalentNominationEvent::factory()->for($community)->create();
        $bothGroup = TalentNominationGroup::create([
            'nominee_id' => $bothUser->id,
            'talent_nomination_event_id' => $event->id,
            'advancement_decision' => TalentNominationGroupDecision::APPROVED->name,
            'lateral_movement_decision' => TalentNominationGroupDecision::APPROVED->name,
        ]);
        $bothGroup->advancement_referral_expiry_date = now()->addMonths(6);
        $bothGroup->lateral_movement_referral_expiry_date = now()->addMonths(6);
        $bothGroup->save();

        $this->runCountByCommunity([
            'applicantFilter' => [
                'talentSources' => [
                    TalentRequestSource::ADVANCEMENT->name,
                    TalentRequestSource::LATERAL_MOVEMENT->name,
                ],
            ],
        ])->assertExactJson([
            'data' => [
                'countTalentRequestMatchesByCommunity' => [
                    [
                        'community' => ['id' => $community->id],
                        'qualifiedInPoolCount' => 0,
                        'atLevelCount' => 0,
                        'advancementCount' => 2,
                        'lateralMovementCount' => 2,
                        'count' => 3,
                    ],
                ],
            ],
        ]);
    }

    public function testCountByCommunityDefaultsToAllSourcesWhenTalentSourcesOmitted(): void
    {
        $classification = Classification::factory()->create();
        $poolCommunity = Community::factory()->create();
        $atLevelCommunity = Community::factory()->create();

        $pool = Pool::factory()->create([
            'classification_id' => $classification->id,
            'community_id' => $poolCommunity->id,
        ]);
        $this->matchingUser($pool);

        // at-level-only match in a different community — no pool candidacy at all
        $this->atLevelUser($classification, $atLevelCommunity);

        // NOTE: no `talentSources` key at all — TalentRequestSource::selected(null)
        // treats an omitted/empty selection as "all implemented sources".
        $response = $this->runCountByCommunity([
            'applicantFilter' => [
                'qualifiedInClassifications' => [['group' => $classification->group, 'level' => $classification->level]],
            ],
        ]);

        $response
            ->assertJsonCount(2, 'data.countTalentRequestMatchesByCommunity')
            ->assertJsonFragment([
                'community' => ['id' => $poolCommunity->id],
                'qualifiedInPoolCount' => 1,
                'atLevelCount' => 0,
                'count' => 1,
            ])
            ->assertJsonFragment([
                'community' => ['id' => $atLevelCommunity->id],
                'qualifiedInPoolCount' => 0,
                'atLevelCount' => 1,
                'count' => 1,
            ]);
    }

    public function testCountByCommunityExcludesCommunitiesWithNoMatches(): void
    {
        $matchingClassification = Classification::factory()->create();
        $otherClassification = Classification::factory()->create();
        $matchingCommunity = Community::factory()->create();
        $otherCommunity = Community::factory()->create();

        $matchingPool = Pool::factory()->create([
            'classification_id' => $matchingClassification->id,
            'community_id' => $matchingCommunity->id,
        ]);
        $this->matchingUser($matchingPool);

        // otherCommunity has real matches, but not for the filtered classification
        $otherPool = Pool::factory()->create([
            'classification_id' => $otherClassification->id,
            'community_id' => $otherCommunity->id,
        ]);
        $this->matchingUser($otherPool);

        $this->runCountByCommunity([
            'applicantFilter' => [
                'qualifiedInClassifications' => [['group' => $matchingClassification->group, 'level' => $matchingClassification->level]],
            ],
        ])
            ->assertJsonCount(1, 'data.countTalentRequestMatchesByCommunity')
            ->assertJsonPath('data.countTalentRequestMatchesByCommunity.0.community.id', $matchingCommunity->id);
    }

    public function testCountAgreesWithTheListTotal(): void
    {
        $pool = Pool::factory()->create();
        $this->matchingUser($pool);
        $this->matchingUser($pool);
        $this->matchingUser($pool);

        $listTotal = $this->runMatches()
            ->json('data.talentRequestMatches.paginatorInfo.total');

        $this->runCountMatches()
            ->assertJson(['data' => ['countTalentRequestMatches' => $listTotal]]);
    }

    public function testCountByCommunityAppliesUserAttributeFilters(): void
    {
        $community = Community::factory()->create();
        $pool = Pool::factory()->create([
            'community_id' => $community->id,
        ]);
        $this->matchingUser($pool, ['looking_for_english' => true, 'looking_for_french' => false]);
        $this->matchingUser($pool, ['looking_for_english' => false, 'looking_for_french' => true]);

        $this->runCountByCommunity([
            'applicantFilter' => [
                'talentSources' => [TalentRequestSource::QUALIFIED_IN_POOL->name],
                'languageAbility' => LanguageAbility::FRENCH->name,
            ],
        ])->assertExactJson([
            'data' => [
                'countTalentRequestMatchesByCommunity' => [
                    ['community' => ['id' => $community->id], 'qualifiedInPoolCount' => 1, 'atLevelCount' => 0, 'advancementCount' => 0, 'lateralMovementCount' => 0, 'count' => 1],
                ],
            ],
        ]);
    }

    // The following tests port applicantFilter scenarios previously covered only by the
    // now-removed countApplicantsForSearch/countPoolCandidatesByPool queries.

    public function testHasDiplomaFilter(): void
    {
        $pool = Pool::factory()->create();

        $withDiploma = $this->matchingUser($pool, ['has_diploma' => true]);
        $this->matchingUser($pool, ['has_diploma' => false]);

        $this->runMatches(['applicantFilter' => ['hasDiploma' => true]])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $withDiploma->id);

        // hasDiploma: false is a no-op filter (only truthy values are applied) — everyone still matches
        $this->runMatches(['applicantFilter' => ['hasDiploma' => false]])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 2);
    }

    public function testEquityFilterMatchesAnySelectedFlag(): void
    {
        $pool = Pool::factory()->create();

        $woman = $this->matchingUser($pool, [
            'is_woman' => true,
            'has_disability' => false,
            'is_visible_minority' => false,
            'indigenous_communities' => [],
        ]);
        $disabled = $this->matchingUser($pool, [
            'is_woman' => false,
            'has_disability' => true,
            'is_visible_minority' => false,
            'indigenous_communities' => [],
        ]);
        $this->matchingUser($pool, [
            'is_woman' => false,
            'has_disability' => false,
            'is_visible_minority' => false,
            'indigenous_communities' => [],
        ]);

        $this->runMatches(['applicantFilter' => ['equity' => ['isWoman' => true]]])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $woman->id);

        // multiple selected equity flags are OR'd together
        $userIds = $this->runMatches([
            'applicantFilter' => ['equity' => ['isWoman' => true, 'hasDisability' => true]],
        ])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 2)
            ->json('data.talentRequestMatches.data.*.user.id');

        $this->assertEqualsCanonicalizing([$woman->id, $disabled->id], $userIds);
    }

    public function testEquityFilterMatchesIndigenousCommunities(): void
    {
        $pool = Pool::factory()->create();

        $indigenous = $this->matchingUser($pool, [
            'indigenous_communities' => [IndigenousCommunity::OTHER->name],
        ]);
        $this->matchingUser($pool, ['indigenous_communities' => []]);

        $this->runMatches(['applicantFilter' => ['equity' => ['isIndigenous' => true]]])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $indigenous->id);
    }

    public function testOperationalRequirementsFilterRequiresAllSelectedRequirements(): void
    {
        $pool = Pool::factory()->create();

        $matching = $this->matchingUser($pool, [
            'accepted_operational_requirements' => [
                OperationalRequirement::SHIFT_WORK->name,
                OperationalRequirement::TRAVEL->name,
                OperationalRequirement::OVERTIME_OCCASIONAL->name,
            ],
        ]);
        $this->matchingUser($pool, [
            'accepted_operational_requirements' => [OperationalRequirement::SHIFT_WORK->name],
        ]);

        $this->runMatches([
            'applicantFilter' => ['operationalRequirements' => [
                OperationalRequirement::SHIFT_WORK->name,
                OperationalRequirement::TRAVEL->name,
            ]],
        ])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $matching->id);
    }

    public function testPositionDurationFilter(): void
    {
        $pool = Pool::factory()->create();

        $temporary = $this->matchingUser($pool, [
            'position_duration' => [PositionDuration::TEMPORARY->name],
        ]);
        $this->matchingUser($pool, [
            'position_duration' => [PositionDuration::PERMANENT->name],
        ]);

        $this->runMatches(['applicantFilter' => ['positionDuration' => [PositionDuration::TEMPORARY->name]]])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $temporary->id);
    }

    // Distinct from testFiltersOnFlexibleWorkLocation: no flexibleWorkLocations key at all,
    // which hits the plain whereLocationPreferencesIn branch instead of the flexible/region combination.
    public function testLocationPreferencesFilterWithoutFlexibleWorkLocations(): void
    {
        $pool = Pool::factory()->create();

        $atlantic = $this->matchingUser($pool, [
            'location_preferences' => [WorkRegion::ATLANTIC->name],
        ]);
        $this->matchingUser($pool, [
            'location_preferences' => [WorkRegion::NATIONAL_CAPITAL->name],
        ]);

        $this->runMatches(['applicantFilter' => ['locationPreferences' => [WorkRegion::ATLANTIC->name]]])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $atlantic->id);
    }

    public function testSkillsIntersectionalFilterRequiresAllSkills(): void
    {
        $pool = Pool::factory()->create();

        // Users are created before the skills below, since matchingUser() (via the underlying
        // User factory's afterCreating hook) auto-attaches random EXISTING skills to a generated
        // experience — creating skillA/skillB first risks them being swept into that random sync
        // and colliding with the explicit UserSkill rows created below for the same user.
        $both = $this->matchingUser($pool);
        $onlyOne = $this->matchingUser($pool);

        $skillA = Skill::factory()->create();
        $skillB = Skill::factory()->create();

        UserSkill::factory()->for($both)->create(['skill_id' => $skillA->id]);
        UserSkill::factory()->for($both)->create(['skill_id' => $skillB->id]);
        UserSkill::factory()->for($onlyOne)->create(['skill_id' => $skillA->id]);

        $this->runMatches([
            'applicantFilter' => ['skillsIntersectional' => [['id' => $skillA->id], ['id' => $skillB->id]]],
        ])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $both->id);
    }

    // Distinct from testSkillCountCountsTheUsersMatchingSkills: proves the skills filter actually
    // excludes non-matching users, rather than just checking the skillCount field's value.
    public function testSkillsFilterExcludesUsersWithoutTheSkill(): void
    {
        $pool = Pool::factory()->create();

        // See testSkillsIntersectionalFilterRequiresAllSkills for why users are created first.
        $withSkill = $this->matchingUser($pool);
        $this->matchingUser($pool);

        $matchingSkill = Skill::factory()->create();
        UserSkill::factory()->for($withSkill)->create(['skill_id' => $matchingSkill->id]);

        $this->runMatches(['applicantFilter' => ['skills' => [['id' => $matchingSkill->id]]]])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $withSkill->id);
    }

    public function testQualifiedInWorkStreamsFilterRestrictsMatchingPools(): void
    {
        $targetStream = WorkStream::factory()->create();
        $otherStream = WorkStream::factory()->create();

        $targetPool = Pool::factory()->create(['work_stream_id' => $targetStream->id]);
        $otherPool = Pool::factory()->create(['work_stream_id' => $otherStream->id]);

        $user = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create(['user_id' => $user->id, 'pool_id' => $targetPool->id]);
        PoolCandidate::factory()->availableInSearch()->create(['user_id' => $user->id, 'pool_id' => $otherPool->id]);

        $this->runMatches(['applicantFilter' => ['qualifiedInWorkStreams' => [['id' => $targetStream->id]]]])
            ->assertJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            [
                                'user' => ['id' => $user->id],
                                'matchingQualifiedInPoolSources' => [['pool' => ['id' => $targetPool->id]]],
                            ],
                        ],
                        'paginatorInfo' => ['total' => 1],
                    ],
                ],
            ]);
    }

    // qualifiedInClassifications and qualifiedInWorkStreams must both match on the SAME pool candidacy.
    public function testQualifiedInClassificationsAndWorkStreamsCombineOnTheSamePoolCandidacy(): void
    {
        $targetClassification = Classification::factory()->create();
        $targetStream = WorkStream::factory()->create();
        $otherStream = WorkStream::factory()->create();

        $bothMatchPool = Pool::factory()->create([
            'classification_id' => $targetClassification->id,
            'work_stream_id' => $targetStream->id,
        ]);
        // Explicitly pinned to a different work stream — the default factory work_stream_id is a
        // random pick that could otherwise coincidentally equal $targetStream and make this pool
        // incorrectly satisfy the combined filter too.
        $classificationOnlyPool = Pool::factory()->create([
            'classification_id' => $targetClassification->id,
            'work_stream_id' => $otherStream->id,
        ]);

        // one user qualified in both pools; only the pool matching BOTH filters should count as a source
        $user = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create(['user_id' => $user->id, 'pool_id' => $bothMatchPool->id]);
        PoolCandidate::factory()->availableInSearch()->create(['user_id' => $user->id, 'pool_id' => $classificationOnlyPool->id]);

        $this->runMatches([
            'applicantFilter' => [
                'qualifiedInClassifications' => [[
                    'group' => $targetClassification->group,
                    'level' => $targetClassification->level,
                ]],
                'qualifiedInWorkStreams' => [['id' => $targetStream->id]],
            ],
        ])
            ->assertJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            [
                                'user' => ['id' => $user->id],
                                'matchingQualifiedInPoolSources' => [['pool' => ['id' => $bothMatchPool->id]]],
                            ],
                        ],
                        'paginatorInfo' => ['total' => 1],
                    ],
                ],
            ]);
    }

    public function testPoolsFilterRestrictsMatchingPools(): void
    {
        $poolA = Pool::factory()->create();
        $poolB = Pool::factory()->create();

        $user = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create(['user_id' => $user->id, 'pool_id' => $poolA->id]);
        PoolCandidate::factory()->availableInSearch()->create(['user_id' => $user->id, 'pool_id' => $poolB->id]);

        $this->runMatches(['applicantFilter' => ['pools' => [['id' => $poolA->id]]]])
            ->assertJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            [
                                'user' => ['id' => $user->id],
                                'matchingQualifiedInPoolSources' => [['pool' => ['id' => $poolA->id]]],
                            ],
                        ],
                        'paginatorInfo' => ['total' => 1],
                    ],
                ],
            ]);
    }

    public function testNonQualifiedApplicationStatusesDoNotMatch(): void
    {
        $pool = Pool::factory()->create();
        $qualified = $this->matchingUser($pool);

        foreach (ApplicationStatus::cases() as $status) {
            if ($status === ApplicationStatus::QUALIFIED) {
                continue;
            }
            PoolCandidate::factory()->create([
                'pool_id' => $pool->id,
                'application_status' => $status->name,
                'expiry_date' => config('constants.far_future_date'),
            ]);
        }

        $this->runMatches()
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $qualified->id);
    }

    public function testExpiredCandidacyDoesNotMatch(): void
    {
        $pool = Pool::factory()->create();
        $matching = $this->matchingUser($pool);

        $expiredUser = User::factory()->create();
        PoolCandidate::factory()->expired()->create([
            'user_id' => $expiredUser->id,
            'pool_id' => $pool->id,
        ]);

        $this->runMatches()
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $matching->id);
    }

    public function testDeletedCandidacyDoesNotMatch(): void
    {
        $pool = Pool::factory()->create();
        $matching = $this->matchingUser($pool);

        $deletedUser = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $deletedUser->id,
            'pool_id' => $pool->id,
        ])->delete();

        // one source, and all sources combined
        foreach ([[TalentRequestSource::QUALIFIED_IN_POOL->name], []] as $talentSources) {
            $this->runMatches(['applicantFilter' => ['talentSources' => $talentSources]])
                ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
                ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $matching->id);
        }
    }

    public function testAlreadyPlacedIndeterminateCandidacyDoesNotMatch(): void
    {
        $pool = Pool::factory()->create();
        $matching = $this->matchingUser($pool);

        $hiredUser = User::factory()->create();
        PoolCandidate::factory()->placed(PlacementType::PLACED_INDETERMINATE)->create([
            'user_id' => $hiredUser->id,
            'pool_id' => $pool->id,
        ]);

        $this->runMatches()
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $matching->id);
    }

    protected string $atLevelQuery = <<<'GRAPHQL'
        query TalentRequestMatches($where: TalentRequestMatchFilterInput) {
            talentRequestMatches(where: $where) {
                data {
                    user { id }
                    sources { value }
                    matchingAtLevelSources { id }
                }
                paginatorInfo { total }
            }
        }
        GRAPHQL;

    public function testAtLevelSourceMatchesUserWithCommunityInterest(): void
    {
        $community = Community::factory()->create();

        $user = User::factory()->create([
            'work_email' => 'verified.employee@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        $interest = CommunityInterest::factory()->consented()->create([
            'user_id' => $user->id,
            'community_id' => $community->id,
        ]);

        // no community interest — should not match
        User::factory()->create();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->atLevelQuery, ['where' => []])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $user->id)
            ->assertJsonPath('data.talentRequestMatches.data.0.matchingAtLevelSources.0.id', $interest->id);
    }

    public function testAtLevelExcludesUsersWhoHaveNotConsentedToShareProfile(): void
    {
        $community = Community::factory()->create();

        $consented = User::factory()->create([
            'work_email' => 'verified.employee@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        CommunityInterest::factory()->consented()->create([
            'user_id' => $consented->id,
            'community_id' => $community->id,
        ]);

        $notConsented = User::factory()->create();
        CommunityInterest::factory()->consented(false)->create([
            'user_id' => $notConsented->id,
            'community_id' => $community->id,
        ]);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->atLevelQuery, ['where' => []])
            ->assertJsonFragment(['user' => ['id' => $consented->id]])
            ->assertJsonMissing(['user' => ['id' => $notConsented->id]]);
    }

    public function testAtLevelCommunityFilterNarrowsResults(): void
    {
        $matching = Community::factory()->create();
        $other = Community::factory()->create();

        $included = User::factory()->create([
            'work_email' => 'verified.employee@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        CommunityInterest::factory()->consented()->create([
            'user_id' => $included->id,
            'community_id' => $matching->id,
        ]);

        $excluded = User::factory()->create();
        CommunityInterest::factory()->consented()->create([
            'user_id' => $excluded->id,
            'community_id' => $other->id,
        ]);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->atLevelQuery, [
                'where' => ['applicantFilter' => ['community' => ['id' => $matching->id]]],
            ])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $included->id);
    }

    public function testTalentSourcesQualifiedInPoolOnlyExcludesAtLevelUsers(): void
    {
        $pool = Pool::factory()->create();
        $community = Community::factory()->create();

        $poolUser = $this->matchingUser($pool);

        // AT_LEVEL only — no pool candidates
        $atLevelUser = User::factory()->create();
        CommunityInterest::factory()->consented()->create([
            'user_id' => $atLevelUser->id,
            'community_id' => $community->id,
        ]);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->atLevelQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [TalentRequestSource::QUALIFIED_IN_POOL->name]]],
            ])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $poolUser->id);
    }

    public function testTalentSourcesAtLevelOnlyExcludesPoolOnlyUsers(): void
    {
        $pool = Pool::factory()->create();
        $community = Community::factory()->create();

        // QUALIFIED_IN_POOL only — no community interest
        $this->matchingUser($pool);

        $atLevelUser = User::factory()->create([
            'work_email' => 'verified.employee@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        $interest = CommunityInterest::factory()->consented()->create([
            'user_id' => $atLevelUser->id,
            'community_id' => $community->id,
        ]);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->atLevelQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [TalentRequestSource::AT_LEVEL->name]]],
            ])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $atLevelUser->id)
            ->assertJsonPath('data.talentRequestMatches.data.0.matchingAtLevelSources.0.id', $interest->id);
    }

    public function testAtLevelWorkStreamFilterMatchesUserWithoutCandidacy(): void
    {
        $community = Community::factory()->withWorkStreams()->create();

        $user = User::factory()->create([
            'work_email' => 'verified.employee@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        $interest = CommunityInterest::factory()->consented()->withWorkStreams()->for($user)->for($community)->create();
        $workStreamId = $interest->workStreams()->first()->id;

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->atLevelQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::AT_LEVEL->name],
                        'qualifiedInWorkStreams' => [['id' => $workStreamId]],
                    ],
                ],
            ])
            ->assertJsonFragment(['user' => ['id' => $user->id]]);
    }

    public function testAtLevelClassificationFilterMatchesUserWithoutCandidacy(): void
    {
        $classification = Classification::factory()->create();

        // a verified gov employee qualified in the classification — should match
        $user = User::factory()->create([
            'work_email' => 'verified.employee@gc.ca',
            'work_email_verified_at' => now(),
        ]);
        WorkExperience::factory()->for($user)->for($classification)->create([
            'employment_category' => EmploymentCategory::GOVERNMENT_OF_CANADA->name,
            'gov_employment_type' => GovEmployeeType::INDETERMINATE->name,
            'gov_position_type' => GovPositionType::SUBSTANTIVE->name,
            'end_date' => null,
        ]);
        CommunityInterest::factory()->consented()->for($user)->create();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->atLevelQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::AT_LEVEL->name],
                        'qualifiedInClassifications' => [['group' => $classification->group, 'level' => $classification->level]],
                    ],
                ],
            ])
            ->assertJsonFragment(['user' => ['id' => $user->id]]);
    }

    // Regression test for #17465 — the classification filter must require a
    // verified work email, not just computed_is_gov_employee, so an employee
    // who never verified their work email does not match at that level.
    public function testAtLevelClassificationFilterExcludesUnverifiedGovEmployee(): void
    {
        $classification = Classification::factory()->create();

        $unverified = User::factory()->create([
            'work_email' => 'unverified.employee@gc.ca',
            'work_email_verified_at' => null,
        ]);
        WorkExperience::factory()->for($unverified)->for($classification)->create([
            'employment_category' => EmploymentCategory::GOVERNMENT_OF_CANADA->name,
            'gov_employment_type' => GovEmployeeType::INDETERMINATE->name,
            'gov_position_type' => GovPositionType::SUBSTANTIVE->name,
            'end_date' => null,
        ]);
        CommunityInterest::factory()->consented()->for($unverified)->create();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->atLevelQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::AT_LEVEL->name],
                        'qualifiedInClassifications' => [['group' => $classification->group, 'level' => $classification->level]],
                    ],
                ],
            ])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 0);
    }

    public function testTalentSourcesAllSourcesReturnsBothPoolAndAtLevelUsers(): void
    {
        $pool = Pool::factory()->create();
        $community = Community::factory()->create();

        $poolUser = $this->matchingUser($pool);

        $atLevelUser = User::factory()->create([
            'work_email' => 'verified.employee@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        CommunityInterest::factory()->consented()->create([
            'user_id' => $atLevelUser->id,
            'community_id' => $community->id,
        ]);

        $userIds = $this->actingAs($this->admin, 'api')
            ->graphQL($this->atLevelQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [
                    TalentRequestSource::QUALIFIED_IN_POOL->name,
                    TalentRequestSource::AT_LEVEL->name,
                ]]],
            ])
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 2)
            ->json('data.talentRequestMatches.data.*.user.id');

        $this->assertContains($poolUser->id, $userIds);
        $this->assertContains($atLevelUser->id, $userIds);
    }

    public function testUserMatchingTwoSourcesIsOneRowAndCountedOnce(): void
    {
        $pool = Pool::factory()->create();
        $community = Community::factory()->create();

        // qualified in a pool and interested at level
        $user = $this->matchingUser($pool, [
            'work_email' => 'both.sources.user@gc.ca',
            'work_email_verified_at' => now(),
        ]);
        // a current government job, so the user stays a verified employee whatever experience the application factory adds
        WorkExperience::factory()->for($user)->create([
            'employment_category' => EmploymentCategory::GOVERNMENT_OF_CANADA->name,
            'gov_employment_type' => GovEmployeeType::INDETERMINATE->name,
            'gov_position_type' => GovPositionType::SUBSTANTIVE->name,
            'classification_id' => Classification::factory()->create()->id,
            'end_date' => null,
        ]);
        CommunityInterest::factory()->consented()->create([
            'user_id' => $user->id,
            'community_id' => $community->id,
        ]);

        $where = ['applicantFilter' => ['talentSources' => [
            TalentRequestSource::QUALIFIED_IN_POOL->name,
            TalentRequestSource::AT_LEVEL->name,
        ]]];

        $sources = $this->runMatches($where)
            ->assertJsonPath('data.talentRequestMatches.paginatorInfo.total', 1)
            ->assertJsonCount(1, 'data.talentRequestMatches.data')
            ->assertJsonPath('data.talentRequestMatches.data.0.user.id', $user->id)
            ->json('data.talentRequestMatches.data.0.sources.*.value');
        $this->assertEqualsCanonicalizing([
            TalentRequestSource::QUALIFIED_IN_POOL->name,
            TalentRequestSource::AT_LEVEL->name,
        ], $sources);

        $this->runCountMatches($where)
            ->assertJson(['data' => ['countTalentRequestMatches' => 1]]);
    }

    protected string $advancementQuery = <<<'GRAPHQL'
        query TalentRequestMatches($where: TalentRequestMatchFilterInput) {
            talentRequestMatches(where: $where) {
                data {
                    user { id }
                    sources { value }
                    matchingAdvancementSources { id }
                }
                paginatorInfo { total }
            }
        }
        GRAPHQL;

    protected string $lateralMovementQuery = <<<'GRAPHQL'
        query TalentRequestMatches($where: TalentRequestMatchFilterInput) {
            talentRequestMatches(where: $where) {
                data {
                    user { id }
                    sources { value }
                    matchingLateralMovementSources { id }
                }
                paginatorInfo { total }
            }
        }
        GRAPHQL;

    public function testAdvancementSourceMatchesApprovedNominee(): void
    {
        $community = Community::factory()->create();

        $group = $this->advancementUser($community);

        // no Community Interest and no nomination — should not match
        User::factory()->create();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, ['where' => []])
            ->assertJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            [
                                'user' => ['id' => $group->nominee_id],
                                'matchingAdvancementSources' => [['id' => $group->id]],
                            ],
                        ],
                        'paginatorInfo' => ['total' => 1],
                    ],
                ],
            ]);
    }

    public function testAdvancementExcludesUsersWhoHaveNotConsentedToShareProfile(): void
    {
        $community = Community::factory()->create();

        $user = User::factory()->create([
            'work_email' => 'advancement.noconsent@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        CommunityInterest::factory()->consented(false)->for($user)->for($community)->create();
        $event = TalentNominationEvent::factory()->create(['community_id' => $community->id]);
        $group = TalentNominationGroup::create([
            'nominee_id' => $user->id,
            'talent_nomination_event_id' => $event->id,
            'advancement_decision' => TalentNominationGroupDecision::APPROVED->name,
        ]);
        $group->advancement_referral_expiry_date = now()->addMonths(6);
        $group->save();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [TalentRequestSource::ADVANCEMENT->name]]],
            ])
            ->assertJsonFragment(['total' => 0]);
    }

    public function testAdvancementExcludesMatchWhenEligibilityInterestIsNotConsenting(): void
    {
        $nominationCommunity = Community::factory()->create();
        $otherCommunity = Community::factory()->withWorkStreams()->create();

        $user = User::factory()->create([
            'work_email' => 'advancement.mixedconsent@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);

        // Consents to share their interest in the nomination's own community...
        CommunityInterest::factory()->consented()->for($user)->for($nominationCommunity)->create();

        // ...but the work stream the filter asks about lives on a different, non-consenting interest.
        $otherInterest = CommunityInterest::factory()->consented(false)->withWorkStreams()->for($user)->for($otherCommunity)->create();
        $workStreamId = $otherInterest->workStreams()->first()->id;

        $event = TalentNominationEvent::factory()->create(['community_id' => $nominationCommunity->id]);
        $group = TalentNominationGroup::create([
            'nominee_id' => $user->id,
            'talent_nomination_event_id' => $event->id,
            'advancement_decision' => TalentNominationGroupDecision::APPROVED->name,
        ]);
        $group->advancement_referral_expiry_date = now()->addMonths(6);
        $group->save();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::ADVANCEMENT->name],
                        'qualifiedInWorkStreams' => [['id' => $workStreamId]],
                    ],
                ],
            ])
            ->assertJsonFragment(['total' => 0]);
    }

    public function testAdvancementExcludesUnapprovedDecision(): void
    {
        $community = Community::factory()->create();

        $this->advancementUser($community, advancementDecision: TalentNominationGroupDecision::REJECTED->name);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [TalentRequestSource::ADVANCEMENT->name]]],
            ])
            ->assertJsonFragment(['total' => 0]);
    }

    // "advancementReferralExpiryDate is current or past" in the source ticket actually means "not yet
    // expired" — a past expiry date must EXCLUDE the match. Confirmed with product.
    public function testAdvancementExcludesPastAdvancementReferralExpiryDate(): void
    {
        $community = Community::factory()->create();

        $this->advancementUser($community, advancementReferralExpiryDate: now()->subDay());

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [TalentRequestSource::ADVANCEMENT->name]]],
            ])
            ->assertJsonFragment(['total' => 0]);
    }

    public function testAdvancementExcludesUnverifiedGovEmployee(): void
    {
        $community = Community::factory()->create();

        $group = $this->advancementUser($community);
        $group->nominee->forceFill(['work_email_verified_at' => null])->save();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [TalentRequestSource::ADVANCEMENT->name]]],
            ])
            ->assertJsonFragment(['total' => 0]);
    }

    public function testAdvancementWorkStreamFilterMatchesUserWithoutCandidacy(): void
    {
        $community = Community::factory()->withWorkStreams()->create();

        $user = User::factory()->create([
            'work_email' => 'advancement.workstream@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        $interest = CommunityInterest::factory()->consented()->withWorkStreams()->for($user)->for($community)->create();
        $workStreamId = $interest->workStreams()->first()->id;
        $event = TalentNominationEvent::factory()->create(['community_id' => $community->id]);
        $group = TalentNominationGroup::create([
            'nominee_id' => $user->id,
            'talent_nomination_event_id' => $event->id,
            'advancement_decision' => TalentNominationGroupDecision::APPROVED->name,
        ]);
        $group->advancement_referral_expiry_date = now()->addMonths(6);
        $group->save();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::ADVANCEMENT->name],
                        'qualifiedInWorkStreams' => [['id' => $workStreamId]],
                    ],
                ],
            ])
            ->assertJsonFragment(['user' => ['id' => $user->id]]);
    }

    public function testAdvancementClassificationFilterMatchesAgainstAdvancementClassifications(): void
    {
        $community = Community::factory()->create();
        $classification = Classification::factory()->create();

        $group = $this->advancementUser($community, $classification);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::ADVANCEMENT->name],
                        'qualifiedInClassifications' => [['group' => $classification->group, 'level' => $classification->level]],
                    ],
                ],
            ])
            ->assertJsonFragment(['user' => ['id' => $group->nominee_id]]);
    }

    // Regression/divergence test: unlike AT_LEVEL, the classification filter for ADVANCEMENT
    // must match against the nomination group's advancementClassifications, not the nominee's
    // currentClassification.
    public function testAdvancementClassificationFilterIgnoresCurrentClassification(): void
    {
        $community = Community::factory()->create();
        $advancementClassification = Classification::factory()->create();
        $currentClassification = Classification::factory()->create();

        $group = $this->advancementUser($community, $advancementClassification);
        WorkExperience::factory()->for($group->nominee)->for($currentClassification)->create([
            'employment_category' => EmploymentCategory::GOVERNMENT_OF_CANADA->name,
            'gov_employment_type' => GovEmployeeType::INDETERMINATE->name,
            'gov_position_type' => GovPositionType::SUBSTANTIVE->name,
            'end_date' => null,
        ]);

        // filtering by the nominee's currentClassification (not their advancementClassifications) should not match
        $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::ADVANCEMENT->name],
                        'qualifiedInClassifications' => [['group' => $currentClassification->group, 'level' => $currentClassification->level]],
                    ],
                ],
            ])
            ->assertJsonFragment(['total' => 0]);

        // filtering by the group's advancementClassifications should match
        $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::ADVANCEMENT->name],
                        'qualifiedInClassifications' => [['group' => $advancementClassification->group, 'level' => $advancementClassification->level]],
                    ],
                ],
            ])
            ->assertJsonFragment(['user' => ['id' => $group->nominee_id]]);
    }

    public function testAdvancementCommunityFilterNarrowsResults(): void
    {
        $matching = Community::factory()->create();
        $other = Community::factory()->create();

        $included = $this->advancementUser($matching);

        // Community Interest is in $matching but the nomination event's community is $other —
        // should not match.
        $excludedUser = User::factory()->create([
            'work_email' => 'advancement.mismatch@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        CommunityInterest::factory()->consented()->for($excludedUser)->for($matching)->create();
        $event = TalentNominationEvent::factory()->create(['community_id' => $other->id]);
        $excludedGroup = TalentNominationGroup::create([
            'nominee_id' => $excludedUser->id,
            'talent_nomination_event_id' => $event->id,
            'advancement_decision' => TalentNominationGroupDecision::APPROVED->name,
        ]);
        $excludedGroup->advancement_referral_expiry_date = now()->addMonths(6);
        $excludedGroup->save();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, [
                'where' => ['applicantFilter' => [
                    'community' => ['id' => $matching->id],
                    // scope to ADVANCEMENT — otherwise $excludedUser's Community Interest in
                    // $matching alone would also satisfy AT_LEVEL for this community filter.
                    'talentSources' => [TalentRequestSource::ADVANCEMENT->name],
                ]],
            ])
            ->assertJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            ['user' => ['id' => $included->nominee_id]],
                        ],
                        'paginatorInfo' => ['total' => 1],
                    ],
                ],
            ]);
    }

    public function testTalentSourcesAdvancementOnlyExcludesOtherSourceUsers(): void
    {
        $pool = Pool::factory()->create();
        $community = Community::factory()->create();

        // QUALIFIED_IN_POOL only — no advancement nomination
        $this->matchingUser($pool);

        $group = $this->advancementUser($community);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [TalentRequestSource::ADVANCEMENT->name]]],
            ])
            ->assertJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            [
                                'user' => ['id' => $group->nominee_id],
                                'matchingAdvancementSources' => [['id' => $group->id]],
                            ],
                        ],
                        'paginatorInfo' => ['total' => 1],
                    ],
                ],
            ]);
    }

    public function testTalentSourcesAllSourcesReturnsAllThreeSourceUsers(): void
    {
        $pool = Pool::factory()->create();
        $atLevelCommunity = Community::factory()->create();
        $advancementCommunity = Community::factory()->create();

        $poolUser = $this->matchingUser($pool);

        $atLevelUser = User::factory()->create([
            'work_email' => 'verified.employee@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        CommunityInterest::factory()->consented()->create([
            'user_id' => $atLevelUser->id,
            'community_id' => $atLevelCommunity->id,
        ]);

        $advancementGroup = $this->advancementUser($advancementCommunity);

        $userIds = $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, ['where' => []])
            ->assertJsonFragment(['total' => 3])
            ->json('data.talentRequestMatches.data.*.user.id');

        $this->assertContains($poolUser->id, $userIds);
        $this->assertContains($atLevelUser->id, $userIds);
        $this->assertContains($advancementGroup->nominee_id, $userIds);
    }

    public function testLateralMovementSourceMatchesApprovedNominee(): void
    {
        $community = Community::factory()->create();

        $group = $this->lateralMovementUser($community);

        // no Community Interest and no nomination — should not match
        User::factory()->create();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->lateralMovementQuery, ['where' => []])
            ->assertJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            [
                                'user' => ['id' => $group->nominee_id],
                                'matchingLateralMovementSources' => [['id' => $group->id]],
                            ],
                        ],
                        'paginatorInfo' => ['total' => 1],
                    ],
                ],
            ]);
    }

    public function testLateralMovementExcludesUsersWhoHaveNotConsentedToShareProfile(): void
    {
        $community = Community::factory()->create();

        $user = User::factory()->create([
            'work_email' => 'lateral.movement.noconsent@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        CommunityInterest::factory()->consented(false)->for($user)->for($community)->create();
        $event = TalentNominationEvent::factory()->create(['community_id' => $community->id]);
        $group = TalentNominationGroup::create([
            'nominee_id' => $user->id,
            'talent_nomination_event_id' => $event->id,
            'lateral_movement_decision' => TalentNominationGroupDecision::APPROVED->name,
        ]);
        $group->lateral_movement_referral_expiry_date = now()->addMonths(6);
        $group->save();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->lateralMovementQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [TalentRequestSource::LATERAL_MOVEMENT->name]]],
            ])
            ->assertJsonFragment(['total' => 0]);
    }

    public function testLateralMovementExcludesMatchWhenEligibilityInterestIsNotConsenting(): void
    {
        $nominationCommunity = Community::factory()->create();
        $otherCommunity = Community::factory()->withWorkStreams()->create();

        $user = User::factory()->create([
            'work_email' => 'lateral.movement.mixedconsent@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);

        // Consents to share their interest in the nomination's own community...
        CommunityInterest::factory()->consented()->for($user)->for($nominationCommunity)->create();

        // ...but the work stream the filter asks about lives on a different, non-consenting interest.
        $otherInterest = CommunityInterest::factory()->consented(false)->withWorkStreams()->for($user)->for($otherCommunity)->create();
        $workStreamId = $otherInterest->workStreams()->first()->id;

        $event = TalentNominationEvent::factory()->create(['community_id' => $nominationCommunity->id]);
        $group = TalentNominationGroup::create([
            'nominee_id' => $user->id,
            'talent_nomination_event_id' => $event->id,
            'lateral_movement_decision' => TalentNominationGroupDecision::APPROVED->name,
        ]);
        $group->lateral_movement_referral_expiry_date = now()->addMonths(6);
        $group->save();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->lateralMovementQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::LATERAL_MOVEMENT->name],
                        'qualifiedInWorkStreams' => [['id' => $workStreamId]],
                    ],
                ],
            ])
            ->assertJsonFragment(['total' => 0]);
    }

    public function testLateralMovementExcludesUnapprovedDecision(): void
    {
        $community = Community::factory()->create();

        $this->lateralMovementUser($community, lateralMovementDecision: TalentNominationGroupDecision::REJECTED->name);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->lateralMovementQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [TalentRequestSource::LATERAL_MOVEMENT->name]]],
            ])
            ->assertJsonFragment(['total' => 0]);
    }

    // "referralExpiryDate is current or past" in the source ticket actually means "not yet
    // expired" — a past expiry date must EXCLUDE the match. Confirmed with product.
    public function testLateralMovementExcludesPastReferralExpiryDate(): void
    {
        $community = Community::factory()->create();

        $this->lateralMovementUser($community, lateralMovementReferralExpiryDate: now()->subDay());

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->lateralMovementQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [TalentRequestSource::LATERAL_MOVEMENT->name]]],
            ])
            ->assertJsonFragment(['total' => 0]);
    }

    public function testLateralMovementExcludesUnverifiedGovEmployee(): void
    {
        $community = Community::factory()->create();

        $group = $this->lateralMovementUser($community);
        $group->nominee->forceFill(['work_email_verified_at' => null])->save();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->lateralMovementQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [TalentRequestSource::LATERAL_MOVEMENT->name]]],
            ])
            ->assertJsonFragment(['total' => 0]);
    }

    public function testLateralMovementWorkStreamFilterMatchesUserWithoutCandidacy(): void
    {
        $community = Community::factory()->withWorkStreams()->create();

        $user = User::factory()->create([
            'work_email' => 'lateral.movement.workstream@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        $interest = CommunityInterest::factory()->consented()->withWorkStreams()->for($user)->for($community)->create();
        $workStreamId = $interest->workStreams()->first()->id;
        $event = TalentNominationEvent::factory()->create(['community_id' => $community->id]);
        $group = TalentNominationGroup::create([
            'nominee_id' => $user->id,
            'talent_nomination_event_id' => $event->id,
            'lateral_movement_decision' => TalentNominationGroupDecision::APPROVED->name,
        ]);
        $group->lateral_movement_referral_expiry_date = now()->addMonths(6);
        $group->save();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->lateralMovementQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::LATERAL_MOVEMENT->name],
                        'qualifiedInWorkStreams' => [['id' => $workStreamId]],
                    ],
                ],
            ])
            ->assertJsonFragment(['user' => ['id' => $user->id]]);
    }

    public function testLateralMovementClassificationFilterMatchesAgainstLateralMovementClassifications(): void
    {
        $community = Community::factory()->create();
        $classification = Classification::factory()->create();

        $group = $this->lateralMovementUser($community, $classification);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->lateralMovementQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::LATERAL_MOVEMENT->name],
                        'qualifiedInClassifications' => [['group' => $classification->group, 'level' => $classification->level]],
                    ],
                ],
            ])
            ->assertJsonFragment(['user' => ['id' => $group->nominee_id]]);
    }

    // Regression/divergence test: unlike AT_LEVEL, the classification filter for LATERAL_MOVEMENT
    // must match against the nomination group's lateralMovementClassifications, not the nominee's
    // currentClassification.
    public function testLateralMovementClassificationFilterIgnoresCurrentClassification(): void
    {
        $community = Community::factory()->create();
        $lateralMovementClassification = Classification::factory()->create();
        $currentClassification = Classification::factory()->create();

        $group = $this->lateralMovementUser($community, $lateralMovementClassification);
        WorkExperience::factory()->for($group->nominee)->for($currentClassification)->create([
            'employment_category' => EmploymentCategory::GOVERNMENT_OF_CANADA->name,
            'gov_employment_type' => GovEmployeeType::INDETERMINATE->name,
            'gov_position_type' => GovPositionType::SUBSTANTIVE->name,
            'end_date' => null,
        ]);

        // filtering by the nominee's currentClassification (not their lateralMovementClassifications) should not match
        $this->actingAs($this->admin, 'api')
            ->graphQL($this->lateralMovementQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::LATERAL_MOVEMENT->name],
                        'qualifiedInClassifications' => [['group' => $currentClassification->group, 'level' => $currentClassification->level]],
                    ],
                ],
            ])
            ->assertJsonFragment(['total' => 0]);

        // filtering by the group's lateralMovementClassifications should match
        $this->actingAs($this->admin, 'api')
            ->graphQL($this->lateralMovementQuery, [
                'where' => [
                    'applicantFilter' => [
                        'talentSources' => [TalentRequestSource::LATERAL_MOVEMENT->name],
                        'qualifiedInClassifications' => [['group' => $lateralMovementClassification->group, 'level' => $lateralMovementClassification->level]],
                    ],
                ],
            ])
            ->assertJsonFragment(['user' => ['id' => $group->nominee_id]]);
    }

    public function testLateralMovementCommunityFilterNarrowsResults(): void
    {
        $matching = Community::factory()->create();
        $other = Community::factory()->create();

        $included = $this->lateralMovementUser($matching);

        // Community Interest is in $matching but the nomination event's community is $other —
        // should not match.
        $excludedUser = User::factory()->create([
            'work_email' => 'lateral.movement.mismatch@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        CommunityInterest::factory()->consented()->for($excludedUser)->for($matching)->create();
        $event = TalentNominationEvent::factory()->create(['community_id' => $other->id]);
        $excludedGroup = TalentNominationGroup::create([
            'nominee_id' => $excludedUser->id,
            'talent_nomination_event_id' => $event->id,
            'lateral_movement_decision' => TalentNominationGroupDecision::APPROVED->name,
        ]);
        $excludedGroup->lateral_movement_referral_expiry_date = now()->addMonths(6);
        $excludedGroup->save();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->lateralMovementQuery, [
                'where' => ['applicantFilter' => [
                    'community' => ['id' => $matching->id],
                    // scope to LATERAL_MOVEMENT — otherwise $excludedUser's Community Interest in
                    // $matching alone would also satisfy AT_LEVEL for this community filter.
                    'talentSources' => [TalentRequestSource::LATERAL_MOVEMENT->name],
                ]],
            ])
            ->assertJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            ['user' => ['id' => $included->nominee_id]],
                        ],
                        'paginatorInfo' => ['total' => 1],
                    ],
                ],
            ]);
    }

    public function testTalentSourcesLateralMovementOnlyExcludesOtherSourceUsers(): void
    {
        $pool = Pool::factory()->create();
        $community = Community::factory()->create();

        // QUALIFIED_IN_POOL only — no lateral movement nomination
        $this->matchingUser($pool);

        $group = $this->lateralMovementUser($community);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->lateralMovementQuery, [
                'where' => ['applicantFilter' => ['talentSources' => [TalentRequestSource::LATERAL_MOVEMENT->name]]],
            ])
            ->assertJson([
                'data' => [
                    'talentRequestMatches' => [
                        'data' => [
                            [
                                'user' => ['id' => $group->nominee_id],
                                'matchingLateralMovementSources' => [['id' => $group->id]],
                            ],
                        ],
                        'paginatorInfo' => ['total' => 1],
                    ],
                ],
            ]);
    }

    public function testTalentSourcesAllSourcesReturnsAllFourSourceUsers(): void
    {
        $pool = Pool::factory()->create();
        $atLevelCommunity = Community::factory()->create();
        $advancementCommunity = Community::factory()->create();
        $lateralMovementCommunity = Community::factory()->create();

        $poolUser = $this->matchingUser($pool);

        $atLevelUser = User::factory()->create([
            'work_email' => 'verified.employee.four@gc.ca',
            'work_email_verified_at' => now(),
            'computed_is_gov_employee' => true,
        ]);
        CommunityInterest::factory()->consented()->create([
            'user_id' => $atLevelUser->id,
            'community_id' => $atLevelCommunity->id,
        ]);

        $advancementGroup = $this->advancementUser($advancementCommunity);
        $lateralMovementGroup = $this->lateralMovementUser($lateralMovementCommunity);

        $userIds = $this->actingAs($this->admin, 'api')
            ->graphQL($this->advancementQuery, ['where' => []])
            ->assertJsonFragment(['total' => 4])
            ->json('data.talentRequestMatches.data.*.user.id');

        $this->assertContains($poolUser->id, $userIds);
        $this->assertContains($atLevelUser->id, $userIds);
        $this->assertContains($advancementGroup->nominee_id, $userIds);
        $this->assertContains($lateralMovementGroup->nominee_id, $userIds);
    }
}
