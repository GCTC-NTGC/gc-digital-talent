<?php

namespace Tests\Feature;

use App\Enums\ErrorCode;
use App\Enums\TalentNominationGroupDecision;
use App\Enums\TalentRequestSource;
use App\Enums\TalentRequestTrackedUserNotReferredReason;
use App\Enums\TalentRequestTrackedUserNotSelectedReason;
use App\Enums\TalentRequestTrackedUserReferralDecision;
use App\Enums\TalentRequestTrackedUserSelectionDecision;
use App\Enums\TalentRequestTrackedUserStatus;
use App\Jobs\GenerateUserFile;
use App\Models\ApplicantFilter;
use App\Models\Classification;
use App\Models\Community;
use App\Models\CommunityInterest;
use App\Models\Pool;
use App\Models\PoolCandidate;
use App\Models\Skill;
use App\Models\TalentNominationEvent;
use App\Models\TalentNominationGroup;
use App\Models\TalentRequest;
use App\Models\TalentRequestTrackedUser;
use App\Models\User;
use App\Models\UserSkill;
use Carbon\CarbonImmutable;
use Database\Seeders\DepartmentSeeder;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;
use Tests\UsesProtectedGraphqlEndpoint;

class TalentRequestTrackedUserTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesProtectedGraphqlEndpoint;

    protected Community $community;

    protected User $admin;

    protected User $recruiter;

    protected string $query = <<<'GRAPHQL'
        query TrackedUsers($id: UUID!) {
            talentRequest(id: $id) {
                trackedUsers {
                    skillCount
                    user { id }
                    status { value }
                    referralDecision { value }
                    selectionDecision { value }
                    notReferredReason { value }
                    notSelectedReason { value }
                }
            }
        }
        GRAPHQL;

    protected string $filterQuery = <<<'GRAPHQL'
        query FilteredTrackedUsers($id: UUID!, $where: TalentRequestTrackedUserFilterInput) {
            talentRequest(id: $id) {
                trackedUsers(where: $where) {
                    user { id }
                    referralDecision { value }
                    selectionDecision { value }
                }
            }
        }
        GRAPHQL;

    protected string $paginatedQuery = <<<'GRAPHQL'
        query PaginatedTrackedUsers($talentRequestId: UUID!, $where: TalentRequestTrackedUserFilterInput) {
            talentRequestTrackedUsers(talentRequestId: $talentRequestId, where: $where) {
                data {
                    skillCount
                    user { id }
                    referralDecision { value }
                    selectionDecision { value }
                }
                paginatorInfo { total }
            }
        }
        GRAPHQL;

    protected string $sourcesQuery = <<<'GRAPHQL'
        query SourcesTrackedUsers($talentRequestId: UUID!) {
            talentRequestTrackedUsers(talentRequestId: $talentRequestId) {
                data {
                    user { id }
                    sources { value }
                    matchingQualifiedInPoolSources { pool { id } }
                    matchingAtLevelSources { id }
                    matchingAdvancementSources { id }
                    matchingLateralMovementSources { id }
                }
            }
        }
        GRAPHQL;

    protected string $bulkUpdateReferredMutation = <<<'GRAPHQL'
        mutation UpdateTrackedUsersReferred($ids: [UUID!]!) {
            updateTrackedUsersReferred(ids: $ids) {
                id
                referralDecision { value }
                notReferredReason { value }
                selectionDecision { value }
                notSelectedReason { value }
            }
        }
        GRAPHQL;

    protected string $bulkCreateReferredMutation = <<<'GRAPHQL'
        mutation CreateTrackedUsersReferred($userIds: [UUID!]!, $talentRequestId: UUID!) {
            createTrackedUsersReferred(userIds: $userIds, talentRequestId: $talentRequestId)
        }
        GRAPHQL;

    protected string $bulkCreateNotReferredMutation = <<<'GRAPHQL'
        mutation CreateTrackedUsersNotReferred(
            $userIds: [UUID!]!
            $talentRequestId: UUID!
            $notReferredReason: TalentRequestTrackedUserNotReferredReason!
        ) {
            createTrackedUsersNotReferred(
                userIds: $userIds
                talentRequestId: $talentRequestId
                notReferredReason: $notReferredReason
            )
        }
        GRAPHQL;

    protected string $bulkUpdateNotReferredMutation = <<<'GRAPHQL'
        mutation UpdateTrackedUsersNotReferred($ids: [UUID!]!, $notReferredReason: TalentRequestTrackedUserNotReferredReason!) {
            updateTrackedUsersNotReferred(ids: $ids, notReferredReason: $notReferredReason) {
                id
                referralDecision { value }
                notReferredReason { value }
                selectionDecision { value }
                notSelectedReason { value }
            }
        }
        GRAPHQL;

    protected string $bulkUpdateSelectedMutation = <<<'GRAPHQL'
        mutation UpdateTrackedUsersSelected($ids: [UUID!]!) {
            updateTrackedUsersSelected(ids: $ids) {
                id
                referralDecision { value }
                notReferredReason { value }
                selectionDecision { value }
            }
        }
        GRAPHQL;

    protected string $bulkUpdateNotSelectedMutation = <<<'GRAPHQL'
        mutation UpdateTrackedUsersNotSelected($ids: [UUID!]!, $notSelectedReason: TalentRequestTrackedUserNotSelectedReason!) {
            updateTrackedUsersNotSelected(ids: $ids, notSelectedReason: $notSelectedReason) {
                id
                referralDecision { value }
                selectionDecision { value }
                notSelectedReason { value }
            }
        }
        GRAPHQL;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([
            RolePermissionSeeder::class,
            DepartmentSeeder::class,
        ]);

        $this->community = Community::factory()->create();

        $this->admin = User::factory()
            ->asAdmin()
            ->create([
                'email' => 'admin@test.com',
                'sub' => 'admin@test.com',
            ]);

        $this->recruiter = User::factory()
            ->asCommunityRecruiter([$this->community->id])
            ->create([
                'email' => 'recruiter@test.com',
                'sub' => 'recruiter@test.com',
            ]);
    }

    private function createRequest(): TalentRequest
    {
        return TalentRequest::factory()->create(['community_id' => $this->community->id]);
    }

    // a user the recruiter can view: an applicant to a published pool in the request's community
    private function createViewableUser(): User
    {
        $pool = Pool::factory()->published()->create(['community_id' => $this->community->id]);
        $user = User::factory()->create();
        PoolCandidate::factory()->for($user)->for($pool)->create(['submitted_at' => CarbonImmutable::now()]);

        return $user;
    }

    public function testReturnsEmptyArrayWhenNoTrackedUsers(): void
    {
        $request = $this->createRequest();

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->query, ['id' => $request->id])
            ->assertJson(['data' => ['talentRequest' => ['trackedUsers' => []]]]);
    }

    /**
     * @return array<string, array{0: string, 1: array<string, mixed>}>
     */
    public static function decisionFieldsProvider(): array
    {
        return [
            'no decisions' => [
                'default',
                [
                    'status' => null,
                    'referralDecision' => null,
                    'selectionDecision' => null,
                    'notReferredReason' => null,
                    'notSelectedReason' => null,
                ],
            ],
            'referred' => [
                'referred',
                [
                    'status' => ['value' => TalentRequestTrackedUserStatus::REFERRED->name],
                    'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                    'selectionDecision' => null,
                    'notReferredReason' => null,
                    'notSelectedReason' => null,
                ],
            ],
            'not referred with reason' => [
                'notReferred',
                [
                    'status' => ['value' => TalentRequestTrackedUserStatus::NOT_REFERRED->name],
                    'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name],
                    'notReferredReason' => ['value' => TalentRequestTrackedUserNotReferredReason::OTHER->name],
                    'selectionDecision' => null,
                    'notSelectedReason' => null,
                ],
            ],
            'selected' => [
                'selected',
                [
                    'status' => ['value' => TalentRequestTrackedUserStatus::SELECTED->name],
                    'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                    'selectionDecision' => ['value' => TalentRequestTrackedUserSelectionDecision::SELECTED->name],
                    'notReferredReason' => null,
                    'notSelectedReason' => null,
                ],
            ],
            'not selected with reason' => [
                'notSelected',
                [
                    'status' => ['value' => TalentRequestTrackedUserStatus::NOT_SELECTED->name],
                    'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                    'selectionDecision' => ['value' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name],
                    'notSelectedReason' => ['value' => TalentRequestTrackedUserNotSelectedReason::OTHER->name],
                    'notReferredReason' => null,
                ],
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $expected
     */
    #[DataProvider('decisionFieldsProvider')]
    public function testDecisionFieldsResolve(string $state, array $expected): void
    {
        $request = $this->createRequest();
        $user = User::factory()->create();

        $factory = match ($state) {
            'default' => TalentRequestTrackedUser::factory(),
            'referred' => TalentRequestTrackedUser::factory()->referred(),
            'notReferred' => TalentRequestTrackedUser::factory()->notReferred(TalentRequestTrackedUserNotReferredReason::OTHER),
            'selected' => TalentRequestTrackedUser::factory()->selected(),
            'notSelected' => TalentRequestTrackedUser::factory()->notSelected(TalentRequestTrackedUserNotSelectedReason::OTHER),
        };
        $factory->create([
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
        ]);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->query, ['id' => $request->id])
            ->assertJsonFragment([
                'user' => ['id' => $user->id],
                ...$expected,
            ]);
    }

    /**
     * @return array<string, array{0: int, 1: int}>
     */
    public static function skillCountProvider(): array
    {
        return [
            'no matching skills' => [0, 0],
            'one matching skill' => [1, 1],
            'all matching skills' => [3, 3],
        ];
    }

    #[DataProvider('skillCountProvider')]
    public function testSkillCountCountsOnlyApplicantFilterSkills(int $matching, int $expected): void
    {
        $filterSkills = Skill::factory()->count(3)->create();
        $filter = ApplicantFilter::factory()->create(['community_id' => $this->community->id]);
        $filter->skills()->sync($filterSkills->pluck('id')->all());

        $request = TalentRequest::factory()->create([
            'community_id' => $this->community->id,
            'applicant_filter_id' => $filter->id,
        ]);

        $user = User::factory()->create();
        // an unrelated skill that must never be counted
        UserSkill::factory()->create(['user_id' => $user->id, 'skill_id' => Skill::factory()->create()->id]);
        foreach ($filterSkills->take($matching) as $skill) {
            UserSkill::factory()->create(['user_id' => $user->id, 'skill_id' => $skill->id]);
        }

        TalentRequestTrackedUser::factory()->create([
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
        ]);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->query, ['id' => $request->id])
            ->assertJsonFragment([
                'user' => ['id' => $user->id],
                'skillCount' => $expected,
            ]);
    }

    public function testPlatformAdminSeesAllTrackedUsers(): void
    {
        $request = $this->createRequest();
        $users = User::factory()->count(3)->create();
        foreach ($users as $user) {
            TalentRequestTrackedUser::factory()->create([
                'talent_request_id' => $request->id,
                'user_id' => $user->id,
            ]);
        }

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->query, ['id' => $request->id])
            ->assertJsonCount(3, 'data.talentRequest.trackedUsers');
    }

    public function testTrackedUsersFilteredToThoseTheViewerCanSee(): void
    {
        $request = $this->createRequest();

        // viewable: applicant with a submitted candidate in a published pool of the community
        $pool = Pool::factory()->published()
            ->create(['community_id' => $this->community->id]);
        $viewableUser = User::factory()->create();
        PoolCandidate::factory()->for($viewableUser)->for($pool)
            ->create(['submitted_at' => CarbonImmutable::now()]);

        // hidden: plain applicant with no candidacy in the community
        $hiddenUser = User::factory()->create();

        foreach ([$viewableUser, $hiddenUser] as $user) {
            TalentRequestTrackedUser::factory()->create([
                'talent_request_id' => $request->id,
                'user_id' => $user->id,
            ]);
        }

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->query, ['id' => $request->id])
            ->assertJsonCount(1, 'data.talentRequest.trackedUsers')
            ->assertJsonFragment(['user' => ['id' => $viewableUser->id]])
            ->assertJsonMissing(['user' => ['id' => $hiddenUser->id]]);
    }

    /**
     * @return array<string, array{0: string}>
     */
    public static function cannotViewRequestProvider(): array
    {
        return [
            'base user' => ['base_user'],
            'recruiter of other community' => ['other_recruiter'],
        ];
    }

    #[DataProvider('cannotViewRequestProvider')]
    public function testRolesWithoutAccessCannotViewRequest(string $role): void
    {
        $request = $this->createRequest();

        $actor = match ($role) {
            'base_user' => User::factory()->create(),
            'other_recruiter' => User::factory()->asCommunityRecruiter([Community::factory()->create()->id])->create(),
        };

        $this->actingAs($actor, 'api')
            ->graphQL($this->query, ['id' => $request->id])
            ->assertGraphQLErrorMessage('This action is unauthorized.');
    }

    public function testUnauthenticatedCannotViewRequest(): void
    {
        $request = $this->createRequest();

        $this->graphQL($this->query, ['id' => $request->id])
            ->assertGraphQLErrorMessage('Unauthenticated.');
    }

    /**
     * @return array<string, array{0: array<int, string>, 1: array<int, string>}>
     */
    public static function statusFilterProvider(): array
    {
        return [
            // "Referred" is the awaiting-decision state: a selected/not-selected user was
            // also referred, but their current status is the selection decision, so they
            // must NOT show up here.
            'referred (awaiting decision) only' => [
                [TalentRequestTrackedUserStatus::REFERRED->name],
                ['referred'],
            ],
            'not referred only' => [
                [TalentRequestTrackedUserStatus::NOT_REFERRED->name],
                ['notReferred'],
            ],
            'selected only' => [
                [TalentRequestTrackedUserStatus::SELECTED->name],
                ['selected'],
            ],
            'not selected only' => [
                [TalentRequestTrackedUserStatus::NOT_SELECTED->name],
                ['notSelected'],
            ],
            'referred or selected' => [
                [
                    TalentRequestTrackedUserStatus::REFERRED->name,
                    TalentRequestTrackedUserStatus::SELECTED->name,
                ],
                ['referred', 'selected'],
            ],
            'all statuses' => [
                [
                    TalentRequestTrackedUserStatus::NOT_REFERRED->name,
                    TalentRequestTrackedUserStatus::REFERRED->name,
                    TalentRequestTrackedUserStatus::SELECTED->name,
                    TalentRequestTrackedUserStatus::NOT_SELECTED->name,
                ],
                ['notReferred', 'referred', 'selected', 'notSelected'],
            ],
        ];
    }

    /**
     * Seed one tracked user for each flow state on the given request.
     *
     * @return array<string, User>
     */
    private function seedTrackedUsersForEachStatus(TalentRequest $request): array
    {
        $users = [
            'notReferred' => User::factory()->create(),
            'referred' => User::factory()->create(),
            'selected' => User::factory()->create(),
            'notSelected' => User::factory()->create(),
        ];

        TalentRequestTrackedUser::factory()->notReferred()->create([
            'talent_request_id' => $request->id,
            'user_id' => $users['notReferred']->id,
        ]);
        TalentRequestTrackedUser::factory()->referred()->create([
            'talent_request_id' => $request->id,
            'user_id' => $users['referred']->id,
        ]);
        TalentRequestTrackedUser::factory()->selected()->create([
            'talent_request_id' => $request->id,
            'user_id' => $users['selected']->id,
        ]);
        TalentRequestTrackedUser::factory()->notSelected()->create([
            'talent_request_id' => $request->id,
            'user_id' => $users['notSelected']->id,
        ]);

        return $users;
    }

    /**
     * @param  array<int, string>  $filter
     * @param  array<int, string>  $expectedKeys
     */
    #[DataProvider('statusFilterProvider')]
    public function testFilterByStatus(array $filter, array $expectedKeys): void
    {
        $request = $this->createRequest();
        $users = $this->seedTrackedUsersForEachStatus($request);

        $response = $this->actingAs($this->admin, 'api')
            ->graphQL($this->filterQuery, [
                'id' => $request->id,
                'where' => ['statuses' => $filter],
            ])
            ->assertJsonCount(count($expectedKeys), 'data.talentRequest.trackedUsers');

        foreach ($expectedKeys as $key) {
            $response->assertJsonFragment(['user' => ['id' => $users[$key]->id]]);
        }
    }

    public function testPaginatedScopedToGivenRequest(): void
    {
        $request = $this->createRequest();
        $otherRequest = $this->createRequest();

        $included = User::factory()->create();
        $excluded = User::factory()->create();

        TalentRequestTrackedUser::factory()->create([
            'talent_request_id' => $request->id,
            'user_id' => $included->id,
        ]);
        TalentRequestTrackedUser::factory()->create([
            'talent_request_id' => $otherRequest->id,
            'user_id' => $excluded->id,
        ]);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->paginatedQuery, ['talentRequestId' => $request->id])
            ->assertJsonCount(1, 'data.talentRequestTrackedUsers.data')
            ->assertJsonFragment(['user' => ['id' => $included->id]])
            ->assertJsonMissing(['user' => ['id' => $excluded->id]]);
    }

    public function testPaginatedPlatformAdminSeesAllTrackedUsers(): void
    {
        $request = $this->createRequest();
        $users = User::factory()->count(3)->create();
        foreach ($users as $user) {
            TalentRequestTrackedUser::factory()->create([
                'talent_request_id' => $request->id,
                'user_id' => $user->id,
            ]);
        }

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->paginatedQuery, ['talentRequestId' => $request->id])
            ->assertJsonCount(3, 'data.talentRequestTrackedUsers.data')
            ->assertJsonFragment(['total' => 3]);
    }

    public function testPaginatedTrackedUsersFilteredToThoseTheViewerCanSee(): void
    {
        $request = $this->createRequest();

        // viewable: applicant with a submitted candidate in a published pool of the community
        $pool = Pool::factory()->published()
            ->create(['community_id' => $this->community->id]);
        $viewableUser = User::factory()->create();
        PoolCandidate::factory()->for($viewableUser)->for($pool)
            ->create(['submitted_at' => CarbonImmutable::now()]);

        // hidden: plain applicant with no candidacy in the community
        $hiddenUser = User::factory()->create();

        foreach ([$viewableUser, $hiddenUser] as $user) {
            TalentRequestTrackedUser::factory()->create([
                'talent_request_id' => $request->id,
                'user_id' => $user->id,
            ]);
        }

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->paginatedQuery, ['talentRequestId' => $request->id])
            ->assertJsonCount(1, 'data.talentRequestTrackedUsers.data')
            ->assertJsonFragment(['user' => ['id' => $viewableUser->id]])
            ->assertJsonMissing(['user' => ['id' => $hiddenUser->id]]);
    }

    #[DataProvider('skillCountProvider')]
    public function testPaginatedSkillCountCountsOnlyApplicantFilterSkills(int $matching, int $expected): void
    {
        $filterSkills = Skill::factory()->count(3)->create();
        $filter = ApplicantFilter::factory()->create(['community_id' => $this->community->id]);
        $filter->skills()->sync($filterSkills->pluck('id')->all());

        $request = TalentRequest::factory()->create([
            'community_id' => $this->community->id,
            'applicant_filter_id' => $filter->id,
        ]);

        $user = User::factory()->create();
        // an unrelated skill that must never be counted
        UserSkill::factory()->create(['user_id' => $user->id, 'skill_id' => Skill::factory()->create()->id]);
        foreach ($filterSkills->take($matching) as $skill) {
            UserSkill::factory()->create(['user_id' => $user->id, 'skill_id' => $skill->id]);
        }

        TalentRequestTrackedUser::factory()->create([
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
        ]);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->paginatedQuery, ['talentRequestId' => $request->id])
            ->assertJsonFragment([
                'user' => ['id' => $user->id],
                'skillCount' => $expected,
            ]);
    }

    #[DataProvider('cannotViewRequestProvider')]
    public function testPaginatedRolesWithoutAccessCannotViewRequest(string $role): void
    {
        $request = $this->createRequest();

        $actor = match ($role) {
            'base_user' => User::factory()->create(),
            'other_recruiter' => User::factory()->asCommunityRecruiter([Community::factory()->create()->id])->create(),
        };

        $this->actingAs($actor, 'api')
            ->graphQL($this->paginatedQuery, ['talentRequestId' => $request->id])
            ->assertGraphQLErrorMessage('This action is unauthorized.');
    }

    public function testPaginatedUnauthenticatedCannotViewRequest(): void
    {
        $request = $this->createRequest();

        $this->graphQL($this->paginatedQuery, ['talentRequestId' => $request->id])
            ->assertGraphQLErrorMessage('Unauthenticated.');
    }

    /**
     * @param  array<int, string>  $filter
     * @param  array<int, string>  $expectedKeys
     */
    #[DataProvider('statusFilterProvider')]
    public function testPaginatedFilterByStatus(array $filter, array $expectedKeys): void
    {
        $request = $this->createRequest();
        $users = $this->seedTrackedUsersForEachStatus($request);

        $response = $this->actingAs($this->admin, 'api')
            ->graphQL($this->paginatedQuery, [
                'talentRequestId' => $request->id,
                'where' => ['statuses' => $filter],
            ])
            ->assertJsonCount(count($expectedKeys), 'data.talentRequestTrackedUsers.data');

        foreach ($expectedKeys as $key) {
            $response->assertJsonFragment(['user' => ['id' => $users[$key]->id]]);
        }
    }

    /**
     * @return array<string, array{0: string, 1: string}>
     */
    public static function generalSearchProvider(): array
    {
        return [
            'first name' => ['Alice', 'alice'],
            'last name' => ['Jones', 'bob'],
            'full name' => ['Alice Smith', 'alice'],
            'email' => ['bob@example', 'bob'],
        ];
    }

    #[DataProvider('generalSearchProvider')]
    public function testPaginatedGeneralSearchMatchesNameOrEmail(string $search, string $expectedKey): void
    {
        $request = $this->createRequest();
        $users = [
            'alice' => User::factory()->create([
                'first_name' => 'Alice',
                'last_name' => 'Smith',
                'email' => 'alice@example.com',
            ]),
            'bob' => User::factory()->create([
                'first_name' => 'Bob',
                'last_name' => 'Jones',
                'email' => 'bob@example.com',
            ]),
        ];

        foreach ($users as $user) {
            TalentRequestTrackedUser::factory()->create([
                'talent_request_id' => $request->id,
                'user_id' => $user->id,
            ]);
        }

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->paginatedQuery, [
                'talentRequestId' => $request->id,
                'where' => ['generalSearch' => $search],
            ])
            ->assertJsonCount(1, 'data.talentRequestTrackedUsers.data')
            ->assertJsonFragment(['user' => ['id' => $users[$expectedKey]->id]]);
    }

    public function testPaginatedOrderBySkillCount(): void
    {
        $orderedQuery = <<<'GRAPHQL'
            query OrderedTrackedUsers($talentRequestId: UUID!, $orderBy: [AdvancedOrderByInput!]) {
                talentRequestTrackedUsers(talentRequestId: $talentRequestId, orderBy: $orderBy) {
                    data {
                        skillCount
                        user { id }
                    }
                }
            }
            GRAPHQL;

        $filterSkills = Skill::factory()->count(3)->create();
        $filter = ApplicantFilter::factory()->create(['community_id' => $this->community->id]);
        $filter->skills()->sync($filterSkills->pluck('id')->all());

        $request = TalentRequest::factory()->create([
            'community_id' => $this->community->id,
            'applicant_filter_id' => $filter->id,
        ]);

        // none / one / all matching skills
        $none = User::factory()->create();
        $one = User::factory()->create();
        $all = User::factory()->create();

        UserSkill::factory()->create(['user_id' => $one->id, 'skill_id' => $filterSkills[0]->id]);
        foreach ($filterSkills as $skill) {
            UserSkill::factory()->create(['user_id' => $all->id, 'skill_id' => $skill->id]);
        }

        foreach ([$none, $one, $all] as $user) {
            TalentRequestTrackedUser::factory()->create([
                'talent_request_id' => $request->id,
                'user_id' => $user->id,
            ]);
        }

        $descIds = $this->actingAs($this->admin, 'api')
            ->graphQL($orderedQuery, [
                'talentRequestId' => $request->id,
                'orderBy' => [['scope' => 'orderBySkillCount', 'direction' => 'DESC']],
            ])
            ->json('data.talentRequestTrackedUsers.data.*.user.id');
        $this->assertEquals([$all->id, $one->id, $none->id], $descIds);

        $ascIds = $this->actingAs($this->admin, 'api')
            ->graphQL($orderedQuery, [
                'talentRequestId' => $request->id,
                'orderBy' => [['scope' => 'orderBySkillCount', 'direction' => 'ASC']],
            ])
            ->json('data.talentRequestTrackedUsers.data.*.user.id');
        $this->assertEquals([$none->id, $one->id, $all->id], $ascIds);
    }

    public function testDownloadAllTrackedUsersExcelDispatchesJob(): void
    {
        Queue::fake();

        $request = $this->createRequest();
        $this->seedTrackedUsersForEachStatus($request);

        $this->actingAs($this->admin, 'api')
            ->graphQL(/** @lang GraphQL */ '
                mutation DownloadTrackedUsersExcel($talentRequestId: UUID!, $where: TalentRequestTrackedUserFilterInput) {
                    downloadTrackedUsersExcel(talentRequestId: $talentRequestId, where: $where)
                }
            ', [
                'talentRequestId' => $request->id,
                'where' => ['statuses' => [TalentRequestTrackedUserStatus::REFERRED->name]],
            ])
            ->assertJson(['data' => ['downloadTrackedUsersExcel' => true]]);

        Queue::assertPushed(GenerateUserFile::class);
    }

    #[DataProvider('cannotViewRequestProvider')]
    public function testDownloadAllTrackedUsersExcelRolesWithoutAccessCannotDownload(string $role): void
    {
        Queue::fake();

        $request = $this->createRequest();

        $actor = match ($role) {
            'base_user' => User::factory()->create(),
            'other_recruiter' => User::factory()->asCommunityRecruiter([Community::factory()->create()->id])->create(),
        };

        $this->actingAs($actor, 'api')
            ->graphQL(/** @lang GraphQL */ '
                mutation DownloadTrackedUsersExcel($talentRequestId: UUID!) {
                    downloadTrackedUsersExcel(talentRequestId: $talentRequestId)
                }
            ', ['talentRequestId' => $request->id])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        Queue::assertNotPushed(GenerateUserFile::class);
    }

    public function testUpdateTrackedUsersReferredBulkIdsMutation(): void
    {
        $request = $this->createRequest();
        $users = collect(range(1, 3))->map(fn () => $this->createViewableUser());

        $toUpdateA = TalentRequestTrackedUser::factory()->notSelected(TalentRequestTrackedUserNotSelectedReason::OTHER)->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[0]->id,
        ]);
        $toUpdateB = TalentRequestTrackedUser::factory()->notSelected(TalentRequestTrackedUserNotSelectedReason::OTHER)->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[1]->id,
        ]);
        $untouched = TalentRequestTrackedUser::factory()->notSelected(TalentRequestTrackedUserNotSelectedReason::OTHER)->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[2]->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->bulkUpdateReferredMutation, [
                'ids' => [$toUpdateA->id, $toUpdateB->id],
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonCount(2, 'data.updateTrackedUsersReferred')
            ->assertJsonFragment([
                'id' => $toUpdateA->id,
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'notReferredReason' => null,
                'selectionDecision' => null,
                'notSelectedReason' => null,
            ])
            ->assertJsonFragment([
                'id' => $toUpdateB->id,
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'notReferredReason' => null,
                'selectionDecision' => null,
                'notSelectedReason' => null,
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $toUpdateA->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'not_referred_reason' => null,
            'selection_decision' => null,
            'not_selected_reason' => null,
        ]);
        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $toUpdateB->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'not_referred_reason' => null,
            'selection_decision' => null,
            'not_selected_reason' => null,
        ]);
        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $untouched->id,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name,
            'not_selected_reason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
        ]);
    }

    public function testUnauthorizedUserCannotUpdateTrackedUsersReferredBulkIdsMutation(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->notReferred(TalentRequestTrackedUserNotReferredReason::OTHER)->create([
            'talent_request_id' => $request->id,
            'user_id' => User::factory()->create()->id,
        ]);
        $unauthorizedUser = User::factory()->create();

        $this->actingAs($unauthorizedUser, 'api')
            ->graphQL($this->bulkUpdateReferredMutation, [
                'ids' => [$trackedUser->id],
            ])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
            'not_referred_reason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
        ]);
    }

    public function testCreateTrackedUsersReferred(): void
    {
        $request = $this->createRequest();
        $users = collect(range(1, 3))->map(fn () => $this->createViewableUser());

        $existing = TalentRequestTrackedUser::factory()->selected()->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[0]->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->bulkCreateReferredMutation, [
                'userIds' => [$users[0]->id, $users[1]->id],
                'talentRequestId' => $request->id,
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonFragment([
                'createTrackedUsersReferred' => true,
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $existing->id,
            'talent_request_id' => $request->id,
            'user_id' => $users[0]->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'not_referred_reason' => null,
            'selection_decision' => null,
            'not_selected_reason' => null,
        ]);
        $this->assertDatabaseHas('talent_request_tracked_users', [
            'talent_request_id' => $request->id,
            'user_id' => $users[1]->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'not_referred_reason' => null,
        ]);
        $this->assertDatabaseMissing('talent_request_tracked_users', [
            'talent_request_id' => $request->id,
            'user_id' => $users[2]->id,
        ]);
        $this->assertDatabaseCount('talent_request_tracked_users', 2);
    }

    public function testUnauthorizedUserCannotCreateTrackedUsersReferred(): void
    {
        $request = $this->createRequest();
        $user = User::factory()->create();
        $unauthorizedUser = User::factory()->create();

        $this->actingAs($unauthorizedUser, 'api')
            ->graphQL($this->bulkCreateReferredMutation, [
                'userIds' => [$user->id],
                'talentRequestId' => $request->id,
            ])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        $this->assertDatabaseMissing('talent_request_tracked_users', [
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
        ]);
    }

    public function testCreateTrackedUsersNotReferred(): void
    {
        $request = $this->createRequest();
        $users = collect(range(1, 3))->map(fn () => $this->createViewableUser());

        $existing = TalentRequestTrackedUser::factory()->selected()->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[0]->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->bulkCreateNotReferredMutation, [
                'userIds' => [$users[0]->id, $users[1]->id],
                'talentRequestId' => $request->id,
                'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonFragment([
                'createTrackedUsersNotReferred' => true,
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $existing->id,
            'talent_request_id' => $request->id,
            'user_id' => $users[0]->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
            'not_referred_reason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
            'selection_decision' => null,
            'not_selected_reason' => null,
        ]);
        $this->assertDatabaseHas('talent_request_tracked_users', [
            'talent_request_id' => $request->id,
            'user_id' => $users[1]->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
            'not_referred_reason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
            'selection_decision' => null,
            'not_selected_reason' => null,
        ]);
        $this->assertDatabaseMissing('talent_request_tracked_users', [
            'talent_request_id' => $request->id,
            'user_id' => $users[2]->id,
        ]);
        $this->assertDatabaseCount('talent_request_tracked_users', 2);
    }

    public function testUnauthorizedUserCannotCreateTrackedUsersNotReferred(): void
    {
        $request = $this->createRequest();
        $user = User::factory()->create();
        $unauthorizedUser = User::factory()->create();

        $this->actingAs($unauthorizedUser, 'api')
            ->graphQL($this->bulkCreateNotReferredMutation, [
                'userIds' => [$user->id],
                'talentRequestId' => $request->id,
                'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
            ])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        $this->assertDatabaseMissing('talent_request_tracked_users', [
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
        ]);
    }

    public function testUpdateTrackedUsersNotReferredBulkIdsMutation(): void
    {
        $request = $this->createRequest();
        $users = collect(range(1, 3))->map(fn () => $this->createViewableUser());

        $toUpdateA = TalentRequestTrackedUser::factory()->selected()->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[0]->id,
        ]);
        $toUpdateB = TalentRequestTrackedUser::factory()->selected()->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[1]->id,
        ]);
        $untouched = TalentRequestTrackedUser::factory()->selected()->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[2]->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->bulkUpdateNotReferredMutation, [
                'ids' => [$toUpdateA->id, $toUpdateB->id],
                'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonCount(2, 'data.updateTrackedUsersNotReferred')
            ->assertJsonFragment([
                'id' => $toUpdateA->id,
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name],
                'notReferredReason' => ['value' => TalentRequestTrackedUserNotReferredReason::OTHER->name],
                'selectionDecision' => null,
                'notSelectedReason' => null,
            ])
            ->assertJsonFragment([
                'id' => $toUpdateB->id,
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name],
                'notReferredReason' => ['value' => TalentRequestTrackedUserNotReferredReason::OTHER->name],
                'selectionDecision' => null,
                'notSelectedReason' => null,
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $toUpdateA->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
            'not_referred_reason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
            'selection_decision' => null,
            'not_selected_reason' => null,
        ]);
        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $toUpdateB->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
            'not_referred_reason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
            'selection_decision' => null,
            'not_selected_reason' => null,
        ]);
        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $untouched->id,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::SELECTED->name,
        ]);
    }

    public function testUnauthorizedUserCannotUpdateTrackedUsersNotReferredBulkIdsMutation(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->selected()->create([
            'talent_request_id' => $request->id,
            'user_id' => User::factory()->create()->id,
        ]);
        $unauthorizedUser = User::factory()->create();

        $this->actingAs($unauthorizedUser, 'api')
            ->graphQL($this->bulkUpdateNotReferredMutation, [
                'ids' => [$trackedUser->id],
                'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
            ])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::SELECTED->name,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'not_referred_reason' => null,
        ]);
    }

    public function testUpdateTrackedUsersSelectedBulkIdsMutation(): void
    {
        $request = $this->createRequest();
        $users = collect(range(1, 3))->map(fn () => $this->createViewableUser());

        $toUpdateA = TalentRequestTrackedUser::factory()->notSelected(TalentRequestTrackedUserNotSelectedReason::OTHER)->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[0]->id,
        ]);
        $toUpdateB = TalentRequestTrackedUser::factory()->notSelected(TalentRequestTrackedUserNotSelectedReason::OTHER)->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[1]->id,
        ]);
        $untouched = TalentRequestTrackedUser::factory()->notSelected(TalentRequestTrackedUserNotSelectedReason::OTHER)->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[2]->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->bulkUpdateSelectedMutation, [
                'ids' => [$toUpdateA->id, $toUpdateB->id],
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonCount(2, 'data.updateTrackedUsersSelected')
            ->assertJsonFragment([
                'id' => $toUpdateA->id,
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'selectionDecision' => ['value' => TalentRequestTrackedUserSelectionDecision::SELECTED->name],
                'notReferredReason' => null,
            ])
            ->assertJsonFragment([
                'id' => $toUpdateB->id,
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'selectionDecision' => ['value' => TalentRequestTrackedUserSelectionDecision::SELECTED->name],
                'notReferredReason' => null,
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $toUpdateA->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::SELECTED->name,
            'not_referred_reason' => null,
        ]);
        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $toUpdateB->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::SELECTED->name,
            'not_referred_reason' => null,
        ]);
        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $untouched->id,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name,
        ]);
    }

    public function testUnauthorizedUserCannotUpdateTrackedUsersSelectedBulkIdsMutation(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->notSelected(TalentRequestTrackedUserNotSelectedReason::OTHER)->create([
            'talent_request_id' => $request->id,
            'user_id' => User::factory()->create()->id,
        ]);
        $unauthorizedUser = User::factory()->create();

        $this->actingAs($unauthorizedUser, 'api')
            ->graphQL($this->bulkUpdateSelectedMutation, [
                'ids' => [$trackedUser->id],
            ])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name,
            'not_selected_reason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
        ]);
    }

    public function testUpdateTrackedUsersNotSelectedBulkIdsMutation(): void
    {
        $request = $this->createRequest();
        $users = collect(range(1, 3))->map(fn () => $this->createViewableUser());

        $toUpdateA = TalentRequestTrackedUser::factory()->selected()->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[0]->id,
        ]);
        $toUpdateB = TalentRequestTrackedUser::factory()->selected()->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[1]->id,
        ]);
        $untouched = TalentRequestTrackedUser::factory()->selected()->create([
            'talent_request_id' => $request->id,
            'user_id' => $users[2]->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->bulkUpdateNotSelectedMutation, [
                'ids' => [$toUpdateA->id, $toUpdateB->id],
                'notSelectedReason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonCount(2, 'data.updateTrackedUsersNotSelected')
            ->assertJsonFragment([
                'id' => $toUpdateA->id,
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'selectionDecision' => ['value' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name],
                'notSelectedReason' => ['value' => TalentRequestTrackedUserNotSelectedReason::OTHER->name],
            ])
            ->assertJsonFragment([
                'id' => $toUpdateB->id,
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'selectionDecision' => ['value' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name],
                'notSelectedReason' => ['value' => TalentRequestTrackedUserNotSelectedReason::OTHER->name],
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $toUpdateA->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name,
            'not_selected_reason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
        ]);
        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $toUpdateB->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name,
            'not_selected_reason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
        ]);
        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $untouched->id,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::SELECTED->name,
        ]);
    }

    public function testUnauthorizedUserCannotUpdateTrackedUsersNotSelectedBulkIdsMutation(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->selected()->create([
            'talent_request_id' => $request->id,
            'user_id' => User::factory()->create()->id,
        ]);
        $unauthorizedUser = User::factory()->create();

        $this->actingAs($unauthorizedUser, 'api')
            ->graphQL($this->bulkUpdateNotSelectedMutation, [
                'ids' => [$trackedUser->id],
                'notSelectedReason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
            ])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::SELECTED->name,
            'not_selected_reason' => null,
        ]);
    }

    // --- createTalentRequestTrackedUser (singular) ---

    protected string $createSingleMutation = <<<'GRAPHQL'
        mutation CreateTalentRequestTrackedUser($input: CreateTalentRequestTrackedUserInput!) {
            createTalentRequestTrackedUser(input: $input) {
                id
                referralDecision { value }
                notReferredReason { value }
                user { id }
            }
        }
        GRAPHQL;

    protected string $updateSingleMutation = <<<'GRAPHQL'
        mutation UpdateTalentRequestTrackedUser($id: UUID!, $input: UpdateTalentRequestTrackedUserInput!) {
            updateTalentRequestTrackedUser(id: $id, input: $input) {
                id
                referralDecision { value }
                notReferredReason { value }
                selectionDecision { value }
                notSelectedReason { value }
            }
        }
        GRAPHQL;

    public function testCreateSingleTrackedUserWithNoDecision(): void
    {
        $request = $this->createRequest();
        $user = $this->createViewableUser();

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->createSingleMutation, [
                'input' => [
                    'userId' => $user->id,
                    'talentRequestId' => $request->id,
                ],
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonFragment([
                'referralDecision' => null,
                'notReferredReason' => null,
                'user' => ['id' => $user->id],
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
            'referral_decision' => null,
            'not_referred_reason' => null,
        ]);
    }

    public function testCreateSingleTrackedUserWithReferredDecision(): void
    {
        $request = $this->createRequest();
        $user = $this->createViewableUser();

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->createSingleMutation, [
                'input' => [
                    'userId' => $user->id,
                    'talentRequestId' => $request->id,
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
                ],
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonFragment([
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'notReferredReason' => null,
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'not_referred_reason' => null,
        ]);
    }

    public function testCreateSingleTrackedUserWithNotReferredAndReason(): void
    {
        $request = $this->createRequest();
        $user = $this->createViewableUser();

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->createSingleMutation, [
                'input' => [
                    'userId' => $user->id,
                    'talentRequestId' => $request->id,
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
                    'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
                ],
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonFragment([
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name],
                'notReferredReason' => ['value' => TalentRequestTrackedUserNotReferredReason::OTHER->name],
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
            'not_referred_reason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
        ]);
    }

    public function testCreateSingleTrackedUserNotReferredWithoutReasonFailsValidation(): void
    {
        $request = $this->createRequest();
        $user = User::factory()->create();

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->createSingleMutation, [
                'input' => [
                    'userId' => $user->id,
                    'talentRequestId' => $request->id,
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
                ],
            ])
            ->assertGraphQLValidationError('input.notReferredReason', 'The input.not referred reason field is required when input.referral decision is NOT_REFERRED.');

        $this->assertDatabaseMissing('talent_request_tracked_users', [
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
        ]);
    }

    public function testUnauthorizedUserCannotCreateSingleTrackedUser(): void
    {
        $request = $this->createRequest();
        $user = User::factory()->create();
        $unauthorized = User::factory()->create();

        $this->actingAs($unauthorized, 'api')
            ->graphQL($this->createSingleMutation, [
                'input' => [
                    'userId' => $user->id,
                    'talentRequestId' => $request->id,
                ],
            ])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        $this->assertDatabaseMissing('talent_request_tracked_users', [
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
        ]);
    }

    // --- updateTalentRequestTrackedUser (singular) ---

    public function testUpdateSingleTrackedUserToReferred(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->notReferred(TalentRequestTrackedUserNotReferredReason::OTHER)->create([
            'talent_request_id' => $request->id,
            'user_id' => $this->createViewableUser()->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->updateSingleMutation, [
                'id' => $trackedUser->id,
                'input' => [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
                    'notReferredReason' => null,
                ],
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonFragment([
                'id' => $trackedUser->id,
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'notReferredReason' => null,
                'selectionDecision' => null,
                'notSelectedReason' => null,
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'not_referred_reason' => null,
        ]);
    }

    public function testUpdateSingleTrackedUserToNotReferredWithReason(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->referred()->create([
            'talent_request_id' => $request->id,
            'user_id' => $this->createViewableUser()->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->updateSingleMutation, [
                'id' => $trackedUser->id,
                'input' => [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
                    'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
                ],
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonFragment([
                'id' => $trackedUser->id,
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name],
                'notReferredReason' => ['value' => TalentRequestTrackedUserNotReferredReason::OTHER->name],
                'selectionDecision' => null,
                'notSelectedReason' => null,
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
            'not_referred_reason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
        ]);
    }

    public function testUpdateSingleTrackedUserToSelected(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->referred()->create([
            'talent_request_id' => $request->id,
            'user_id' => $this->createViewableUser()->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->updateSingleMutation, [
                'id' => $trackedUser->id,
                'input' => [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
                    'selectionDecision' => TalentRequestTrackedUserSelectionDecision::SELECTED->name,
                ],
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonFragment([
                'id' => $trackedUser->id,
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'selectionDecision' => ['value' => TalentRequestTrackedUserSelectionDecision::SELECTED->name],
                'notReferredReason' => null,
                'notSelectedReason' => null,
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::SELECTED->name,
            'not_referred_reason' => null,
            'not_selected_reason' => null,
        ]);
    }

    public function testUpdateSingleTrackedUserToNotSelectedWithReason(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->referred()->create([
            'talent_request_id' => $request->id,
            'user_id' => $this->createViewableUser()->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->updateSingleMutation, [
                'id' => $trackedUser->id,
                'input' => [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
                    'selectionDecision' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name,
                    'notSelectedReason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
                ],
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonFragment([
                'id' => $trackedUser->id,
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'selectionDecision' => ['value' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name],
                'notSelectedReason' => ['value' => TalentRequestTrackedUserNotSelectedReason::OTHER->name],
                'notReferredReason' => null,
            ]);

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name,
            'not_selected_reason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
            'not_referred_reason' => null,
        ]);
    }

    /**
     * @return array<string, array{0: array<string, string>, 1: string, 2: string}>
     */
    public static function illegalDecisionFieldsProvider(): array
    {
        $prohibitedNotReferredReason = ErrorCode::TRACKED_USER_NOT_REFERRED_REASON_PROHIBITED->name;
        $prohibitedSelectionDecision = ErrorCode::TRACKED_USER_SELECTION_DECISION_PROHIBITED->name;
        $prohibitedNotSelectedReason = ErrorCode::TRACKED_USER_NOT_SELECTED_REASON_PROHIBITED->name;

        return [
            'selected with both reasons' => [
                [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
                    'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
                    'selectionDecision' => TalentRequestTrackedUserSelectionDecision::SELECTED->name,
                    'notSelectedReason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
                ],
                'input.notReferredReason',
                $prohibitedNotReferredReason,
            ],
            'not selected with a not referred reason' => [
                [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
                    'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
                    'selectionDecision' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name,
                    'notSelectedReason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
                ],
                'input.notReferredReason',
                $prohibitedNotReferredReason,
            ],
            'referred with a not referred reason' => [
                [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
                    'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
                ],
                'input.notReferredReason',
                $prohibitedNotReferredReason,
            ],
            'not referred with a selection decision' => [
                [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
                    'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
                    'selectionDecision' => TalentRequestTrackedUserSelectionDecision::SELECTED->name,
                ],
                'input.selectionDecision',
                $prohibitedSelectionDecision,
            ],
            'not referred with a not selected decision' => [
                [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
                    'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
                    'selectionDecision' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name,
                    'notSelectedReason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
                ],
                'input.selectionDecision',
                $prohibitedSelectionDecision,
            ],
            'not referred with a not selected reason' => [
                [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
                    'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
                    'notSelectedReason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
                ],
                'input.notSelectedReason',
                $prohibitedNotSelectedReason,
            ],
            'referred with a not selected reason but no selection decision' => [
                [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
                    'notSelectedReason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
                ],
                'input.notSelectedReason',
                $prohibitedNotSelectedReason,
            ],
        ];
    }

    /**
     * @param  array<string, string>  $input
     */
    #[DataProvider('illegalDecisionFieldsProvider')]
    public function testUpdateSingleTrackedUserIllegalDecisionFieldsFailValidation(array $input, string $key, string $message): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()
            ->referred()
            ->for($request)
            ->for(User::factory())
            ->create();

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->updateSingleMutation, [
                'id' => $trackedUser->id,
                'input' => $input,
            ])
            ->assertGraphQLValidationError($key, $message);
    }

    public function testUpdateSingleTrackedUserNotReferredWithoutReasonFailsValidation(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->referred()->create([
            'talent_request_id' => $request->id,
            'user_id' => User::factory()->create()->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->updateSingleMutation, [
                'id' => $trackedUser->id,
                'input' => [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
                ],
            ])
            ->assertGraphQLValidationError('input.notReferredReason', 'The input.not referred reason field is required when input.referral decision is NOT_REFERRED.');

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
        ]);
    }

    public function testUpdateSingleTrackedUserNotSelectedWithoutReasonFailsValidation(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->referred()->create([
            'talent_request_id' => $request->id,
            'user_id' => User::factory()->create()->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->updateSingleMutation, [
                'id' => $trackedUser->id,
                'input' => [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
                    'selectionDecision' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name,
                ],
            ])
            ->assertGraphQLValidationError('input.notSelectedReason', 'The input.not selected reason field is required when input.selection decision is NOT_SELECTED.');

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            'selection_decision' => null,
        ]);
    }

    public function testUnauthorizedUserCannotUpdateSingleTrackedUser(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->referred()->create([
            'talent_request_id' => $request->id,
            'user_id' => User::factory()->create()->id,
        ]);
        $unauthorized = User::factory()->create();

        $this->actingAs($unauthorized, 'api')
            ->graphQL($this->updateSingleMutation, [
                'id' => $trackedUser->id,
                'input' => [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
                ],
            ])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
        ]);
    }

    public function testRecruiterCannotTrackUserTheyCannotView(): void
    {
        $request = $this->createRequest();
        $hiddenUser = User::factory()->create();

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->createSingleMutation, [
                'input' => [
                    'userId' => $hiddenUser->id,
                    'talentRequestId' => $request->id,
                ],
            ])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        $this->assertDatabaseMissing('talent_request_tracked_users', [
            'talent_request_id' => $request->id,
            'user_id' => $hiddenUser->id,
        ]);
    }

    public function testRecruiterCannotBulkTrackUsersIfAnyIsHidden(): void
    {
        $request = $this->createRequest();
        $viewableUser = $this->createViewableUser();
        $hiddenUser = User::factory()->create();

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->bulkCreateReferredMutation, [
                'userIds' => [$viewableUser->id, $hiddenUser->id],
                'talentRequestId' => $request->id,
            ])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        $this->assertDatabaseMissing('talent_request_tracked_users', ['talent_request_id' => $request->id]);
    }

    public function testRecruiterCannotUpdateTrackedUserTheyCannotView(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->referred()->create([
            'talent_request_id' => $request->id,
            'user_id' => User::factory()->create()->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->updateSingleMutation, [
                'id' => $trackedUser->id,
                'input' => [
                    'referralDecision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
                    'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
                ],
            ])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
        ]);
    }

    public function testRecruiterCannotBulkUpdateTrackedUserTheyCannotView(): void
    {
        $request = $this->createRequest();
        $trackedUser = TalentRequestTrackedUser::factory()->notSelected(TalentRequestTrackedUserNotSelectedReason::OTHER)->create([
            'talent_request_id' => $request->id,
            'user_id' => User::factory()->create()->id,
        ]);

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->bulkUpdateReferredMutation, ['ids' => [$trackedUser->id]])
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        $this->assertDatabaseHas('talent_request_tracked_users', [
            'id' => $trackedUser->id,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name,
        ]);
    }

    /**
     * @return array<string, array{0: string, 1: array<string, string>, 2: array<string, mixed>}>
     */
    public static function updateTrackedUserDecisionFieldsProvider(): array
    {
        $toReferred = [
            [
                'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
            ],
            [
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'notReferredReason' => null,
                'selectionDecision' => null,
                'notSelectedReason' => null,
            ],
        ];
        $toNotReferred = [
            [
                'referralDecision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
                'notReferredReason' => TalentRequestTrackedUserNotReferredReason::OTHER->name,
            ],
            [
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name],
                'notReferredReason' => ['value' => TalentRequestTrackedUserNotReferredReason::OTHER->name],
                'selectionDecision' => null,
                'notSelectedReason' => null,
            ],
        ];
        $toSelected = [
            [
                'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
                'selectionDecision' => TalentRequestTrackedUserSelectionDecision::SELECTED->name,
            ],
            [
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'notReferredReason' => null,
                'selectionDecision' => ['value' => TalentRequestTrackedUserSelectionDecision::SELECTED->name],
                'notSelectedReason' => null,
            ],
        ];
        $toNotSelected = [
            [
                'referralDecision' => TalentRequestTrackedUserReferralDecision::REFERRED->name,
                'selectionDecision' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name,
                'notSelectedReason' => TalentRequestTrackedUserNotSelectedReason::OTHER->name,
            ],
            [
                'referralDecision' => ['value' => TalentRequestTrackedUserReferralDecision::REFERRED->name],
                'notReferredReason' => null,
                'selectionDecision' => ['value' => TalentRequestTrackedUserSelectionDecision::NOT_SELECTED->name],
                'notSelectedReason' => ['value' => TalentRequestTrackedUserNotSelectedReason::OTHER->name],
            ],
        ];

        return [
            'no decision to referred' => ['default', ...$toReferred],
            'no decision to not referred' => ['default', ...$toNotReferred],
            'no decision to selected' => ['default', ...$toSelected],
            'no decision to not selected' => ['default', ...$toNotSelected],
            'referred to referred' => ['referred', ...$toReferred],
            'referred to not referred' => ['referred', ...$toNotReferred],
            'referred to selected' => ['referred', ...$toSelected],
            'referred to not selected' => ['referred', ...$toNotSelected],
            'not referred to referred' => ['notReferred', ...$toReferred],
            'not referred to not referred' => ['notReferred', ...$toNotReferred],
            'not referred to selected' => ['notReferred', ...$toSelected],
            'not referred to not selected' => ['notReferred', ...$toNotSelected],
            'selected to referred' => ['selected', ...$toReferred],
            'selected to not referred' => ['selected', ...$toNotReferred],
            'selected to selected' => ['selected', ...$toSelected],
            'selected to not selected' => ['selected', ...$toNotSelected],
            'not selected to referred' => ['notSelected', ...$toReferred],
            'not selected to not referred' => ['notSelected', ...$toNotReferred],
            'not selected to selected' => ['notSelected', ...$toSelected],
            'not selected to not selected' => ['notSelected', ...$toNotSelected],
        ];
    }

    /**
     * @param  array<string, string>  $input
     * @param  array<string, mixed>  $expected
     */
    #[DataProvider('updateTrackedUserDecisionFieldsProvider')]
    public function testUpdateTrackedUserReferralAndSelection(string $startState, array $input, array $expected): void
    {
        $factory = match ($startState) {
            'default' => TalentRequestTrackedUser::factory(),
            'referred' => TalentRequestTrackedUser::factory()->referred(),
            'notReferred' => TalentRequestTrackedUser::factory()->notReferred(TalentRequestTrackedUserNotReferredReason::OTHER),
            'selected' => TalentRequestTrackedUser::factory()->selected(),
            'notSelected' => TalentRequestTrackedUser::factory()->notSelected(TalentRequestTrackedUserNotSelectedReason::OTHER),
        };
        $trackedUser = $factory
            ->for($this->createRequest())
            ->for($this->createViewableUser())
            ->create();

        $this->actingAs($this->recruiter, 'api')
            ->graphQL($this->updateSingleMutation, [
                'id' => $trackedUser->id,
                'input' => $input,
            ])
            ->assertGraphQLErrorFree()
            ->assertJsonFragment([
                'id' => $trackedUser->id,
                ...$expected,
            ]);
    }

    public function testFilterByStatusNotReferredDoesNotIncludeRowsWithSelectionDecision(): void
    {
        $request = $this->createRequest();
        $inconsistent = User::factory()->create();

        // Intentionally inconsistent row to verify filter follows status accessor precedence.
        TalentRequestTrackedUser::factory()->create([
            'talent_request_id' => $request->id,
            'user_id' => $inconsistent->id,
            'referral_decision' => TalentRequestTrackedUserReferralDecision::NOT_REFERRED->name,
            'selection_decision' => TalentRequestTrackedUserSelectionDecision::SELECTED->name,
        ]);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->filterQuery, [
                'id' => $request->id,
                'where' => ['statuses' => [TalentRequestTrackedUserStatus::NOT_REFERRED->name]],
            ])
            ->assertJsonCount(0, 'data.talentRequest.trackedUsers')
            ->assertJsonMissing(['user' => ['id' => $inconsistent->id]]);
    }

    public function testSourcesQualifiedInPoolWhenUserHasMatchingCandidacy(): void
    {
        $classification = Classification::factory()->create();
        $filter = ApplicantFilter::factory()->for($this->community)->create([
            'talent_sources' => null,
        ]);
        $filter->qualifiedInClassifications()->sync([$classification->id]);

        $request = TalentRequest::factory()->create([
            'community_id' => $this->community->id,
            'applicant_filter_id' => $filter->id,
        ]);

        $pool = Pool::factory()->create([
            'community_id' => $this->community->id,
            'classification_id' => $classification->id,
        ]);

        $user = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $user->id,
            'pool_id' => $pool->id,
        ]);

        TalentRequestTrackedUser::factory()->create([
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
        ]);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->sourcesQuery, ['talentRequestId' => $request->id])
            ->assertJsonCount(1, 'data.talentRequestTrackedUsers.data.0.sources')
            ->assertJsonPath('data.talentRequestTrackedUsers.data.0.sources.0.value', TalentRequestSource::QUALIFIED_IN_POOL->name)
            ->assertJsonCount(1, 'data.talentRequestTrackedUsers.data.0.matchingQualifiedInPoolSources');
    }

    public function testSourcesEmptyWhenUserHasNoMatchingCandidacy(): void
    {
        $request = $this->createRequest();
        $user = User::factory()->create();

        TalentRequestTrackedUser::factory()->create([
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
        ]);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->sourcesQuery, ['talentRequestId' => $request->id])
            ->assertJsonCount(0, 'data.talentRequestTrackedUsers.data.0.sources')
            ->assertJsonCount(0, 'data.talentRequestTrackedUsers.data.0.matchingQualifiedInPoolSources');
    }

    public function testSourcesCorrectWhenMatchingSourcesFieldNotRequested(): void
    {
        $classification = Classification::factory()->create();
        $filter = ApplicantFilter::factory()->for($this->community)->create([
            'talent_sources' => null,
        ]);
        $filter->qualifiedInClassifications()->sync([$classification->id]);

        $request = TalentRequest::factory()->create([
            'community_id' => $this->community->id,
            'applicant_filter_id' => $filter->id,
        ]);

        $pool = Pool::factory()->create([
            'community_id' => $this->community->id,
            'classification_id' => $classification->id,
        ]);

        $user = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $user->id,
            'pool_id' => $pool->id,
        ]);

        TalentRequestTrackedUser::factory()->create([
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
        ]);

        // sources must resolve from the matched relation even when the matching*Sources fields are not selected
        $sourcesOnlyQuery = <<<'GRAPHQL'
            query SourcesOnly($talentRequestId: UUID!) {
                talentRequestTrackedUsers(talentRequestId: $talentRequestId) {
                    data {
                        user { id }
                        sources { value }
                    }
                }
            }
        GRAPHQL;

        $this->actingAs($this->admin, 'api')
            ->graphQL($sourcesOnlyQuery, ['talentRequestId' => $request->id])
            ->assertJsonCount(1, 'data.talentRequestTrackedUsers.data.0.sources')
            ->assertJsonPath('data.talentRequestTrackedUsers.data.0.sources.0.value', TalentRequestSource::QUALIFIED_IN_POOL->name);
    }

    public function testMatchingQualifiedInPoolSourcesOnlyIncludesFilterMatchingPools(): void
    {
        $matchingClass = Classification::factory()->create();
        $otherClass = Classification::factory()->create();

        $filter = ApplicantFilter::factory()->for($this->community)->create([
            'talent_sources' => null,
        ]);
        $filter->qualifiedInClassifications()->sync([$matchingClass->id]);

        $request = TalentRequest::factory()->create([
            'community_id' => $this->community->id,
            'applicant_filter_id' => $filter->id,
        ]);

        $matchingPool = Pool::factory()->create([
            'community_id' => $this->community->id,
            'classification_id' => $matchingClass->id,
        ]);
        $otherPool = Pool::factory()->create([
            'community_id' => $this->community->id,
            'classification_id' => $otherClass->id,
        ]);

        $user = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $user->id,
            'pool_id' => $matchingPool->id,
        ]);
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $user->id,
            'pool_id' => $otherPool->id,
        ]);

        TalentRequestTrackedUser::factory()->create([
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
        ]);

        $this->actingAs($this->admin, 'api')
            ->graphQL($this->sourcesQuery, ['talentRequestId' => $request->id])
            ->assertJsonCount(1, 'data.talentRequestTrackedUsers.data.0.sources')
            ->assertJsonPath('data.talentRequestTrackedUsers.data.0.sources.0.value', TalentRequestSource::QUALIFIED_IN_POOL->name)
            ->assertJsonCount(1, 'data.talentRequestTrackedUsers.data.0.matchingQualifiedInPoolSources')
            ->assertJsonPath('data.talentRequestTrackedUsers.data.0.matchingQualifiedInPoolSources.0.pool.id', $matchingPool->id);
    }

    public function testUserQualifiedInTwoMatchingPoolsGetsBothInMatchingQualifiedInPoolSources(): void
    {
        $request = $this->createRequest();

        $poolA = Pool::factory()->create([
            'community_id' => $this->community->id,
        ]);
        $poolB = Pool::factory()->create([
            'community_id' => $this->community->id,
        ]);

        $user = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $user->id,
            'pool_id' => $poolA->id,
        ]);
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $user->id,
            'pool_id' => $poolB->id,
        ]);

        TalentRequestTrackedUser::factory()->create([
            'talent_request_id' => $request->id,
            'user_id' => $user->id,
        ]);

        $response = $this->actingAs($this->admin, 'api')
            ->graphQL($this->sourcesQuery, ['talentRequestId' => $request->id])
            ->assertJsonCount(2, 'data.talentRequestTrackedUsers.data.0.matchingQualifiedInPoolSources');

        $poolIds = collect($response->json('data.talentRequestTrackedUsers.data.0.matchingQualifiedInPoolSources'))
            ->pluck('pool.id')
            ->all();

        $this->assertEqualsCanonicalizing([$poolA->id, $poolB->id], $poolIds);
    }

    public function testSourcesCorrectOnNestedPath(): void
    {
        $classification = Classification::factory()->create();
        $filter = ApplicantFilter::factory()->for($this->community)->create([
            'talent_sources' => null,
        ]);
        $filter->qualifiedInClassifications()->sync([$classification->id]);

        $request = TalentRequest::factory()->create([
            'community_id' => $this->community->id,
            'applicant_filter_id' => $filter->id,
        ]);

        $pool = Pool::factory()->create([
            'community_id' => $this->community->id,
            'classification_id' => $classification->id,
        ]);

        $withCandidacy = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->create([
            'user_id' => $withCandidacy->id,
            'pool_id' => $pool->id,
        ]);

        $withoutCandidacy = User::factory()->create();

        foreach ([$withCandidacy, $withoutCandidacy] as $user) {
            TalentRequestTrackedUser::factory()->create([
                'talent_request_id' => $request->id,
                'user_id' => $user->id,
            ]);
        }

        $response = $this->actingAs($this->admin, 'api')
            ->graphQL(/** @lang GraphQL */ '
                query NestedSources($id: UUID!) {
                    talentRequest(id: $id) {
                        trackedUsers {
                            user { id }
                            sources { value }
                        }
                    }
                }
            ', ['id' => $request->id]);

        $byUser = collect($response->json('data.talentRequest.trackedUsers'))
            ->keyBy(fn ($row) => $row['user']['id']);

        $this->assertEquals([TalentRequestSource::QUALIFIED_IN_POOL->name], array_column($byUser[$withCandidacy->id]['sources'], 'value'));
        $this->assertEquals([], array_column($byUser[$withoutCandidacy->id]['sources'], 'value'));
    }

    // Regression guard for issue #17468: the tracking list resolved each row's matching pool
    // sources with its own query, so a page of many rows fired a query per row and timed out.
    // The lookups are now batched, so a page of many rows makes only one pool_candidates query.
    public function testTrackedUsersListBatchesMatchingPoolSources(): void
    {
        $request = $this->seedReferredMatchingUsers(25);

        $listQuery = <<<'GRAPHQL'
            query ($talentRequestId: UUID!) {
                talentRequestTrackedUsers(talentRequestId: $talentRequestId, first: 50) {
                    data {
                        matchingQualifiedInPoolSources { id }
                    }
                }
            }
            GRAPHQL;

        DB::enableQueryLog();
        $this->actingAs($this->admin, 'api')
            ->graphQL($listQuery, ['talentRequestId' => $request->id])
            ->assertJsonCount(25, 'data.talentRequestTrackedUsers.data');
        $log = DB::getQueryLog();
        DB::disableQueryLog();

        // The batched lookup queries pool_candidates for a set of user ids at once. A per-row
        // regression would instead query one user id at a time ("user_id" = ?).
        $batchedLookups = collect($log)
            ->filter(fn (array $entry) => str_contains($entry['query'], 'from "pool_candidates"')
                && str_contains($entry['query'], '"user_id" in ('))
            ->count();

        $this->assertSame(
            1,
            $batchedLookups,
            'Matching pool sources must load in one batched query, not one per row.',
        );
    }

    private function seedReferredMatchingUsers(int $count): TalentRequest
    {
        $classification = Classification::factory()->create();
        $filter = ApplicantFilter::factory()->for($this->community)->create([
            'talent_sources' => [TalentRequestSource::QUALIFIED_IN_POOL->name],
        ]);
        $filter->qualifiedInClassifications()->sync([$classification->id]);

        $request = TalentRequest::factory()
            ->for($this->community)
            ->for($filter)
            ->create();

        $pool = Pool::factory()
            ->for($this->community)
            ->for($classification)
            ->create();

        for ($i = 0; $i < $count; $i++) {
            $user = User::factory()->create();
            PoolCandidate::factory()->availableInSearch()
                ->for($user)
                ->for($pool)
                ->create();
            TalentRequestTrackedUser::factory()->referred()
                ->for($request)
                ->for($user)
                ->create();
        }

        return $request;
    }

    public function testMatchingSourcesCorrectAcrossMultipleRequests(): void
    {
        $matchA = $this->createRequestWithMatchingUser();
        $matchB = $this->createRequestWithMatchingUser();

        $response = $this->actingAs($this->admin, 'api')
            ->graphQL(/** @lang GraphQL */ '
                query {
                    talentRequests {
                        data {
                            trackedUsers {
                                user { id }
                                matchingQualifiedInPoolSources { pool { id } }
                            }
                        }
                    }
                }
            ');

        $byUser = collect($response->json('data.talentRequests.data'))
            ->flatMap(fn (array $request) => $request['trackedUsers'])
            ->keyBy(fn (array $row) => $row['user']['id']);

        $this->assertEquals(
            [$matchA['pool']->id],
            collect($byUser[$matchA['user']->id]['matchingQualifiedInPoolSources'])->pluck('pool.id')->all(),
        );
        $this->assertEquals(
            [$matchB['pool']->id],
            collect($byUser[$matchB['user']->id]['matchingQualifiedInPoolSources'])->pluck('pool.id')->all(),
        );
    }

    /** @return array{pool: Pool, user: User} */
    private function createRequestWithMatchingUser(): array
    {
        $classification = Classification::factory()->create();
        $filter = ApplicantFilter::factory()->for($this->community)->create();
        $filter->qualifiedInClassifications()->sync([$classification->id]);
        $request = TalentRequest::factory()->for($this->community)->for($filter)->create();

        $pool = Pool::factory()
            ->for($this->community)->for($classification)->create();

        $user = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->for($user)->for($pool)->create();
        TalentRequestTrackedUser::factory()->referred()->for($request)->for($user)->create();

        return ['pool' => $pool, 'user' => $user];
    }

    public function testTrackedUsersListBatchesMatchingAtLevelSources(): void
    {
        $filter = ApplicantFilter::factory()->for($this->community)->create();
        $request = TalentRequest::factory()->for($this->community)->for($filter)->create();

        for ($i = 0; $i < 25; $i++) {
            $user = User::factory()->create();
            CommunityInterest::factory()->for($user)->for($this->community)->consented()->create();
            TalentRequestTrackedUser::factory()->referred()->for($request)->for($user)->create();
        }

        $listQuery = <<<'GRAPHQL'
            query ($talentRequestId: UUID!) {
                talentRequestTrackedUsers(talentRequestId: $talentRequestId, first: 50) {
                    data {
                        matchingAtLevelSources { id }
                    }
                }
            }
            GRAPHQL;

        DB::enableQueryLog();
        $this->actingAs($this->admin, 'api')
            ->graphQL($listQuery, ['talentRequestId' => $request->id])
            ->assertJsonCount(25, 'data.talentRequestTrackedUsers.data');
        $log = DB::getQueryLog();
        DB::disableQueryLog();

        $batchedLookups = collect($log)
            ->filter(fn (array $entry) => str_contains($entry['query'], 'from "community_interests"')
                && str_contains($entry['query'], '"user_id" in ('))
            ->count();

        $this->assertSame(
            1,
            $batchedLookups,
            'Matching at-level sources must load in one batched query, not one per row.',
        );
    }

    private function seedReferredNominationGroupUsers(TalentRequest $request, string $nominationType, int $count): void
    {
        for ($i = 0; $i < $count; $i++) {
            $user = User::factory()->create([
                'work_email' => str_replace('_', '.', $nominationType).".batch.{$i}@gc.ca",
                'work_email_verified_at' => now(),
                'computed_is_gov_employee' => true,
            ]);
            CommunityInterest::factory()->for($user)->for($this->community)->consented()->create();
            $event = TalentNominationEvent::factory()->create(['community_id' => $this->community->id]);
            $group = TalentNominationGroup::create([
                'nominee_id' => $user->id,
                'talent_nomination_event_id' => $event->id,
                "{$nominationType}_decision" => TalentNominationGroupDecision::APPROVED->name,
            ]);
            $group->{"{$nominationType}_referral_expiry_date"} = now()->addMonths(6);
            $group->save();
            TalentRequestTrackedUser::factory()->referred()->for($request)->for($user)->create();
        }
    }

    public function testTrackedUsersListBatchesMatchingAdvancementSources(): void
    {
        $filter = ApplicantFilter::factory()->for($this->community)->create();
        $request = TalentRequest::factory()->for($this->community)->for($filter)->create();

        $this->seedReferredNominationGroupUsers($request, 'advancement', 25);

        $listQuery = <<<'GRAPHQL'
            query ($talentRequestId: UUID!) {
                talentRequestTrackedUsers(talentRequestId: $talentRequestId, first: 50) {
                    data {
                        matchingAdvancementSources { id }
                    }
                }
            }
            GRAPHQL;

        DB::enableQueryLog();
        $this->actingAs($this->admin, 'api')
            ->graphQL($listQuery, ['talentRequestId' => $request->id])
            ->assertJsonCount(25, 'data.talentRequestTrackedUsers.data');
        $log = DB::getQueryLog();
        DB::disableQueryLog();

        $batchedLookups = collect($log)
            ->filter(fn (array $entry) => str_contains($entry['query'], 'from "talent_nomination_groups"')
                && str_contains($entry['query'], '"nominee_id" in ('))
            ->count();

        $this->assertSame(
            1,
            $batchedLookups,
            'Matching advancement sources must load in one batched query, not one per row.',
        );
    }

    public function testTrackedUsersListBatchesMatchingLateralMovementSources(): void
    {
        $filter = ApplicantFilter::factory()->for($this->community)->create();
        $request = TalentRequest::factory()->for($this->community)->for($filter)->create();

        $this->seedReferredNominationGroupUsers($request, 'lateral_movement', 25);

        $listQuery = <<<'GRAPHQL'
            query ($talentRequestId: UUID!) {
                talentRequestTrackedUsers(talentRequestId: $talentRequestId, first: 50) {
                    data {
                        matchingLateralMovementSources { id }
                    }
                }
            }
            GRAPHQL;

        DB::enableQueryLog();
        $this->actingAs($this->admin, 'api')
            ->graphQL($listQuery, ['talentRequestId' => $request->id])
            ->assertJsonCount(25, 'data.talentRequestTrackedUsers.data');
        $log = DB::getQueryLog();
        DB::disableQueryLog();

        $batchedLookups = collect($log)
            ->filter(fn (array $entry) => str_contains($entry['query'], 'from "talent_nomination_groups"')
                && str_contains($entry['query'], '"nominee_id" in ('))
            ->count();

        $this->assertSame(
            1,
            $batchedLookups,
            'Matching lateral movement sources must load in one batched query, not one per row.',
        );
    }

    public function testNestedTrackedUsersListBatchesSources(): void
    {
        $request = $this->seedReferredMatchingUsers(25);

        $listQuery = <<<'GRAPHQL'
            query {
                talentRequests {
                    data {
                        id
                        trackedUsers {
                            sources { value }
                        }
                    }
                }
            }
            GRAPHQL;

        DB::enableQueryLog();
        $response = $this->actingAs($this->admin, 'api')->graphQL($listQuery);
        $log = DB::getQueryLog();
        DB::disableQueryLog();

        $trackedUsers = collect($response->json('data.talentRequests.data'))
            ->firstWhere('id', $request->id)['trackedUsers'];
        $this->assertCount(25, $trackedUsers);

        $batchedLookups = collect($log)
            ->filter(fn (array $entry) => str_contains($entry['query'], 'from "pool_candidates"')
                && str_contains($entry['query'], '"user_id" in ('))
            ->count();

        $this->assertSame(
            1,
            $batchedLookups,
            'Sources must batch on the nested trackedUsers path too, not one query per row.',
        );
    }

    public function testSourcesRespectsTalentSourcesSelection(): void
    {
        $classification = Classification::factory()->create();
        $filter = ApplicantFilter::factory()->for($this->community)->create([
            'talent_sources' => [TalentRequestSource::QUALIFIED_IN_POOL->name],
        ]);
        $filter->qualifiedInClassifications()->sync([$classification->id]);
        $request = TalentRequest::factory()->for($this->community)->for($filter)->create();

        $pool = Pool::factory()
            ->for($this->community)->for($classification)->create();

        $user = User::factory()->create();
        PoolCandidate::factory()->availableInSearch()->for($user)->for($pool)->create();
        CommunityInterest::factory()->for($user)->for($this->community)->consented()->create();
        TalentRequestTrackedUser::factory()->referred()->for($request)->for($user)->create();

        $paginatedResponse = $this->actingAs($this->admin, 'api')
            ->graphQL($this->sourcesQuery, ['talentRequestId' => $request->id]);

        $this->assertEquals(
            [TalentRequestSource::QUALIFIED_IN_POOL->name],
            array_column($paginatedResponse->json('data.talentRequestTrackedUsers.data.0.sources'), 'value'),
        );

        $nestedResponse = $this->actingAs($this->admin, 'api')
            ->graphQL(/** @lang GraphQL */ '
                query NestedSources($id: UUID!) {
                    talentRequest(id: $id) {
                        trackedUsers {
                            sources { value }
                        }
                    }
                }
            ', ['id' => $request->id]);

        $this->assertEquals(
            [TalentRequestSource::QUALIFIED_IN_POOL->name],
            array_column($nestedResponse->json('data.talentRequest.trackedUsers.0.sources'), 'value'),
        );
    }
}
