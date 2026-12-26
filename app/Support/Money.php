<?php

namespace App\Support;

/**
 * Aritmética de dinero en centavos enteros (evita errores de punto flotante).
 * En base de datos el dinero siempre es DECIMAL; aquí solo se opera.
 */
final class Money
{
    public static function cents(string|int|float|null $amount): int
    {
        return (int) round(((float) $amount) * 100);
    }

    public static function format(int $cents): string
    {
        $sign = $cents < 0 ? '-' : '';

        return $sign.intdiv(abs($cents), 100).'.'.str_pad((string) (abs($cents) % 100), 2, '0', STR_PAD_LEFT);
    }

    public static function multiply(string|int|float $amount, int $quantity): string
    {
        return self::format(self::cents($amount) * $quantity);
    }

    /** @param iterable<string|int|float|null> $amounts */
    public static function sumCents(iterable $amounts): int
    {
        $total = 0;
        foreach ($amounts as $amount) {
            $total += self::cents($amount);
        }

        return $total;
    }
}
