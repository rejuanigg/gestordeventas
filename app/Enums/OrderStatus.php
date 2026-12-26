<?php

namespace App\Enums;

enum OrderStatus: string
{
    case Pendiente = 'pendiente';
    case Entregado = 'entregado';
    case Cancelado = 'cancelado';
}
