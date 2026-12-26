<?php

namespace App\Http\Resources;

use App\Services\CashService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CashRegisterResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->isOpen() ? 'abierta' : 'cerrada',
            'opening_amount' => $this->opening_amount,
            'opened_at' => $this->opened_at,
            'closed_at' => $this->closed_at,
            'counted_cash' => $this->counted_cash,
            'expected_cash' => $this->expected_cash,
            'difference' => $this->difference,
            'transfers_total' => $this->transfers_total,
            'summary' => $this->when(
                ! $request->routeIs('cash-registers.index'),
                fn () => app(CashService::class)->summary($this->resource)
            ),
        ];
    }
}
