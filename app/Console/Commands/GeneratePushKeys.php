<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Minishlink\WebPush\VAPID;

class GeneratePushKeys extends Command
{
    protected $signature = 'push:generate-keys';

    protected $description = 'Genera las claves VAPID para las notificaciones push (no modifica el .env)';

    public function handle(): int
    {
        $keys = VAPID::createVapidKeys();

        $this->line("VAPID_PUBLIC_KEY={$keys['publicKey']}");
        $this->line("VAPID_PRIVATE_KEY={$keys['privateKey']}");
        $this->newLine();
        $this->comment('Copialas al .env y a las variables de Railway. La clave privada es secreta.');

        return self::SUCCESS;
    }
}
