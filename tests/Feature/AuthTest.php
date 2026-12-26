<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_seeder_crea_un_unico_usuario_desde_el_env(): void
    {
        config(['admin.email' => 'dueña@example.com', 'admin.password' => 'secreta123', 'admin.name' => 'Dueña']);

        $this->seed(AdminUserSeeder::class);
        $this->seed(AdminUserSeeder::class);

        $this->assertSame(1, User::count());
        $this->postJson('/api/login', ['email' => 'dueña@example.com', 'password' => 'secreta123'])
            ->assertOk()->assertJsonStructure(['token']);
    }

    public function test_credenciales_incorrectas_devuelven_mensaje_en_espanol(): void
    {
        User::factory()->create(['email' => 'a@b.com', 'password' => 'correcta']);

        $this->postJson('/api/login', ['email' => 'a@b.com', 'password' => 'mala'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email')
            ->assertJsonPath('errors.email.0', 'Las credenciales no coinciden con nuestros registros.');
    }

    public function test_las_rutas_requieren_autenticacion_y_no_hay_registro_publico(): void
    {
        $this->getJson('/api/products')->assertUnauthorized()
            ->assertJsonPath('message', 'No autenticado. Inicie sesión para continuar.');
        $this->postJson('/api/register', [])->assertNotFound();
    }

    public function test_validacion_en_espanol(): void
    {
        $this->postJson('/api/login', [])
            ->assertStatus(422)
            ->assertJsonPath('errors.email.0', 'El campo correo electrónico es obligatorio.');
    }
}
