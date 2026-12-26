<?php

return [
    'name' => env('ADMIN_NAME', 'Administrador'),
    'email' => env('ADMIN_EMAIL'),
    'password' => env('ADMIN_PASSWORD'),

    // Segunda persona (pareja) para las finanzas compartidas. Opcional.
    'partner' => [
        'name' => env('PARTNER_NAME', 'Pareja'),
        'email' => env('PARTNER_EMAIL'),
        'password' => env('PARTNER_PASSWORD'),
    ],
];
