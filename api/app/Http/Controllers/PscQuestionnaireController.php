<?php

namespace App\Http\Controllers;

use App\Exceptions\ExternalServiceException;
use App\Support\PscQuestionnaire;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Log;
use Throwable;

class PscQuestionnaireController extends Controller
{
    public function generateUrl()
    {
        try {
            $locale = App::getLocale();
            $state = PscQuestionnaire::generateStateToken($locale);

            return response([
                'url' => PscQuestionnaire::getApiEndpoint().'/?'.http_build_query([
                    'state' => $state,
                    'mode' => 'apply',
                    'lang' => $locale,
                ])], 200);
        } catch (ExternalServiceException $error) {
            return response()->json([
                'serviceResponse' => 'error',
                'errorDetail' => $error->getMessage(),
            ], 400);
        } catch (Throwable $error) {
            Log::error('PSC Questionnaire error: '.$error->getMessage());

            return response()->json([
                'message' => 'Unknown error',
            ], 500);
        }
    }
}
