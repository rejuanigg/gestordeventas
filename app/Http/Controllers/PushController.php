<?php

namespace App\Http\Controllers;

use App\Http\Requests\Push\SubscribePushRequest;
use App\Http\Requests\Push\UnsubscribePushRequest;
use App\Models\PushSubscription;
use App\Services\PushService;
use Illuminate\Http\JsonResponse;

class PushController extends Controller
{
    /** Clave pública para suscribir el dispositivo; `enabled` es false si el servidor no tiene claves VAPID. */
    public function key(PushService $push): JsonResponse
    {
        return response()->json(['data' => [
            'enabled' => $push->isConfigured(),
            'public_key' => $push->publicKey(),
        ]]);
    }

    public function subscribe(SubscribePushRequest $request): JsonResponse
    {
        $subscription = PushSubscription::updateOrCreate(
            ['endpoint' => $request->validated('endpoint')],
            [
                'user_id' => $request->user()->id,
                'public_key' => $request->validated('keys.p256dh'),
                'auth_token' => $request->validated('keys.auth'),
            ],
        );

        return response()->json(['message' => 'Avisos activados en este dispositivo.'], $subscription->wasRecentlyCreated ? 201 : 200);
    }

    public function unsubscribe(UnsubscribePushRequest $request): JsonResponse
    {
        PushSubscription::where('endpoint', $request->validated('endpoint'))->delete();

        return response()->json(['message' => 'Avisos desactivados en este dispositivo.']);
    }
}
