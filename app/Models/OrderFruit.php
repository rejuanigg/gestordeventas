<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderFruit extends Model
{
    protected $fillable = ['order_id', 'name', 'checked', 'is_extra'];

    protected function casts(): array
    {
        return [
            'checked' => 'boolean',
            'is_extra' => 'boolean',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
