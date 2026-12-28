<?php

namespace App\Console\Commands;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Services\PushService;
use Illuminate\Console\Command;

class SendOrderReminders extends Command
{
    protected $signature = 'orders:send-reminders';

    protected $description = 'Avisa por notificación push de los pedidos pendientes cuya hora de entrega se acerca';

    public function handle(PushService $push): int
    {
        if (! $push->isConfigured()) {
            $this->warn('Faltan las claves VAPID (php artisan push:generate-keys): no se envían avisos.');

            return self::SUCCESS;
        }

        $grace = (int) config('orders.reminder_grace_minutes');
        $sent = 0;

        Order::with('product')
            ->where('status', OrderStatus::Pendiente)
            ->whereNotNull('delivery_time')
            ->whereNull('reminded_at')
            ->whereBetween('delivery_date', [now()->subDays(2)->toDateString(), now()->addDays(2)->toDateString()])
            ->get()
            ->each(function (Order $order) use ($push, $grace, &$sent): void {
                $at = $order->deliversAt();
                if (! $order->reminderWindowOpen() || now()->greaterThan($at->addMinutes($grace))) {
                    return;
                }

                $push->broadcast($this->payloadFor($order));
                $order->forceFill(['reminded_at' => now()])->save();
                $sent++;
            });

        $this->info("Avisos enviados: {$sent}");

        return self::SUCCESS;
    }

    /**
     * @return array{title: string, body: string, tag: string, url: string}
     */
    private function payloadFor(Order $order): array
    {
        $minutes = (int) round(now()->diffInMinutes($order->deliversAt(), false));
        $when = $minutes > 0 ? "En {$minutes} min" : 'Ahora';

        $details = collect([
            $order->product?->name.' x'.$order->quantity,
            $order->delivery_time,
            $order->note,
        ])->filter()->implode(' · ');

        return [
            'title' => "{$when}: {$order->customer_name}",
            'body' => $details,
            'tag' => "pedido-{$order->id}",
            'url' => '/',
        ];
    }
}
