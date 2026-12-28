<?php

namespace App\Http\Requests\Order;

use Illuminate\Foundation\Http\FormRequest;

class UpdateOrderRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'customer_name' => ['sometimes', 'required', 'string', 'max:120'],
            'quantity' => ['sometimes', 'required', 'integer', 'min:1', 'max:1000'],
            'note' => ['sometimes', 'nullable', 'string', 'max:500'],
            'delivery_date' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'delivery_time' => ['sometimes', 'nullable', 'date_format:H:i'],
        ];
    }
}
