<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PortalSessionController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        return response()->json([
            'student' => $request->user('student')?->only(['id', 'id_number', 'firstname', 'middlename', 'lastname', 'suffix']),
            'system' => $request->user('web')?->only(['id', 'id_number', 'firstname', 'middlename', 'lastname', 'suffix']),
        ]);
    }
}
