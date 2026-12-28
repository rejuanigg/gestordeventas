<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'customer_name' => $this->customer_name,
            'product' => $this->whenLoaded('product', fn () => [
                'id' => $this->product->id,
                'name' => $this->product->name,
            ]),
            'quantity' => $this->quantity,
            'note' => $this->note,
            'unit_price' => $this->unit_price,
            'total' => $this->total,
            'status' => $this->status,
            'delivery_date' => $this->delivery_date?->format('Y-m-d'),
            'delivery_time' => $this->delivery_time,
            'delivered_at' => $this->delivered_at,
            'cancelled_at' => $this->cancelled_at,
            'fruits' => OrderFruitResource::collection($this->whenLoaded('fruits')),
            'pending_fruits' => $this->whenLoaded('fruits', fn () => $this->fruits->where('checked', false)->count()),
            'payment' => new PaymentResource($this->whenLoaded('payment')),
            'paid' => $this->when($this->relationLoaded('payment'), fn () => $this->payment !== null && $this->payment->refunded_at === null),
            'created_at' => $this->created_at,
        ];
    }
}
