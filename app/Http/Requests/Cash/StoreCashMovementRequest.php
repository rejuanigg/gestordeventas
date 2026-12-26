<?php

namespace App\Http\Requests\Cash;

use App\Enums\MovementType;
use App\Enums\PaymentMethod;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCashMovementRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'type' => ['required', Rule::enum(MovementType::class)],
            'method' => ['sometimes', Rule::enum(PaymentMethod::class)],
            'amount' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:99999999.99'],
            'description' => ['required', 'string', 'max:255'],
        ];
    }
}
