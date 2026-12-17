<?php

namespace App\Policies;

use App\Models\TalentRequest;
use App\Models\TalentRequestTrackedUser;
use App\Models\User;
use App\Traits\ChecksTeamPermissions;
use Illuminate\Auth\Access\HandlesAuthorization;
use Illuminate\Auth\Access\Response;

class TalentRequestPolicy
{
    use ChecksTeamPermissions;
    use HandlesAuthorization;

    /**
     * Determine whether the user can view any models.
     *
     * @return Response|bool
     */
    public function viewAny(User $user)
    {
        return $user->isAbleTo('view-any-talentRequest');
    }

    /**
     * Determine whether the user can view the model.
     *
     * @return Response|bool
     */
    public function view(User $user, TalentRequest $talentRequest)
    {
        if ($user->isAbleTo('view-any-talentRequest')) {
            return true;
        }

        if ($user->isAbleTo('view-own-talentRequest') && $talentRequest->user_id == $user->id) {
            return true;
        }

        if (isset($talentRequest->community->team)) {
            return $user->isAbleTo('view-team-talentRequest', $talentRequest->community->team);
        }

        return false;
    }

    /**
     * Unlike view(), submitters cannot view this data on their own requests.
     *
     * This must grant exactly the requests that TalentRequestBuilder::whereAuthorizedToSearch allows,
     * since search filters match on admin notes.
     *
     * @return Response|bool
     */
    public function viewAdminData(User $user, TalentRequest $talentRequest)
    {
        if ($user->isAbleTo('view-any-talentRequest')) {
            return true;
        }

        return $this->checkTeamPermission($user, [$talentRequest->community?->team], 'view-team-talentRequest');
    }

    /**
     * Determine whether the user can create models.
     *
     * @return Response|bool
     */
    public function create(?User $user)
    {
        return $user?->isAbleTo('create-any-talentRequest') ?? false;
    }

    /**
     * Determine whether the user can update the model.
     *
     * @return Response|bool
     */
    public function update(User $user, TalentRequest $talentRequest)
    {
        if ($user->isAbleTo('update-any-talentRequest')) {
            return true;
        }

        if (isset($talentRequest->community->team)) {
            return $user->isAbleTo('update-team-talentRequest', $talentRequest->community->team);
        }

        return false;
    }

    /**
     * Determine whether the user can update tracked users for one or more talent requests.
     * They must be able to update the requests and view every tracked user.
     *
     * @param  array{ids?: array<int, string>}  $args
     * @return Response|bool
     */
    public function updateTrackedUsers(User $user, array $args)
    {
        $ids = $args['ids'] ?? (isset($args['id']) ? [$args['id']] : null);

        if (! is_array($ids) || empty($ids)) {
            return false;
        }

        $uniqueIds = array_values(array_unique($ids));

        if (empty($uniqueIds)) {
            return false;
        }

        $trackedUsers = TalentRequestTrackedUser::query()
            ->whereIn('id', $uniqueIds)
            ->with('talentRequest.community.team')
            ->get();

        // Deny when any requested tracked user id cannot be resolved.
        if ($trackedUsers->count() !== count($uniqueIds)) {
            return false;
        }

        if (! $user->isAbleTo('update-any-talentRequest')) {
            $teams = $trackedUsers
                ->pluck('talentRequest.community.team')
                ->filter()
                ->unique('id');

            if (! ($teams->isNotEmpty() && $teams->every(fn ($team) => $this->checkTeamPermission($user, [$team], 'update-team-talentRequest')))) {
                return false;
            }
        }

        // the response returns each tracked user's full profile, so the caller must be able to view them all
        $userIds = $trackedUsers->pluck('user_id')->unique();

        return User::whereIn('id', $userIds)->whereAuthorizedToView(['userId' => $user->id])->count() === $userIds->count();
    }

    /**
     * Determine whether the user can add tracked users to a talent request.
     * They must be able to update the request and view every user being added.
     *
     * @param  array{talent_request_id?: string, talentRequestId?: string, user_id?: string, userIds?: array<int, string>}  $args
     * @return Response|bool
     */
    public function createTrackedUsers(User $user, array $args)
    {
        $talentRequest = TalentRequest::with('community.team')->find($args['talent_request_id'] ?? $args['talentRequestId'] ?? null);
        if (! $talentRequest || ! $this->update($user, $talentRequest)) {
            return false;
        }

        $userIds = array_values(array_unique(isset($args['user_id']) ? [$args['user_id']] : ($args['userIds'] ?? [])));
        if (empty($userIds)) {
            return false;
        }

        // only users the caller can already view, the same rule that limits the matches list the UI picks from
        return User::whereIn('id', $userIds)->whereAuthorizedToView(['userId' => $user->id])->count() === count($userIds);
    }

    /**
     * Determine whether the user can delete the model.
     *
     * @return Response|bool
     */
    public function delete(User $user, TalentRequest $talentRequest)
    {
        if ($user->isAbleTo('delete-any-talentRequest')) {
            return true;
        }

        if (isset($talentRequest->community->team)) {
            return $user->isAbleTo('delete-team-talentRequest', $talentRequest->community->team);
        }

        return false;
    }

    /**
     * Determine whether the user can restore the model.
     *
     * @return Response|bool
     */
    public function restore(User $user, TalentRequest $talentRequest)
    {
        return $user->isAbleTo('delete-any-talentRequest');
    }

    /**
     * Determine whether the user can permanently delete the model.
     *
     * @return Response|bool
     */
    public function forceDelete(User $user, TalentRequest $talentRequest)
    {
        return false;
    }
}
