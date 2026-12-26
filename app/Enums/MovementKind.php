<?php

namespace App\Enums;

enum MovementKind: string
{
    case Manual = 'manual';
    case Pago = 'pago';
    case Devolucion = 'devolucion';
    case Reverso = 'reverso';
}
