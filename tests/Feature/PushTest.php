<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\PushSubscription;
use App\Services\PushService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\Concerns\CreatesFixtures;
use Tests\TestCase;

class PushTest extends TestCase
{
    use CreatesFixtures, RefreshDatabase;

    // 15:30 en Buenos Aires (UTC-3) del 30/12 son las 18:30 UTC; el aviso sale 30 min antes (15:00 / 18:00 UTC).
    private const DELIVERY_DATE = '2026-12-30';

    private const DELIVERY_TIME = '15:30';

    protected function setUp(): void
    {
        parent::setUp();
        config(['orders.vapid.public_key' => 'clave-publica', 'orders.vapid.private_key' => 'clave-privada']);
        $this->login();
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function orderWithTime(string $time = self::DELIVERY_TIME, string $now = '2026-12-30 12:00:00'): Order
    {
        Carbon::setTestNow($now);

        $id = $this->postJson('/api/orders', [
            'customer_name' => 'Ana Pérez',
            'product_id' => $this->makeProduct()->id,
            'quantity' => 2,
            'note' => 'Mitre 123, timbre 2B',
            'delivery_date' => self::DELIVERY_DATE,
            'delivery_time' => $time,
        ])->assertCreated()->json('data.id');

        return Order::findOrFail($id);
    }

    private function expectBroadcasts(int $times): void
    {
        $this->mock(PushService::class, function ($mock) use ($times) {
            $mock->shouldReceive('isConfigured')->andReturn(true);
            $mock->shouldReceive('broadcast')->times($times)->andReturn(1);
        });
    }

    public function test_el_horario_es_opcional_y_se_valida(): void
    {
        $product = $this->makeProduct();
        $base = ['customer_name' => 'Ana', 'product_id' => $product->id, 'quantity' => 1, 'delivery_date' => self::DELIVERY_DATE];

        $this->postJson('/api/orders', $base)->assertCreated()->assertJsonPath('data.delivery_time', null);
        $this->postJson('/api/orders', $base + ['delivery_time' => '15:30'])->assertCreated()->assertJsonPath('data.delivery_time', '15:30');
        $this->postJson('/api/orders', $base + ['delivery_time' => '25:99'])->assertStatus(422)->assertJsonValidationErrors('delivery_time');
        $this->postJson('/api/orders', $base + ['delivery_time' => 'tarde'])->assertStatus(422)->assertJsonValidationErrors('delivery_time');
    }

    public function test_el_horario_se_edita_y_se_puede_quitar(): void
    {
        $order = $this->orderWithTime();

        $this->patchJson("/api/orders/{$order->id}", ['delivery_time' => '16:00'])->assertOk()->assertJsonPath('data.delivery_time', '16:00');
        $this->patchJson("/api/orders/{$order->id}", ['delivery_time' => null])->assertOk()->assertJsonPath('data.delivery_time', null);
    }

    public function test_el_aviso_sale_una_sola_vez_cuando_se_abre_la_ventana(): void
    {
        $order = $this->orderWithTime();
        $this->expectBroadcasts(1);

        Carbon::setTestNow('2026-12-30 17:59:00'); // 14:59 en Buenos Aires: todavía no
        $this->artisan('orders:send-reminders')->assertSuccessful();
        $this->assertNull($order->fresh()->reminded_at);

        Carbon::setTestNow('2026-12-30 18:05:00'); // 15:05: faltan 25 min
        $this->artisan('orders:send-reminders')->assertSuccessful();
        $this->assertNotNull($order->fresh()->reminded_at);

        Carbon::setTestNow('2026-12-30 18:10:00'); // no se repite
        $this->artisan('orders:send-reminders')->assertSuccessful();
    }

    public function test_el_aviso_incluye_cliente_producto_horario_y_nota(): void
    {
        $this->orderWithTime();
        Carbon::setTestNow('2026-12-30 18:05:00');

        $this->mock(PushService::class, function ($mock) {
            $mock->shouldReceive('isConfigured')->andReturn(true);
            $mock->shouldReceive('broadcast')->once()->withArgs(function (array $payload) {
                return $payload['title'] === 'En 25 min: Ana Pérez'
                    && str_contains($payload['body'], 'x2')
                    && str_contains($payload['body'], '15:30')
                    && str_contains($payload['body'], 'Mitre 123');
            })->andReturn(1);
        });

        $this->artisan('orders:send-reminders')->assertSuccessful();
    }

    public function test_un_pedido_cargado_dentro_de_la_ventana_no_avisa(): void
    {
        $order = $this->orderWithTime(time: '12:15', now: '2026-12-30 15:00:00'); // 12:00 en Bs. As., entrega en 15 min
        $this->assertNotNull($order->reminded_at);
        $this->expectBroadcasts(0);

        $this->artisan('orders:send-reminders')->assertSuccessful();
    }

    public function test_cambiar_el_horario_rearma_el_aviso(): void
    {
        $order = $this->orderWithTime();
        $this->expectBroadcasts(1);

        Carbon::setTestNow('2026-12-30 18:05:00');
        $this->artisan('orders:send-reminders')->assertSuccessful();
        $this->assertNotNull($order->fresh()->reminded_at);

        // Se corre a las 17:00 en Bs. As. (20:00 UTC): el aviso queda pendiente de nuevo.
        $this->patchJson("/api/orders/{$order->id}", ['delivery_time' => '17:00'])->assertOk();
        $this->assertNull($order->fresh()->reminded_at);
    }

    public function test_no_avisa_pedidos_entregados_cancelados_sin_horario_ni_muy_atrasados(): void
    {
        $delivered = $this->orderWithTime();
        $cancelled = $this->orderWithTime();
        $late = $this->orderWithTime(time: '10:00');
        $this->makeOrder(); // sin horario

        $this->postJson("/api/orders/{$delivered->id}/deliver", ['confirm' => true])->assertOk();
        $this->postJson("/api/orders/{$cancelled->id}/cancel")->assertOk();

        $this->expectBroadcasts(0);
        Carbon::setTestNow('2026-12-30 18:05:00'); // el de las 10:00 venció hace más de una hora
        $this->artisan('orders:send-reminders')->assertSuccessful();
        $this->assertNull($late->fresh()->reminded_at);
    }

    public function test_sin_claves_vapid_no_envia_ni_marca_los_pedidos(): void
    {
        $order = $this->orderWithTime();
        config(['orders.vapid.public_key' => null, 'orders.vapid.private_key' => null]);
        Carbon::setTestNow('2026-12-30 18:05:00');

        $this->artisan('orders:send-reminders')->assertSuccessful();

        $this->assertNull($order->fresh()->reminded_at);
    }

    public function test_el_dispositivo_se_suscribe_y_se_desuscribe(): void
    {
        $payload = ['endpoint' => 'https://push.example.test/abc', 'keys' => ['p256dh' => 'clave', 'auth' => 'auth']];

        $this->postJson('/api/push/subscribe', $payload)->assertCreated();
        $this->postJson('/api/push/subscribe', $payload)->assertOk(); // idempotente
        $this->assertSame(1, PushSubscription::count());

        $this->postJson('/api/push/subscribe', ['endpoint' => 'no-es-url'])->assertStatus(422)->assertJsonValidationErrors(['endpoint', 'keys']);

        $this->postJson('/api/push/unsubscribe', ['endpoint' => $payload['endpoint']])->assertOk();
        $this->assertSame(0, PushSubscription::count());
    }

    public function test_entrega_la_clave_publica_si_el_servidor_esta_configurado(): void
    {
        $this->getJson('/api/push/key')->assertOk()
            ->assertJsonPath('data.enabled', true)
            ->assertJsonPath('data.public_key', 'clave-publica');

        config(['orders.vapid.public_key' => null]);
        $this->getJson('/api/push/key')->assertOk()->assertJsonPath('data.enabled', false)->assertJsonPath('data.public_key', null);
    }
}
