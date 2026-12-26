<?php

namespace App\Http\Requests\Order;

use Illuminate\Foundation\Http\FormRequest;

class AddFruitRequest extends FormRequest
{
    public function rules(): array
    {
        return ['name' => ['required', 'string', 'max:80']];
    }
}
