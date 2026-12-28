# 1) Frontend (React): se compila y queda servido por Laravel en /app/
FROM node:22-alpine AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build -- --base=/app/

# 2) Dependencias PHP (sin las de desarrollo)
FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --ignore-platform-reqs

# 3) Imagen final: FrankenPHP (servidor web + PHP)
FROM dunglas/frankenphp:1-php8.5
WORKDIR /app
RUN php -m | grep -q pdo_sqlite && php -m | grep -q curl && php -m | grep -q openssl && php -m | grep -q mbstring
COPY --from=vendor /usr/bin/composer /usr/bin/composer
COPY --from=vendor /app/vendor ./vendor
COPY . .
COPY --from=frontend /frontend/dist ./public/app
RUN composer dump-autoload --no-dev --optimize --no-scripts \
    && mkdir -p storage/framework/{cache,sessions,views} storage/logs bootstrap/cache \
    && chmod +x docker/start.sh

ENV APP_ENV=production APP_DEBUG=false LOG_CHANNEL=stderr
CMD ["docker/start.sh"]
