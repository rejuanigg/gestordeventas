<?php

namespace App\Http\Controllers;

use App\Http\Requests\Cash\CloseCashRegisterRequest;
use App\Http\Requests\Cash\OpenCashRegisterRequest;
use App\Http\Resources\CashMovementResource;
use App\Http\Resources\CashRegisterResource;
use App\Models\CashRegister;
use App\Services\CashService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CashRegisterController extends Controller
{
    public function __construct(private CashService $cash) {}

    /** Historial de cajas (más recientes primero). */
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate(['per_page' => ['nullable', 'integer', 'min:1', 'max:100']]);

        return CashRegisterResource::collection(
            CashRegister::orderByDesc('id')->paginate($request->integer('per_page', 15))
        );
    }

    public function current(): CashRegisterResource|JsonResponse
    {
        $register = $this->cash->current();

        return $register
            ? new CashRegisterResource($register)
            : response()->json(['message' => 'No hay una caja abierta.'], 404);
    }

    public function store(OpenCashRegisterRequest $request): JsonResponse
    {
        $register = $this->cash->open($request->validated('opening_amount'));

        return (new CashRegisterResource($register))->response()->setStatusCode(201);
    }

    public function close(CloseCashRegisterRequest $request): CashRegisterResource
    {
        return new CashRegisterResource($this->cash->close($request->validated('counted_cash')));
    }

    public function show(CashRegister $cashRegister): CashRegisterResource
    {
        return new CashRegisterResource($cashRegister);
    }

    public function movements(Request $request, CashRegister $cashRegister): AnonymousResourceCollection
    {
        $request->validate(['per_page' => ['nullable', 'integer', 'min:1', 'max:200']]);

        return CashMovementResource::collection(
            $cashRegister->movements()->reorder('id', 'desc')->paginate($request->integer('per_page', 50))
        );
    }
}
