<?php

namespace Tests\Feature;

use App\Models\FinanceEntry;
use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\CreatesFixtures;
use Tests\TestCase;

class FinanceTest extends TestCase
{
    use CreatesFixtures, RefreshDatabase;

    private function payload(array $overrides = []): array
    {
        return $overrides + ['type' => 'gasto', 'amount' => '1500.50', 'category' => 'Comida', 'description' => 'Súper', 'date' => '2026-12-10'];
    }

    public function test_requiere_autenticacion(): void
    {
        $this->getJson('/api/finances')->assertUnauthorized();
    }

    public function test_registra_un_gasto_a_nombre_de_quien_lo_carga(): void
    {
        $user = $this->login();

        $this->postJson('/api/finances', $this->payload())
            ->assertCreated()
            ->assertJsonPath('data.amount', '1500.50')
            ->assertJsonPath('data.type', 'gasto')
            ->assertJsonPath('data.user.id', $user->id);
    }

    public function test_valida_categoria_segun_el_tipo_y_monto_positivo(): void
    {
        $this->login();

        $this->postJson('/api/finances', $this->payload(['type' => 'ingreso', 'category' => 'Comida']))
            ->assertStatus(422)->assertJsonValidationErrors('category');
        $this->postJson('/api/finances', $this->payload(['amount' => '0']))
            ->assertStatus(422)->assertJsonValidationErrors('amount');
        $this->postJson('/api/finances', $this->payload(['type' => 'otro']))
            ->assertStatus(422)->assertJsonValidationErrors('type');
        $this->postJson('/api/finances', [])
            ->assertStatus(422)->assertJsonPath('errors.amount.0', 'El campo monto es obligatorio.');
    }

    public function test_resumen_mensual_separa_ingresos_gastos_categorias_y_personas(): void
    {
        $me = $this->login();
        $partner = User::factory()->create(['name' => 'Pareja']);

        FinanceEntry::factory()->for($me)->ingreso()->create(['amount' => '3000.00', 'date' => '2026-12-01']);
        FinanceEntry::factory()->for($partner)->ingreso()->create(['amount' => '2000.10', 'date' => '2026-12-02']);
        FinanceEntry::factory()->for($me)->create(['amount' => '700.25', 'category' => 'Comida', 'date' => '2026-12-05']);
        FinanceEntry::factory()->for($partner)->create(['amount' => '300.10', 'category' => 'Casa', 'date' => '2026-12-06']);
        FinanceEntry::factory()->for($me)->create(['amount' => '999.00', 'date' => '2026-11-30']); // otro mes

        $response = $this->getJson('/api/finances/summary?month=2026-12')->assertOk()
            ->assertJsonPath('data.income', '5000.10')
            ->assertJsonPath('data.expenses', '1000.35')
            ->assertJsonPath('data.balance', '3999.75')
            ->assertJsonPath('data.by_category.0.category', 'Sueldo');

        $byUser = collect($response->json('data.by_user'))->keyBy('user_id');
        $this->assertSame('700.25', $byUser[$me->id]['expenses']);
        $this->assertSame('300.10', $byUser[$partner->id]['expenses']);
        $this->assertSame('2000.10', $byUser[$partner->id]['income']);
    }

    public function test_listado_filtra_por_mes_tipo_y_persona(): void
    {
        $me = $this->login();
        $partner = User::factory()->create();
        FinanceEntry::factory()->for($me)->create(['date' => '2026-12-05']);
        FinanceEntry::factory()->for($partner)->create(['date' => '2026-12-06']);
        FinanceEntry::factory()->for($me)->ingreso()->create(['date' => '2026-12-07']);
        FinanceEntry::factory()->for($me)->create(['date' => '2026-11-07']);

        $this->getJson('/api/finances?month=2026-12')->assertOk()->assertJsonCount(3, 'data');
        $this->getJson('/api/finances?month=2026-12&type=gasto')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson("/api/finances?month=2026-12&user_id={$partner->id}")->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/finances?month=diciembre')->assertStatus(422)->assertJsonValidationErrors('month');
    }

    public function test_resumen_y_listado_por_dia_semana_y_mes(): void
    {
        $me = $this->login();
        $partner = User::factory()->create();

        // 2026-12-28 es lunes: la semana va del 28/12 al 03/01.
        FinanceEntry::factory()->for($me)->create(['amount' => '100.00', 'date' => '2026-12-27']); // domingo anterior
        FinanceEntry::factory()->for($me)->create(['amount' => '200.00', 'date' => '2026-12-28']);
        FinanceEntry::factory()->for($partner)->create(['amount' => '50.50', 'date' => '2026-12-28']);
        FinanceEntry::factory()->for($me)->create(['amount' => '300.00', 'date' => '2027-01-03']);
        FinanceEntry::factory()->for($me)->create(['amount' => '400.00', 'date' => '2027-01-04']); // lunes siguiente

        $this->getJson('/api/finances/summary?period=dia&date=2026-12-28')->assertOk()
            ->assertJsonPath('data.expenses', '250.50')
            ->assertJsonPath('data.from', '2026-12-28')
            ->assertJsonPath('data.to', '2026-12-28')
            ->assertJsonCount(1, 'data.by_day');

        $week = $this->getJson('/api/finances/summary?period=semana&date=2027-01-01')->assertOk()
            ->assertJsonPath('data.expenses', '550.50')
            ->assertJsonPath('data.from', '2026-12-28')
            ->assertJsonPath('data.to', '2027-01-03')
            ->assertJsonCount(7, 'data.by_day');
        $this->assertSame('250.50', $week->json('data.by_day.0.expenses'));
        $this->assertSame('0.00', $week->json('data.by_day.1.expenses'));
        $this->assertSame('300.00', $week->json('data.by_day.6.expenses'));

        $this->getJson('/api/finances/summary?period=mes&date=2026-12-15')->assertOk()
            ->assertJsonPath('data.expenses', '350.50')
            ->assertJsonCount(31, 'data.by_day');

        $this->getJson('/api/finances?period=semana&date=2026-12-30')->assertOk()->assertJsonCount(3, 'data');
        $this->getJson("/api/finances?period=dia&date=2026-12-28&user_id={$partner->id}")->assertOk()->assertJsonCount(1, 'data');
        $mine = $this->getJson("/api/finances/summary?period=dia&date=2026-12-28&user_id={$partner->id}")->assertOk()
            ->assertJsonPath('data.expenses', '50.50');
        $this->assertSame('200.00', collect($mine->json('data.by_user'))->firstWhere('user_id', $me->id)['expenses']);

        $this->getJson('/api/finances?period=anio')->assertStatus(422)->assertJsonValidationErrors('period');
    }

    public function test_edita_y_elimina_movimientos_de_cualquiera_de_los_dos(): void
    {
        $this->login();
        $entry = FinanceEntry::factory()->for(User::factory()->create())->create(['amount' => '100.00']);

        $this->patchJson("/api/finances/{$entry->id}", ['amount' => '250.00', 'category' => 'Casa'])
            ->assertOk()->assertJsonPath('data.amount', '250.00')->assertJsonPath('data.category', 'Casa');
        $this->patchJson("/api/finances/{$entry->id}", ['category' => 'Sueldo'])
            ->assertStatus(422)->assertJsonValidationErrors('category');

        $this->deleteJson("/api/finances/{$entry->id}")->assertOk();
        $this->assertDatabaseMissing('finance_entries', ['id' => $entry->id]);
    }

    public function test_no_se_mezcla_con_la_caja_del_negocio(): void
    {
        $this->login();
        $this->openCash('100.00');
        $this->postJson('/api/finances', $this->payload())->assertCreated();

        $this->assertDatabaseCount('cash_movements', 0);
        $this->postJson('/api/cash-registers/close', ['counted_cash' => '100'])
            ->assertOk()->assertJsonPath('data.expected_cash', '100.00');
    }

    public function test_el_seeder_crea_a_la_pareja_si_esta_en_el_env(): void
    {
        config([
            'admin.email' => 'yo@example.com', 'admin.password' => 'clave-uno', 'admin.name' => 'Yo',
            'admin.partner' => ['name' => 'Ella', 'email' => 'ella@example.com', 'password' => 'clave-dos'],
        ]);

        $this->seed(AdminUserSeeder::class);
        $this->seed(AdminUserSeeder::class);

        $this->assertSame(2, User::count());
        $this->postJson('/api/login', ['email' => 'ella@example.com', 'password' => 'clave-dos'])->assertOk();
    }

    public function test_sin_pareja_en_el_env_queda_un_solo_usuario(): void
    {
        config(['admin.email' => 'yo@example.com', 'admin.password' => 'clave-uno', 'admin.partner' => ['name' => 'x', 'email' => null, 'password' => null]]);

        $this->seed(AdminUserSeeder::class);

        $this->assertSame(1, User::count());
        Sanctum::actingAs(User::first());
        $this->getJson('/api/finances/categories')->assertOk()->assertJsonPath('data.gasto.0', 'Comida');
    }
}
