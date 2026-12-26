<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cash_registers', function (Blueprint $table) {
            $table->id();
            $table->decimal('opening_amount', 12, 2);
            $table->timestamp('opened_at');
            $table->timestamp('closed_at')->nullable();
            // 1 mientras está abierta, NULL al cerrar. El índice único garantiza
            // que solo exista una caja abierta (los NULL no cuentan como duplicados).
            $table->boolean('is_open')->nullable()->unique();
            $table->decimal('counted_cash', 12, 2)->nullable();
            $table->decimal('expected_cash', 12, 2)->nullable();
            $table->decimal('difference', 12, 2)->nullable();
            $table->decimal('transfers_total', 12, 2)->nullable();
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('customer_name');
            $table->foreignId('product_id')->constrained();
            $table->unsignedInteger('quantity');
            $table->text('note')->nullable();
            $table->decimal('unit_price', 10, 2);
            $table->decimal('total', 12, 2);
            $table->string('status')->default('pendiente')->index();
            $table->date('delivery_date')->index();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();
        });

        Schema::create('order_fruits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->boolean('checked')->default(false);
            $table->boolean('is_extra')->default(false);
            $table->timestamps();
        });

        Schema::create('cash_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cash_register_id')->constrained();
            $table->string('type');   // ingreso | egreso
            $table->string('method'); // efectivo | transferencia
            $table->string('kind');   // manual | pago | devolucion | reverso
            $table->decimal('amount', 12, 2);
            $table->string('description');
            $table->foreignId('order_id')->nullable()->constrained();
            $table->foreignId('reverses_id')->nullable()->unique()->constrained('cash_movements');
            $table->timestamps();

            $table->index(['cash_register_id', 'type', 'method']);
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained();
            $table->foreignId('cash_movement_id')->constrained();
            $table->string('method');
            $table->decimal('amount', 12, 2);
            $table->timestamp('paid_at');
            $table->timestamp('refunded_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
        Schema::dropIfExists('cash_movements');
        Schema::dropIfExists('order_fruits');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('cash_registers');
    }
};
