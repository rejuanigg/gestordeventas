<?php

namespace App\Services;

use App\Models\PushSubscription;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;

class PushService
{
    public function isConfigured(): bool
    {
        return filled(config('orders.vapid.public_key')) && filled(config('orders.vapid.private_key'));
    }

    public function publicKey(): ?string
    {
        return $this->isConfigured() ? config('orders.vapid.public_key') : null;
    }

    /**
     * Envía una notificación a todos los dispositivos suscritos y devuelve cuántos la recibieron.
     * Las suscripciones vencidas (el usuario las revocó) se eliminan solas.
     *
     * @param  array{title: string, body: string, tag?: string, url?: string}  $payload
     */
    public function broadcast(array $payload): int
    {
        if (! $this->isConfigured()) {
            return 0;
        }

        $subscriptions = PushSubscription::all();
        if ($subscriptions->isEmpty()) {
            return 0;
        }

        $webPush = new WebPush(['VAPID' => [
            'subject' => config('orders.vapid.subject'),
            'publicKey' => config('orders.vapid.public_key'),
            'privateKey' => config('orders.vapid.private_key'),
        ]]);

        foreach ($subscriptions as $subscription) {
            $webPush->queueNotification(
                Subscription::create([
                    'endpoint' => $subscription->endpoint,
                    'publicKey' => $subscription->public_key,
                    'authToken' => $subscription->auth_token,
                    'contentEncoding' => 'aes128gcm',
                ]),
                json_encode($payload, JSON_UNESCAPED_UNICODE),
            );
        }

        $delivered = 0;
        foreach ($webPush->flush() as $report) {
            if ($report->isSuccess()) {
                $delivered++;
            } elseif ($report->isSubscriptionExpired()) {
                PushSubscription::where('endpoint', $report->getEndpoint())->delete();
            }
        }

        return $delivered;
    }
}
