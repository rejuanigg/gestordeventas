<?php

namespace App\Http\Requests\Finance;

use App\Enums\FinanceType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class PeriodRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'period' => ['nullable', Rule::in(['dia', 'semana', 'mes'])],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'month' => ['nullable', 'date_format:Y-m'],
            'type' => ['nullable', Rule::enum(FinanceType::class)],
            'user_id' => ['nullable', 'integer'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:200'],
        ];
    }

    /** Período pedido: "dia", "semana" (lunes a domingo) o "mes". Con `month` solo, es el mes. */
    public function period(): string
    {
        return $this->validated('period') ?? 'mes';
    }

    /**
     * Primer y último día del período que contiene la fecha pedida (por defecto, hoy).
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    public function range(): array
    {
        $reference = (match (true) {
            $this->filled('date') => Carbon::createFromFormat('Y-m-d', $this->validated('date')),
            $this->filled('month') => Carbon::createFromFormat('Y-m-d', $this->validated('month').'-01'),
            default => now(),
        })->startOfDay();

        return match ($this->period()) {
            'dia' => [$reference->copy(), $reference->copy()],
            'semana' => [$reference->copy()->startOfWeek(), $reference->copy()->endOfWeek()->startOfDay()],
            default => [$reference->copy()->startOfMonth(), $reference->copy()->endOfMonth()->startOfDay()],
        };
    }
}
