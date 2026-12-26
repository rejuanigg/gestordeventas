<?php

namespace App\Http\Controllers;

use App\Enums\FinanceType;
use App\Http\Requests\Finance\MonthRequest;
use App\Http\Requests\Finance\StoreFinanceEntryRequest;
use App\Http\Requests\Finance\UpdateFinanceEntryRequest;
use App\Http\Resources\FinanceEntryResource;
use App\Models\FinanceEntry;
use App\Models\User;
use App\Support\Money;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class FinanceController extends Controller
{
    public function categories(): JsonResponse
    {
        return response()->json(['data' => config('finance.categories')]);
    }

    public function index(MonthRequest $request): AnonymousResourceCollection
    {
        $start = $request->monthStart();

        $entries = FinanceEntry::with('user')
            ->whereBetween('date', [$start->toDateString(), $start->copy()->endOfMonth()->toDateString()])
            ->when($request->filled('type'), fn ($q) => $q->where('type', $request->validated('type')))
            ->when($request->filled('user_id'), fn ($q) => $q->where('user_id', $request->validated('user_id')))
            ->orderByDesc('date')->orderByDesc('id')
            ->paginate($request->integer('per_page', 50));

        return FinanceEntryResource::collection($entries);
    }

    /** Totales del mes: balance, por categoría y por persona. */
    public function summary(MonthRequest $request): JsonResponse
    {
        $start = $request->monthStart();
        $rows = FinanceEntry::whereBetween('date', [$start->toDateString(), $start->copy()->endOfMonth()->toDateString()])
            ->get(['user_id', 'type', 'amount', 'category']);

        $sum = fn ($subset) => Money::sumCents($subset->pluck('amount'));
        $income = $rows->where('type', FinanceType::Ingreso);
        $expenses = $rows->where('type', FinanceType::Gasto);

        $byCategory = $rows->groupBy(fn ($r) => $r->type->value.'|'.$r->category)
            ->map(fn ($group) => [
                'type' => $group->first()->type->value,
                'category' => $group->first()->category,
                'total' => Money::format($sum($group)),
            ])
            ->sortByDesc(fn ($c) => Money::cents($c['total']))
            ->values();

        $byUser = User::orderBy('id')->get(['id', 'name'])->map(fn (User $user) => [
            'user_id' => $user->id,
            'name' => $user->name,
            'income' => Money::format($sum($income->where('user_id', $user->id))),
            'expenses' => Money::format($sum($expenses->where('user_id', $user->id))),
        ]);

        return response()->json(['data' => [
            'month' => $start->format('Y-m'),
            'income' => Money::format($sum($income)),
            'expenses' => Money::format($sum($expenses)),
            'balance' => Money::format($sum($income) - $sum($expenses)),
            'by_category' => $byCategory,
            'by_user' => $byUser,
        ]]);
    }

    public function store(StoreFinanceEntryRequest $request): JsonResponse
    {
        $entry = $request->user()->financeEntries()->create($request->validated());

        return (new FinanceEntryResource($entry->load('user')))->response()->setStatusCode(201);
    }

    public function update(UpdateFinanceEntryRequest $request, FinanceEntry $financeEntry): FinanceEntryResource
    {
        $financeEntry->update($request->validated());

        return new FinanceEntryResource($financeEntry->load('user'));
    }

    public function destroy(FinanceEntry $financeEntry): JsonResponse
    {
        $financeEntry->delete();

        return response()->json(['message' => 'Movimiento eliminado.']);
    }
}
