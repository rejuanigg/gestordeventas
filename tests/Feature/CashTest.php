<?php

namespace Tests\Feature;

use App\Models\CashMovement;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesFixtures;
use Tests\TestCase;

class CashTest extends TestCase
{
    use CreatesFixtures, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->login();
    }

    public function test_solo_puede_haber_una_caja_abierta(): void
    {
        $this->openCash();

        $this->postJson('/api/cash-registers', ['opening_amount' => '500'])
            ->assertStatus(422)->assertJsonPath('message', 'Ya hay una caja abierta. Ciérrela antes de abrir otra.');

        $this->postJson('/api/cash-registers/close', ['counted_cash' => '1000'])->assertOk();
        $this->openCash('200');
    }

    public function test_no_se_puede_cobrar_sin_caja_abierta(): void
    {
        $order = $this->makeOrder();

        $this->postJson("/api/orders/{$order->id}/pay", ['method' => 'efectivo'])
            ->assertStatus(422)->assertJsonPath('message', 'No hay una caja abierta. Abra la caja para cobrar.');
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_cobrar_genera_ingreso_y_no_se_puede_cobrar_dos_veces(): void
    {
        $this->openCash();
        $order = $this->makeOrder(quantity: 2);

        $this->postJson("/api/orders/{$order->id}/pay", ['method' => 'efectivo'])
            ->assertOk()->assertJsonPath('data.paid', true)->assertJsonPath('data.payment.amount', '5000.00');
        $this->postJson("/api/orders/{$order->id}/pay", ['method' => 'transferencia'])
            ->assertStatus(422)->assertJsonPath('message', 'Este pedido ya fue cobrado.');

        $this->assertDatabaseCount('cash_movements', 1);
        $this->assertDatabaseHas('cash_movements', ['type' => 'ingreso', 'method' => 'efectivo', 'amount' => '5000.00', 'order_id' => $order->id]);
    }

    public function test_se_puede_cobrar_antes_o_despues_de_entregar(): void
    {
        $this->openCash();
        $before = $this->makeOrder();
        $after = $this->makeOrder();

        $this->postJson("/api/orders/{$before->id}/pay", ['method' => 'efectivo'])->assertOk();
        $this->postJson("/api/orders/{$before->id}/deliver", ['confirm' => true])->assertOk();

        $this->postJson("/api/orders/{$after->id}/deliver", ['confirm' => true])->assertOk();
        $this->postJson("/api/orders/{$after->id}/pay", ['method' => 'transferencia'])->assertOk();
    }

    public function test_cierre_calcula_esperado_y_diferencia_y_separa_transferencias(): void
    {
        $this->openCash('1000.00');
        $a = $this->makeOrder(quantity: 1); // 2500 efectivo
        $b = $this->makeOrder(quantity: 2); // 5000 transferencia
        $this->postJson("/api/orders/{$a->id}/pay", ['method' => 'efectivo'])->assertOk();
        $this->postJson("/api/orders/{$b->id}/pay", ['method' => 'transferencia'])->assertOk();
        $this->postJson('/api/cash-movements', ['type' => 'egreso', 'amount' => '700.25', 'description' => 'Compra de fruta'])->assertCreated();
        $this->postJson('/api/cash-movements', ['type' => 'ingreso', 'amount' => '100', 'description' => 'Aporte'])->assertCreated();

        // esperado = 1000 + (2500 + 100) - 700.25 = 2899.75
        $this->postJson('/api/cash-registers/close', ['counted_cash' => '2890.00'])
            ->assertOk()
            ->assertJsonPath('data.status', 'cerrada')
            ->assertJsonPath('data.expected_cash', '2899.75')
            ->assertJsonPath('data.counted_cash', '2890.00')
            ->assertJsonPath('data.difference', '-9.75')
            ->assertJsonPath('data.transfers_total', '5000.00')
            ->assertJsonPath('data.summary.cash_out', '700.25');

        $this->getJson('/api/cash-registers/current')->assertNotFound();
    }

    public function test_los_centavos_no_pierden_precision(): void
    {
        $this->openCash('0.00');
        foreach (range(1, 10) as $i) {
            $this->postJson('/api/cash-movements', ['type' => 'ingreso', 'amount' => '0.10', 'description' => "m{$i}"])->assertCreated();
        }

        $this->postJson('/api/cash-registers/close', ['counted_cash' => '1.00'])
            ->assertOk()->assertJsonPath('data.expected_cash', '1.00')->assertJsonPath('data.difference', '0.00');
    }

    public function test_movimientos_manuales_requieren_caja_abierta_y_monto_valido(): void
    {
        $payload = ['type' => 'egreso', 'amount' => '50', 'description' => 'Bolsas'];

        $this->postJson('/api/cash-movements', $payload)->assertStatus(422);
        $this->openCash();
        $this->postJson('/api/cash-movements', ['amount' => '-5'] + $payload)->assertStatus(422)->assertJsonValidationErrors('amount');
        $this->postJson('/api/cash-movements', ['description' => ''] + $payload)->assertStatus(422)->assertJsonValidationErrors('description');
        $this->postJson('/api/cash-movements', $payload)->assertCreated();
    }

    public function test_los_movimientos_no_se_editan_ni_se_borran(): void
    {
        $this->openCash();
        $id = $this->postJson('/api/cash-movements', ['type' => 'egreso', 'amount' => '50', 'description' => 'Bolsas'])->json('data.id');

        $this->patchJson("/api/cash-movements/{$id}", ["amount" => 1])->assertNotFound();
        $this->deleteJson("/api/cash-movements/{$id}")->assertNotFound();

        $movement = CashMovement::find($id);
        $this->expectException(\LogicException::class);
        $movement->update(['amount' => '1.00']);
    }

    public function test_un_movimiento_no_se_puede_borrar_desde_el_modelo(): void
    {
        $this->openCash();
        $id = $this->postJson('/api/cash-movements', ['type' => 'egreso', 'amount' => '50', 'description' => 'x'])->json('data.id');

        $this->expectException(\LogicException::class);
        CashMovement::find($id)->delete();
    }

    public function test_un_error_se_corrige_con_un_movimiento_inverso_una_sola_vez(): void
    {
        $this->openCash('100.00');
        $id = $this->postJson('/api/cash-movements', ['type' => 'egreso', 'amount' => '30', 'description' => 'Error de carga'])->json('data.id');

        $reverseId = $this->postJson("/api/cash-movements/{$id}/reverse", ['reason' => 'monto equivocado'])
            ->assertCreated()
            ->assertJsonPath('data.type', 'ingreso')
            ->assertJsonPath('data.kind', 'reverso')
            ->assertJsonPath('data.reverses_id', $id)
            ->json('data.id');

        $this->postJson("/api/cash-movements/{$id}/reverse")->assertStatus(422);
        $this->postJson("/api/cash-movements/{$reverseId}/reverse")->assertStatus(422);

        $this->postJson('/api/cash-registers/close', ['counted_cash' => '100'])
            ->assertOk()->assertJsonPath('data.expected_cash', '100.00');
    }

    public function test_cancelar_un_pedido_cobrado_genera_la_devolucion(): void
    {
        $this->openCash('0.00');
        $order = $this->makeOrder(quantity: 1);
        $this->postJson("/api/orders/{$order->id}/pay", ['method' => 'transferencia'])->assertOk();

        $this->postJson("/api/orders/{$order->id}/cancel")
            ->assertOk()->assertJsonPath('data.status', 'cancelado')->assertJsonPath('data.paid', false);

        $this->assertDatabaseHas('cash_movements', [
            'order_id' => $order->id, 'type' => 'egreso', 'kind' => 'devolucion', 'method' => 'transferencia', 'amount' => '2500.00',
        ]);
        $this->postJson('/api/cash-registers/close', ['counted_cash' => '0'])
            ->assertOk()->assertJsonPath('data.transfers_total', '0.00');
        // Un pedido cancelado no se puede cobrar de nuevo.
        $this->openCash();
        $this->postJson("/api/orders/{$order->id}/pay", ['method' => 'efectivo'])->assertStatus(422);
    }

    public function test_cancelar_un_pedido_cobrado_sin_caja_abierta_falla_y_no_cambia_nada(): void
    {
        $this->openCash();
        $order = $this->makeOrder();
        $this->postJson("/api/orders/{$order->id}/pay", ['method' => 'efectivo'])->assertOk();
        $this->postJson('/api/cash-registers/close', ['counted_cash' => '3500'])->assertOk();

        $this->postJson("/api/orders/{$order->id}/cancel")->assertStatus(422);
        $this->assertSame('pendiente', $order->fresh()->status->value);
        $this->assertDatabaseCount('cash_movements', 1);
    }

    public function test_un_pago_se_corrige_cancelando_no_con_reverso_directo(): void
    {
        $this->openCash();
        $order = $this->makeOrder();
        $this->postJson("/api/orders/{$order->id}/pay", ['method' => 'efectivo'])->assertOk();
        $movementId = CashMovement::where('order_id', $order->id)->value('id');

        $this->postJson("/api/cash-movements/{$movementId}/reverse")->assertStatus(422);
    }

    public function test_no_se_puede_cambiar_la_cantidad_de_un_pedido_cobrado(): void
    {
        $this->openCash();
        $order = $this->makeOrder();
        $this->postJson("/api/orders/{$order->id}/pay", ['method' => 'efectivo'])->assertOk();

        $this->patchJson("/api/orders/{$order->id}", ['quantity' => 9])->assertStatus(422);
        $this->patchJson("/api/orders/{$order->id}", ['note' => 'ok'])->assertOk();
    }

    public function test_historial_de_cajas_y_movimientos(): void
    {
        $this->openCash();
        $this->postJson('/api/cash-movements', ['type' => 'egreso', 'amount' => '50', 'description' => 'Bolsas'])->assertCreated();
        $id = $this->postJson('/api/cash-registers/close', ['counted_cash' => '950'])->json('data.id');
        $this->openCash();

        $this->getJson('/api/cash-registers')->assertOk()->assertJsonCount(2, 'data')->assertJsonMissingPath('data.0.summary');
        $this->getJson("/api/cash-registers/{$id}")->assertOk()->assertJsonPath('data.status', 'cerrada');
        $this->getJson("/api/cash-registers/{$id}/movements")->assertOk()->assertJsonCount(1, 'data');
    }
}
