<?php

namespace App\Http\Requests\Order;

use Illuminate\Foundation\Http\FormRequest;

class DeliverOrderRequest extends FormRequest
{
    public function rules(): array
    {
        return ['confirm' => ['sometimes', 'boolean']];
    }
}
