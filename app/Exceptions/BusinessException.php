<?php

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;

/** Regla de negocio incumplida. Se devuelve como JSON con un mensaje en español. */
class BusinessException extends Exception
{
    public function __construct(string $message, protected int $status = 422, protected array $extra = [])
    {
        parent::__construct($message);
    }

    public static function confirmationRequired(string $message): self
    {
        return new self($message, 409, ['requires_confirmation' => true]);
    }

    public function render(): JsonResponse
    {
        return response()->json(['message' => $this->getMessage()] + $this->extra, $this->status);
    }
}
