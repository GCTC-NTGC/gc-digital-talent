<?php

use App\Http\Controllers\CspReportController;
use App\Http\Controllers\PscQuestionnaireController;
use App\Http\Controllers\SupportController;
use App\Http\Controllers\UserGeneratedFilesController;
use App\Http\Middleware\AcceptLanguageMiddleware;
use App\Support\FilePath;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| is assigned the "api" middleware group. Enjoy building your API!
|
*/
Route::prefix('support')->controller(SupportController::class)->group(function () {
    Route::post('/tickets', 'createTicket');
});

Route::prefix('psc-questionnaire')->controller(PscQuestionnaireController::class)->group(function () {
    Route::get('/url', 'generateUrl')->middleware(
        [
            AcceptLanguageMiddleware::class,
            'auth:api'
        ]
    );
});

Route::prefix('user-generated-files')
    ->controller(UserGeneratedFilesController::class)->group(function () {
        // Unauthenticated files
        Route::get('/'.FilePath::PUBLIC_PATH.'/{fileName}', 'getPublicFile');
        // Authentication required files
        Route::get('/{fileName}', 'getGuardedFile')->middleware('auth:api');
    });

Route::post('csp-report', [CspReportController::class, 'report'])
    ->middleware('throttle:15,1');
