<?php

namespace App\Http\Requests\Cash;

use Illuminate\Foundation\Http\FormRequest;

class CloseCashRegisterRequest extends FormRequest
{
    public function rules(): array
    {
        return ['counted_cash' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:99999999.99']];
    }
}
