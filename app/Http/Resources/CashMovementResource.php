<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CashMovementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'cash_register_id' => $this->cash_register_id,
            'type' => $this->type,
            'method' => $this->method,
            'kind' => $this->kind,
            'amount' => $this->amount,
            'description' => $this->description,
            'order_id' => $this->order_id,
            'reverses_id' => $this->reverses_id,
            'created_at' => $this->created_at,
        ];
    }
}
