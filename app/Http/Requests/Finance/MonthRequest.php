<?php

namespace App\Http\Requests\Finance;

use App\Enums\FinanceType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MonthRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'month' => ['nullable', 'date_format:Y-m'],
            'type' => ['nullable', Rule::enum(FinanceType::class)],
            'user_id' => ['nullable', 'integer'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:200'],
        ];
    }

    /** Primer día del mes pedido (por defecto, el mes actual). */
    public function monthStart(): \Illuminate\Support\Carbon
    {
        return \Illuminate\Support\Carbon::createFromFormat('Y-m-d', ($this->validated('month') ?? now()->format('Y-m')).'-01')->startOfDay();
    }
}
