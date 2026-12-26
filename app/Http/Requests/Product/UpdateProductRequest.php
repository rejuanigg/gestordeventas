<?php

namespace App\Http\Requests\Product;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProductRequest extends FormRequest
{
    /** Todo es opcional: lo que no se envía queda como está. */
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'price' => ['sometimes', 'required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:99999999.99'],
            'active' => ['sometimes', 'boolean'],
            'add_fruits' => ['sometimes', 'array'],
            'add_fruits.*' => ['required', 'string', 'max:80', 'distinct:ignore_case'],
            'remove_fruits' => ['sometimes', 'array'],
            'remove_fruits.*' => ['integer'],
        ];
    }
}
