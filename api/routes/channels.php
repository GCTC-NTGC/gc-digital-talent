<?php

use Illuminate\Support\Facades\Broadcast;

/*
|--------------------------------------------------------------------------
| Broadcast Channels
|--------------------------------------------------------------------------
|
| Here you may register all of the event broadcasting channels that your
| application supports. The given channel authorization callbacks are
| used to check if an authenticated user can listen to the channel.
|
*/

// The app authenticates with bearer tokens (api guard), not the default web guard
Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    // ids are UUIDs, so compare as strings
    return (string) $user->id === (string) $id;
}, ['guards' => ['api']]);
