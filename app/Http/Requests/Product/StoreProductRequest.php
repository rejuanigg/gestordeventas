<?php

namespace App\Http\Requests\Product;

use Illuminate\Foundation\Http\FormRequest;

class StoreProductRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'price' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:99999999.99'],
            'active' => ['sometimes', 'boolean'],
            'fruits' => ['present', 'array'],
            'fruits.*' => ['required', 'string', 'max:80', 'distinct:ignore_case'],
        ];
    }
}
