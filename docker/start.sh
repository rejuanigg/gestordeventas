#!/bin/sh
set -e

# Railway define PORT; FrankenPHP escucha en ese puerto.
export SERVER_NAME=":${PORT:-8080}"

# La base SQLite vive en el volumen (DB_DATABASE=/data/database.sqlite).
DB_FILE="${DB_DATABASE:-/app/database/database.sqlite}"
mkdir -p "$(dirname "$DB_FILE")"
touch "$DB_FILE"

php artisan migrate --force --no-interaction
php artisan db:seed --force --no-interaction   # crea/actualiza los usuarios del .env
php artisan config:cache
php artisan route:cache

# Programador de tareas (avisos de pedidos cada minuto) junto al servidor; si se cae, se reinicia.
( while true; do php artisan schedule:work --no-interaction; sleep 5; done ) &

exec frankenphp run --config /etc/frankenphp/Caddyfile --adapter caddyfile
