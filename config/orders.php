<?php

return [

    /*
    | Zona horaria del negocio: se usa para interpretar la hora de entrega
    | de los pedidos (el servidor trabaja en UTC).
    */
    'timezone' => env('BUSINESS_TIMEZONE', 'America/Argentina/Buenos_Aires'),

    /* Minutos antes de la hora de entrega en que se envía el aviso. */
    'reminder_minutes' => (int) env('ORDER_REMINDER_MINUTES', 30),

    /* Si el aviso se retrasó más que esto (minutos tras la hora de entrega), ya no se envía. */
    'reminder_grace_minutes' => 60,

    'vapid' => [
        'subject' => env('VAPID_SUBJECT') ?: env('APP_URL', 'http://localhost'),
        'public_key' => env('VAPID_PUBLIC_KEY'),
        'private_key' => env('VAPID_PRIVATE_KEY'),
    ],

];
