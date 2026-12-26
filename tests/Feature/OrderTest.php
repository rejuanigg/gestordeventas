<?php

namespace Tests\Feature;

use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesFixtures;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use CreatesFixtures, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->login();
    }

    public function test_al_crear_copia_frutas_sin_tachar_y_precio_y_calcula_el_total(): void
    {
        $order = $this->makeOrder($this->makeProduct(price: '2500.50'), 3);

        $this->getJson("/api/orders/{$order->id}")
            ->assertOk()
            ->assertJsonPath('data.status', 'pendiente')
            ->assertJsonPath('data.unit_price', '2500.50')
            ->assertJsonPath('data.total', '7501.50')
            ->assertJsonCount(3, 'data.fruits')
            ->assertJsonPath('data.pending_fruits', 3)
            ->assertJsonPath('data.paid', false);
        $this->assertSame(0, $order->fruits()->where('checked', true)->count());
    }

    public function test_cambiar_el_producto_no_modifica_pedidos_existentes(): void
    {
        $product = $this->makeProduct();
        $order = $this->makeOrder($product);

        $kiwi = $product->fruits()->where('name', 'Kiwi')->first();
        $this->patchJson("/api/products/{$product->id}", [
            'price' => '9999.00', 'add_fruits' => ['Mango'], 'remove_fruits' => [$kiwi->id],
        ])->assertOk();

        $this->getJson("/api/orders/{$order->id}")
            ->assertJsonPath('data.unit_price', '2500.00')
            ->assertJsonPath('data.total', '5000.00')
            ->assertJsonCount(3, 'data.fruits')
            ->assertJsonPath('data.fruits.2.name', 'Kiwi');
    }

    public function test_agrega_fruta_extra_y_tacha_y_destacha(): void
    {
        $order = $this->makeOrder();

        $extraId = $this->postJson("/api/orders/{$order->id}/fruits", ['name' => 'Mango'])
            ->assertCreated()->assertJsonPath('data.is_extra', true)->assertJsonPath('data.checked', false)
            ->json('data.id');
        $this->postJson("/api/orders/{$order->id}/fruits", ['name' => 'mango'])->assertStatus(422);

        $this->patchJson("/api/orders/{$order->id}/fruits/{$extraId}", ['checked' => true])
            ->assertOk()->assertJsonPath('data.checked', true);
        $this->patchJson("/api/orders/{$order->id}/fruits/{$extraId}", ['checked' => false])
            ->assertOk()->assertJsonPath('data.checked', false);
    }

    public function test_no_se_puede_tachar_una_fruta_de_otro_pedido(): void
    {
        $a = $this->makeOrder();
        $b = $this->makeOrder();

        $this->patchJson("/api/orders/{$a->id}/fruits/{$b->fruits()->first()->id}", ['checked' => true])
            ->assertNotFound();
    }

    public function test_entregar_con_frutas_sin_tachar_pide_confirmacion(): void
    {
        $order = $this->makeOrder();
        $order->fruits()->first()->update(['checked' => true]);

        $this->postJson("/api/orders/{$order->id}/deliver")
            ->assertStatus(409)->assertJsonPath('requires_confirmation', true);
        $this->assertSame('pendiente', $order->fresh()->status->value);

        $this->postJson("/api/orders/{$order->id}/deliver", ['confirm' => true])
            ->assertOk()->assertJsonPath('data.status', 'entregado');
        $this->assertNotNull($order->fresh()->delivered_at);
    }

    public function test_entregar_con_todo_tachado_no_pide_confirmacion(): void
    {
        $order = $this->makeOrder();
        $order->fruits()->update(['checked' => true]);

        $this->postJson("/api/orders/{$order->id}/deliver")->assertOk();
    }

    public function test_pedido_entregado_o_cancelado_no_se_puede_editar(): void
    {
        $delivered = $this->makeOrder();
        $this->postJson("/api/orders/{$delivered->id}/deliver", ['confirm' => true])->assertOk();
        $cancelled = $this->makeOrder();
        $this->postJson("/api/orders/{$cancelled->id}/cancel")->assertOk();

        foreach ([$delivered, $cancelled] as $order) {
            $fruitId = $order->fruits()->first()->id;
            $this->patchJson("/api/orders/{$order->id}", ['quantity' => 5])->assertStatus(422);
            $this->postJson("/api/orders/{$order->id}/fruits", ['name' => 'Pera'])->assertStatus(422);
            $this->patchJson("/api/orders/{$order->id}/fruits/{$fruitId}", ['checked' => true])->assertStatus(422);
            $this->postJson("/api/orders/{$order->id}/deliver", ['confirm' => true])->assertStatus(422);
            $this->postJson("/api/orders/{$order->id}/cancel")->assertStatus(422);
        }
    }

    public function test_editar_cantidad_recalcula_el_total_con_el_precio_copiado(): void
    {
        $order = $this->makeOrder(quantity: 2);

        $this->patchJson("/api/orders/{$order->id}", ['quantity' => 4, 'note' => 'Sin azúcar'])
            ->assertOk()->assertJsonPath('data.total', '10000.00')->assertJsonPath('data.note', 'Sin azúcar');
    }

    public function test_validaciones_en_espanol(): void
    {
        $this->postJson('/api/orders', ['quantity' => 0])
            ->assertStatus(422)
            ->assertJsonPath('errors.customer_name.0', 'El campo nombre del cliente es obligatorio.')
            ->assertJsonPath('errors.quantity.0', 'El campo cantidad debe ser al menos 1.');
    }

    public function test_el_checklist_es_uno_por_pedido_sin_importar_la_cantidad(): void
    {
        $order = $this->makeOrder(quantity: 10);

        $this->assertSame(3, $order->fruits()->count());
    }

    public function test_listado_de_pedidos_filtra_por_estado(): void
    {
        $a = $this->makeOrder();
        $this->makeOrder();
        $this->postJson("/api/orders/{$a->id}/cancel")->assertOk();

        $this->getJson('/api/orders?status=pendiente')->assertOk()->assertJsonCount(1, 'data');
        $this->assertSame(2, Order::count());
    }
}
