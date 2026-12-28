<?php

namespace App\Models;

use App\Enums\OrderStatus;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    protected $fillable = [
        'customer_name', 'product_id', 'quantity', 'note', 'unit_price', 'total',
        'status', 'delivery_date', 'delivery_time', 'delivered_at', 'cancelled_at',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'unit_price' => 'decimal:2',
            'total' => 'decimal:2',
            'status' => OrderStatus::class,
            'delivery_date' => 'date:Y-m-d',
            'delivered_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'reminded_at' => 'datetime',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function fruits(): HasMany
    {
        return $this->hasMany(OrderFruit::class)->orderBy('id');
    }

    public function payment(): HasOne
    {
        return $this->hasOne(Payment::class);
    }

    /** Momento exacto de entrega (hora del negocio), o null si el pedido no tiene horario. */
    public function deliversAt(): ?CarbonImmutable
    {
        if ($this->delivery_time === null || $this->delivery_date === null) {
            return null;
        }

        return CarbonImmutable::parse(
            $this->delivery_date->format('Y-m-d').' '.$this->delivery_time,
            config('orders.timezone'),
        );
    }

    /** Si ya estamos dentro de la ventana del aviso (o más allá), no tiene sentido avisar después. */
    public function reminderWindowOpen(): bool
    {
        $at = $this->deliversAt();

        return $at !== null && now()->greaterThanOrEqualTo($at->subMinutes(config('orders.reminder_minutes')));
    }

    public function isPending(): bool
    {
        return $this->status === OrderStatus::Pendiente;
    }
}
