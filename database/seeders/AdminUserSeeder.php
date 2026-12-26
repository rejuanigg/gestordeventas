<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminUserSeeder extends Seeder
{
    /** Crea (o actualiza) el usuario principal y, si está definida en el .env, a la pareja. */
    public function run(): void
    {
        $email = config('admin.email');
        $password = config('admin.password');

        if (! $email || ! $password) {
            $this->command?->error('Defina ADMIN_EMAIL y ADMIN_PASSWORD en el archivo .env.');

            return;
        }

        $admin = User::query()->orderBy('id')->first() ?? new User;
        $admin->forceFill(['name' => config('admin.name'), 'email' => $email, 'password' => $password])->save();

        $partner = config('admin.partner');
        if ($partner['email'] && $partner['password']) {
            $second = User::query()->where('id', '>', $admin->id)->orderBy('id')->first() ?? new User;
            $second->forceFill(['name' => $partner['name'], 'email' => $partner['email'], 'password' => $partner['password']])->save();
        }
    }
}
