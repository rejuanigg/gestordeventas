<?php

namespace App\Http\Requests\Order;

use Illuminate\Foundation\Http\FormRequest;

class CheckFruitRequest extends FormRequest
{
    public function rules(): array
    {
        return ['checked' => ['required', 'boolean']];
    }
}
