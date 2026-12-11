<?php

namespace App\Http\Controllers;

use App\Exceptions\ApiTokenNotFoundException;
use App\Exceptions\ExternalServiceException;
use App\Support\PscQuestionnaire;
use Illuminate\Support\Facades\App;

class PscQuestionnaireController extends Controller
{
    public function generateUrl()
    {
        try {
            $locale = App::getLocale();
            $state = PscQuestionnaire::generateUrl($locale);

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
        } catch (ApiTokenNotFoundException $error) {
            return response()->json([
                'message' => $error->getMessage(),
            ], 500);
        }
    }
}
