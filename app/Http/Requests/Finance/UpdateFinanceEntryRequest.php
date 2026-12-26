<?php

namespace App\Http\Requests\Finance;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateFinanceEntryRequest extends FormRequest
{
    /**
     * El tipo no se cambia: para eso se borra y se vuelve a cargar.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $type = $this->route('financeEntry')->type->value;

        return [
            'amount' => ['sometimes', 'required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:99999999.99'],
            'category' => ['sometimes', 'required', 'string', Rule::in(config("finance.categories.{$type}"))],
            'description' => ['sometimes', 'nullable', 'string', 'max:255'],
            'date' => ['sometimes', 'required', 'date_format:Y-m-d'],
        ];
    }
}
