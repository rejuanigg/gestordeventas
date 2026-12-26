<?php

namespace App\Enums;

enum MovementType: string
{
    case Ingreso = 'ingreso';
    case Egreso = 'egreso';

    public function inverse(): self
    {
        return $this === self::Ingreso ? self::Egreso : self::Ingreso;
    }
}
