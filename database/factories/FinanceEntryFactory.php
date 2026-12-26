<?php

namespace Database\Factories;

use App\Enums\FinanceType;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<\App\Models\FinanceEntry>
 */
class FinanceEntryFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'type' => FinanceType::Gasto,
            'amount' => fake()->randomFloat(2, 100, 5000),
            'category' => 'Comida',
            'description' => fake()->sentence(3),
            'date' => now()->toDateString(),
        ];
    }

    public function ingreso(): static
    {
        return $this->state(['type' => FinanceType::Ingreso, 'category' => 'Sueldo']);
    }
}
