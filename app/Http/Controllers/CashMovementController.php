<?php

namespace App\Http\Controllers;

use App\Enums\MovementKind;
use App\Enums\MovementType;
use App\Enums\PaymentMethod;
use App\Http\Requests\Cash\ReverseCashMovementRequest;
use App\Http\Requests\Cash\StoreCashMovementRequest;
use App\Http\Resources\CashMovementResource;
use App\Models\CashMovement;
use App\Services\CashService;
use Illuminate\Http\JsonResponse;

class CashMovementController extends Controller
{
    public function __construct(private CashService $cash) {}

    /** Ingreso o egreso manual en la caja abierta. */
    public function store(StoreCashMovementRequest $request): JsonResponse
    {
        $data = $request->validated();

        $movement = $this->cash->record(
            MovementType::from($data['type']),
            PaymentMethod::from($data['method'] ?? 'efectivo'),
            $data['amount'],
            $data['description'],
            MovementKind::Manual,
        );

        return (new CashMovementResource($movement))->response()->setStatusCode(201);
    }

    public function reverse(ReverseCashMovementRequest $request, CashMovement $cashMovement): JsonResponse
    {
        $movement = $this->cash->reverse($cashMovement, $request->validated('reason'));

        return (new CashMovementResource($movement))->response()->setStatusCode(201);
    }
}
