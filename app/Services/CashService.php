<?php

namespace App\Services;

use App\Enums\MovementKind;
use App\Enums\MovementType;
use App\Enums\PaymentMethod;
use App\Exceptions\BusinessException;
use App\Models\CashMovement;
use App\Models\CashRegister;
use App\Models\Order;
use App\Support\Money;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

class CashService
{
    public function current(): ?CashRegister
    {
        return CashRegister::whereNull('closed_at')->first();
    }

    public function currentOrFail(string $message = 'No hay una caja abierta.'): CashRegister
    {
        return $this->current() ?? throw new BusinessException($message);
    }

    public function open(string $openingAmount): CashRegister
    {
        $message = 'Ya hay una caja abierta. Ciérrela antes de abrir otra.';

        try {
            return DB::transaction(function () use ($openingAmount, $message) {
                if ($this->current()) {
                    throw new BusinessException($message);
                }

                return CashRegister::create([
                    'opening_amount' => $openingAmount,
                    'opened_at' => now(),
                    'is_open' => true,
                ]);
            });
        } catch (UniqueConstraintViolationException) {
            throw new BusinessException($message);
        }
    }

    public function close(string $countedCash): CashRegister
    {
        return DB::transaction(function () use ($countedCash) {
            $register = $this->currentOrFail('No hay una caja abierta para cerrar.');
            $summary = $this->summary($register);

            $register->update([
                'closed_at' => now(),
                'is_open' => null,
                'counted_cash' => $countedCash,
                'expected_cash' => $summary['expected_cash'],
                'difference' => Money::format(Money::cents($countedCash) - Money::cents($summary['expected_cash'])),
                'transfers_total' => $summary['transfers_net'],
            ]);

            return $register->refresh();
        });
    }

    /**
     * Totales de una caja: efectivo esperado = inicial + ingresos en efectivo - egresos en efectivo.
     * Las transferencias se informan aparte y no afectan al efectivo esperado.
     *
     * @return array<string, string>
     */
    public function summary(CashRegister $register): array
    {
        $rows = $register->movements()->get(['type', 'method', 'amount']);

        $sum = fn (MovementType $type, PaymentMethod $method) => Money::sumCents(
            $rows->filter(fn ($m) => $m->type === $type && $m->method === $method)->pluck('amount')
        );

        $cashIn = $sum(MovementType::Ingreso, PaymentMethod::Efectivo);
        $cashOut = $sum(MovementType::Egreso, PaymentMethod::Efectivo);
        $transfersIn = $sum(MovementType::Ingreso, PaymentMethod::Transferencia);
        $transfersOut = $sum(MovementType::Egreso, PaymentMethod::Transferencia);

        return [
            'opening_amount' => Money::format(Money::cents($register->opening_amount)),
            'cash_in' => Money::format($cashIn),
            'cash_out' => Money::format($cashOut),
            'expected_cash' => Money::format(Money::cents($register->opening_amount) + $cashIn - $cashOut),
            'transfers_in' => Money::format($transfersIn),
            'transfers_out' => Money::format($transfersOut),
            'transfers_net' => Money::format($transfersIn - $transfersOut),
        ];
    }

    /** Registra un movimiento en la caja abierta. */
    public function record(
        MovementType $type,
        PaymentMethod $method,
        string $amount,
        string $description,
        MovementKind $kind = MovementKind::Manual,
        ?Order $order = null,
        ?CashMovement $reverses = null,
    ): CashMovement {
        return DB::transaction(function () use ($type, $method, $amount, $description, $kind, $order, $reverses) {
            $register = $this->currentOrFail('No hay una caja abierta. Abra la caja para registrar movimientos.');

            return $register->movements()->create([
                'type' => $type,
                'method' => $method,
                'kind' => $kind,
                'amount' => $amount,
                'description' => $description,
                'order_id' => $order?->id,
                'reverses_id' => $reverses?->id,
            ]);
        });
    }

    /** Corrige un movimiento con otro inverso (el original no se toca). */
    public function reverse(CashMovement $movement, ?string $reason = null): CashMovement
    {
        try {
            return DB::transaction(function () use ($movement, $reason) {
                if ($movement->kind === MovementKind::Reverso) {
                    throw new BusinessException('No se puede revertir un reverso. Registre un nuevo movimiento.');
                }
                if ($movement->order_id !== null) {
                    throw new BusinessException('Los movimientos de un pedido se corrigen cancelando el pedido.');
                }
                if ($movement->reversal()->exists()) {
                    throw new BusinessException('Este movimiento ya fue revertido.');
                }

                $description = 'Reverso del movimiento #'.$movement->id.($reason ? ': '.$reason : '');

                return $this->record(
                    $movement->type->inverse(),
                    $movement->method,
                    $movement->amount,
                    $description,
                    MovementKind::Reverso,
                    reverses: $movement,
                );
            });
        } catch (UniqueConstraintViolationException) {
            throw new BusinessException('Este movimiento ya fue revertido.');
        }
    }
}
