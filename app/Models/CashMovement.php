<?php

namespace App\Models;

use App\Enums\MovementKind;
use App\Enums\MovementType;
use App\Enums\PaymentMethod;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use LogicException;

/** Los movimientos son inmutables: un error se corrige con un movimiento inverso. */
class CashMovement extends Model
{
    protected $fillable = [
        'cash_register_id', 'type', 'method', 'kind', 'amount',
        'description', 'order_id', 'reverses_id',
    ];

    protected static function booted(): void
    {
        static::updating(fn () => throw new LogicException('Los movimientos de caja no se pueden modificar.'));
        static::deleting(fn () => throw new LogicException('Los movimientos de caja no se pueden eliminar.'));
    }

    protected function casts(): array
    {
        return [
            'type' => MovementType::class,
            'method' => PaymentMethod::class,
            'kind' => MovementKind::class,
            'amount' => 'decimal:2',
        ];
    }

    public function cashRegister(): BelongsTo
    {
        return $this->belongsTo(CashRegister::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function reversal(): HasOne
    {
        return $this->hasOne(self::class, 'reverses_id');
    }
}
