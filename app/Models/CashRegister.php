<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CashRegister extends Model
{
    protected $fillable = [
        'opening_amount', 'opened_at', 'closed_at', 'is_open',
        'counted_cash', 'expected_cash', 'difference', 'transfers_total',
    ];

    protected function casts(): array
    {
        return [
            'opening_amount' => 'decimal:2',
            'counted_cash' => 'decimal:2',
            'expected_cash' => 'decimal:2',
            'difference' => 'decimal:2',
            'transfers_total' => 'decimal:2',
            'is_open' => 'boolean',
            'opened_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    public function movements(): HasMany
    {
        return $this->hasMany(CashMovement::class)->orderBy('id');
    }

    public function isOpen(): bool
    {
        return $this->closed_at === null;
    }
}
