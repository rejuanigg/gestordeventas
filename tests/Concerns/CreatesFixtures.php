<?php

namespace Tests\Concerns;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

trait CreatesFixtures
{
    protected function login(): User
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        return $user;
    }

    protected function makeProduct(array $fruits = ['Frutilla', 'Banana', 'Kiwi'], string $price = '2500.00'): Product
    {
        $product = Product::create(['name' => 'Ensalada clásica', 'price' => $price, 'active' => true]);
        $product->fruits()->createMany(array_map(fn ($n) => ['name' => $n], $fruits));

        return $product;
    }

    protected function makeOrder(?Product $product = null, int $quantity = 2): Order
    {
        $product ??= $this->makeProduct();

        $id = $this->postJson('/api/orders', [
            'customer_name' => 'Ana',
            'product_id' => $product->id,
            'quantity' => $quantity,
            'delivery_date' => '2026-12-30',
        ])->assertCreated()->json('data.id');

        return Order::findOrFail($id);
    }

    protected function openCash(string $amount = '1000.00'): void
    {
        $this->postJson('/api/cash-registers', ['opening_amount' => $amount])->assertCreated();
    }
}
