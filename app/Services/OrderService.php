<?php

namespace App\Services;

use App\Enums\MovementKind;
use App\Enums\MovementType;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Exceptions\BusinessException;
use App\Models\Order;
use App\Models\OrderFruit;
use App\Models\Payment;
use App\Models\Product;
use App\Support\Money;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

class OrderService
{
    public function __construct(private CashService $cash) {}

    public function create(array $data): Order
    {
        return DB::transaction(function () use ($data) {
            $product = Product::with('fruits')->findOrFail($data['product_id']);

            if (! $product->active) {
                throw new BusinessException('El producto está desactivado y no admite pedidos nuevos.');
            }

            // Se copian precio y frutas: cambios posteriores en el producto no afectan al pedido.
            $order = Order::create([
                'customer_name' => $data['customer_name'],
                'product_id' => $product->id,
                'quantity' => $data['quantity'],
                'note' => $data['note'] ?? null,
                'unit_price' => $product->price,
                'total' => Money::multiply($product->price, $data['quantity']),
                'status' => OrderStatus::Pendiente,
                'delivery_date' => $data['delivery_date'],
                'delivery_time' => $data['delivery_time'] ?? null,
            ]);

            // Si el pedido nace ya dentro de la ventana del aviso, no se avisa de algo que acaba de cargarse.
            if ($order->reminderWindowOpen()) {
                $order->forceFill(['reminded_at' => now()])->save();
            }

            $order->fruits()->createMany(
                $product->fruits->map(fn ($fruit) => ['name' => $fruit->name, 'checked' => false, 'is_extra' => false])->all()
            );

            return $order->load(['product', 'fruits', 'payment']);
        });
    }

    public function update(Order $order, array $data): Order
    {
        return DB::transaction(function () use ($order, $data) {
            $order = $this->lockPending($order);

            if (isset($data['quantity']) && (int) $data['quantity'] !== $order->quantity) {
                if ($order->payment()->exists()) {
                    throw new BusinessException('No se puede cambiar la cantidad de un pedido ya cobrado.');
                }
                $data['total'] = Money::multiply($order->unit_price, (int) $data['quantity']);
            }

            $order->fill($data);

            // Al cambiar el horario se rearma el aviso (salvo que ya esté dentro de la ventana).
            if ($order->isDirty(['delivery_date', 'delivery_time'])) {
                $order->reminded_at = $order->reminderWindowOpen() ? now() : null;
            }

            $order->save();

            return $order->load(['product', 'fruits', 'payment']);
        });
    }

    public function addExtraFruit(Order $order, string $name): OrderFruit
    {
        return DB::transaction(function () use ($order, $name) {
            $order = $this->lockPending($order);
            $name = trim($name);

            $exists = $order->fruits()->get()->contains(
                fn ($fruit) => mb_strtolower($fruit->name) === mb_strtolower($name)
            );
            if ($exists) {
                throw new BusinessException("El pedido ya tiene la fruta «{$name}».");
            }

            return $order->fruits()->create(['name' => $name, 'checked' => false, 'is_extra' => true]);
        });
    }

    public function setFruitChecked(Order $order, OrderFruit $fruit, bool $checked): OrderFruit
    {
        return DB::transaction(function () use ($order, $fruit, $checked) {
            $this->lockPending($order);
            $fruit->update(['checked' => $checked]);

            return $fruit;
        });
    }

    public function deliver(Order $order, bool $confirm): Order
    {
        return DB::transaction(function () use ($order, $confirm) {
            $order = $this->lockPending($order);

            $missing = $order->fruits()->where('checked', false)->count();
            if ($missing > 0 && ! $confirm) {
                throw BusinessException::confirmationRequired(
                    "Quedan {$missing} fruta(s) sin tachar. Envíe confirm=true para entregar de todos modos."
                );
            }

            $order->update(['status' => OrderStatus::Entregado, 'delivered_at' => now()]);

            return $order->load(['product', 'fruits', 'payment']);
        });
    }

    /** Cancela un pedido pendiente; si ya estaba cobrado genera la devolución en la caja abierta. */
    public function cancel(Order $order): Order
    {
        return DB::transaction(function () use ($order) {
            $order = $this->lockPending($order);
            $payment = $order->payment;

            if ($payment && $payment->refunded_at === null) {
                $this->cash->currentOrFail('El pedido ya fue cobrado: abra la caja para registrar la devolución.');

                $this->cash->record(
                    MovementType::Egreso,
                    $payment->method,
                    $payment->amount,
                    "Devolución del pedido #{$order->id} ({$order->customer_name})",
                    MovementKind::Devolucion,
                    $order,
                );
                $payment->update(['refunded_at' => now()]);
            }

            $order->update(['status' => OrderStatus::Cancelado, 'cancelled_at' => now()]);

            return $order->load(['product', 'fruits', 'payment']);
        });
    }

    /** Cobra el pedido (una sola vez) y genera el ingreso en la caja abierta. */
    public function pay(Order $order, PaymentMethod $method): Order
    {
        try {
            return DB::transaction(function () use ($order, $method) {
                $order = Order::findOrFail($order->id);

                if ($order->status === OrderStatus::Cancelado) {
                    throw new BusinessException('No se puede cobrar un pedido cancelado.');
                }
                if ($order->payment()->exists()) {
                    throw new BusinessException('Este pedido ya fue cobrado.');
                }
                $this->cash->currentOrFail('No hay una caja abierta. Abra la caja para cobrar.');

                $movement = $this->cash->record(
                    MovementType::Ingreso,
                    $method,
                    $order->total,
                    "Cobro del pedido #{$order->id} ({$order->customer_name})",
                    MovementKind::Pago,
                    $order,
                );

                Payment::create([
                    'order_id' => $order->id,
                    'cash_movement_id' => $movement->id,
                    'method' => $method,
                    'amount' => $order->total,
                    'paid_at' => now(),
                ]);

                return $order->load(['product', 'fruits', 'payment']);
            });
        } catch (UniqueConstraintViolationException) {
            throw new BusinessException('Este pedido ya fue cobrado.');
        }
    }

    private function lockPending(Order $order): Order
    {
        $order = Order::lockForUpdate()->findOrFail($order->id);

        if (! $order->isPending()) {
            throw new BusinessException("El pedido está {$order->status->value} y ya no se puede modificar.");
        }

        return $order;
    }
}
