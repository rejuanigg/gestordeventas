<?php

namespace App\Http\Requests\Cash;

use Illuminate\Foundation\Http\FormRequest;

class OpenCashRegisterRequest extends FormRequest
{
    public function rules(): array
    {
        return ['opening_amount' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:99999999.99']];
    }
}
