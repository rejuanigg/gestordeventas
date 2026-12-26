<?php

namespace Tests\Feature;

use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesFixtures;
use Tests\TestCase;

class ProductTest extends TestCase
{
    use CreatesFixtures, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->login();
    }

    public function test_crea_producto_con_sus_frutas(): void
    {
        $this->postJson('/api/products', [
            'name' => 'Tropical', 'price' => '3000.50', 'fruits' => ['Mango', 'Ananá'],
        ])->assertCreated()
            ->assertJsonPath('data.price', '3000.50')
            ->assertJsonCount(2, 'data.fruits');
    }

    public function test_no_acepta_frutas_repetidas_ni_precio_con_mas_de_dos_decimales(): void
    {
        $this->postJson('/api/products', [
            'name' => 'X', 'price' => '10.999', 'fruits' => ['Kiwi', 'kiwi'],
        ])->assertStatus(422)->assertJsonValidationErrors(['price', 'fruits.0']);
    }

    public function test_agrega_y_quita_frutas_o_lo_deja_como_esta(): void
    {
        $product = $this->makeProduct(['Frutilla', 'Banana']);
        $banana = $product->fruits()->where('name', 'Banana')->first();

        $this->patchJson("/api/products/{$product->id}", [])->assertOk()->assertJsonCount(2, 'data.fruits');

        $this->patchJson("/api/products/{$product->id}", [
            'add_fruits' => ['Kiwi'], 'remove_fruits' => [$banana->id],
        ])->assertOk()->assertJsonCount(2, 'data.fruits')
            ->assertJsonPath('data.fruits.0.name', 'Frutilla')
            ->assertJsonPath('data.fruits.1.name', 'Kiwi');
    }

    public function test_no_se_puede_borrar_un_producto_solo_desactivarlo(): void
    {
        $product = $this->makeProduct();

        $this->deleteJson("/api/products/{$product->id}")->assertStatus(405);
        $this->postJson("/api/products/{$product->id}/deactivate")->assertOk()->assertJsonPath('data.active', false);
        $this->assertDatabaseHas('products', ['id' => $product->id]);

        $this->postJson('/api/orders', [
            'customer_name' => 'Ana', 'product_id' => $product->id, 'quantity' => 1, 'delivery_date' => '2026-12-30',
        ])->assertStatus(422)->assertJsonPath('message', 'El producto está desactivado y no admite pedidos nuevos.');
    }

    public function test_pedidos_pendientes_e_historico_con_filtro_de_fechas_y_paginacion(): void
    {
        $product = $this->makeProduct();
        $make = fn (string $status, string $date) => Order::create([
            'customer_name' => 'C', 'product_id' => $product->id, 'quantity' => 1, 'unit_price' => '10.00',
            'total' => '10.00', 'status' => $status, 'delivery_date' => $date,
        ]);
        $make('pendiente', '2026-12-28');
        $make('entregado', '2026-12-01');
        $make('entregado', '2026-12-10');
        $make('cancelado', '2026-12-20');

        $this->getJson("/api/products/{$product->id}/orders/pending")->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/products/{$product->id}/orders/history")->assertOk()->assertJsonCount(3, 'data');
        $this->getJson("/api/products/{$product->id}/orders/history?from=2026-12-05&to=2026-12-15")
            ->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/products/{$product->id}/orders/history?status=cancelado")
            ->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/products/{$product->id}/orders/history?per_page=2")
            ->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('meta.total', 3);
    }
}
