# Ensaladas de Fruta — API (backend)

API REST en JSON hecha con **Laravel 13**, **SQLite** y **Sanctum** para gestionar productos (tipos de ensalada), pedidos con checklist de frutas y caja. No incluye frontend, stock ni facturación.

## Instalación

Requisitos: PHP ≥ 8.3 con las extensiones `pdo_sqlite` y `sqlite3` habilitadas, y Composer.

```bash
composer install
cp .env.example .env          # si todavía no existe
php artisan key:generate
touch database/database.sqlite
# Edite en .env los datos del único usuario:
#   ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD
php artisan migrate --seed    # crea tablas y el usuario del .env
php artisan serve             # http://127.0.0.1:8000
```

- El seeder deja **un solo usuario**. Si lo vuelve a ejecutar, actualiza ese usuario con los datos actuales del `.env`.
- No existe registro público.
- Pruebas: `php artisan test` (usa SQLite en memoria).

> En Arch/Omarchy: `sudo pacman -S php-sqlite` y descomentar `extension=pdo_sqlite` y `extension=sqlite3` en `/etc/php/php.ini`.

## Frontend

El frontend para celular está en `frontend/` (ver `frontend/README.md`). Para permitir otros orígenes, ajustar `CORS_ALLOWED_ORIGINS` en `.env`.

## Despliegue en Railway

Un solo servicio (Dockerfile): Laravel sirve la API en `/api` y la app para celular en `/`.

1. Subir el proyecto a un repositorio de GitHub.
2. En Railway: *New Project → Deploy from GitHub repo*.
3. En el servicio, agregar un **Volume** montado en `/data` (sin esto la base SQLite se pierde en cada deploy).
4. Variables (*Variables*): `APP_KEY` (`php artisan key:generate --show`), `APP_URL` (la URL pública), `DB_DATABASE=/data/database.sqlite`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` y, opcional, `PARTNER_NAME`, `PARTNER_EMAIL`, `PARTNER_PASSWORD`.
5. *Settings → Networking → Generate Domain* y abrir esa URL en el celular.

Cada arranque migra la base y actualiza los usuarios con las variables, así que para cambiar una contraseña se cambia la variable y se redeploya.

## Convenciones

- Todas las rutas empiezan con `/api`. Enviar siempre `Accept: application/json`.
- Autenticación: `Authorization: Bearer <token>` (obtenido en `/api/login`).
- Dinero: se guarda como `DECIMAL` y se devuelve como **string** con 2 decimales (`"2500.00"`). Enviar números con hasta 2 decimales.
- Fechas de entrega: `YYYY-MM-DD`. Fechas/horas de sistema: ISO 8601 (UTC).
- Errores en español:
  - Validación → `422` con `{"message": "...", "errors": {"campo": ["..."]}}`
  - Regla de negocio → `422` con `{"message": "..."}`
  - Requiere confirmación → `409` con `{"message": "...", "requires_confirmation": true}`
  - `401` sin sesión, `404` no existe.
- Listados paginados: `?page=` y `?per_page=`; devuelven `data`, `links` y `meta`.

## Endpoints

### Autenticación

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/login` | Devuelve el token |
| POST | `/api/logout` | Revoca el token actual |
| GET | `/api/me` | Usuario autenticado |

```bash
curl -X POST localhost:8000/api/login -H 'Accept: application/json' -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"cambiar-esta-clave"}'
# {"token":"1|abc...","user":{"id":1,"name":"Administrador","email":"admin@example.com"}}
```

En los ejemplos siguientes: `H='-H "Authorization: Bearer $TOKEN" -H "Accept: application/json" -H "Content-Type: application/json"'`.

### Productos

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/products?active=1` | Lista (el filtro `active` es opcional) |
| POST | `/api/products` | Crea el producto con sus frutas |
| GET | `/api/products/{id}` | Detalle |
| PATCH | `/api/products/{id}` | Edita datos y/o agrega/quita frutas |
| POST | `/api/products/{id}/deactivate` | Desactiva (los productos **no se borran**) |
| POST | `/api/products/{id}/activate` | Reactiva |
| GET | `/api/products/{id}/orders/pending` | Pedidos actuales (pendientes) |
| GET | `/api/products/{id}/orders/history` | Histórico (entregados y cancelados) |

Crear:
```json
POST /api/products
{"name": "Tropical", "price": "3000.50", "fruits": ["Mango", "Ananá", "Kiwi"]}
```
Editar (todo opcional; lo que no se envía queda igual). `remove_fruits` recibe **ids** de fruta del producto:
```json
PATCH /api/products/1
{"price": "3200", "add_fruits": ["Frutilla"], "remove_fruits": [3]}
```
Pedidos del producto, con paginación y filtro por fecha de entrega (`from`/`to`); en el histórico también `status=entregado|cancelado`:
```
GET /api/products/1/orders/history?from=2026-12-01&to=2026-12-31&status=entregado&per_page=10&page=1
```
Un producto desactivado no admite pedidos nuevos, pero conserva el historial.

### Pedidos

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/orders` | Lista. Filtros: `status`, `product_id`, `customer`, `from`, `to`, `per_page` |
| POST | `/api/orders` | Crea (copia precio y frutas del producto) |
| GET | `/api/orders/{id}` | Detalle con checklist y pago |
| PATCH | `/api/orders/{id}` | Edita `customer_name`, `quantity`, `note`, `delivery_date` (solo pendiente) |
| POST | `/api/orders/{id}/fruits` | Agrega una fruta extra (sin tachar) |
| PATCH | `/api/orders/{id}/fruits/{fruitId}` | Tacha (`checked: true`) o destacha (`false`) |
| POST | `/api/orders/{id}/deliver` | Marca entregado (guarda fecha y hora) |
| POST | `/api/orders/{id}/cancel` | Cancela |
| POST | `/api/orders/{id}/pay` | Cobra (ver Caja) |

```json
POST /api/orders
{"customer_name": "Ana", "product_id": 1, "quantity": 2, "note": "Sin azúcar", "delivery_date": "2026-12-30"}
```
```json
{"data": {"id": 1, "customer_name": "Ana", "product": {"id": 1, "name": "Tropical"}, "quantity": 2,
  "unit_price": "3000.50", "total": "6001.00", "status": "pendiente", "delivery_date": "2026-12-30",
  "delivered_at": null, "pending_fruits": 3, "paid": false, "payment": null,
  "fruits": [{"id": 1, "name": "Mango", "checked": false, "is_extra": false}]}}
```

Reglas:
- El **checklist es uno por pedido**, sin importar la cantidad. Total = precio copiado × cantidad.
- Cambiar frutas o precio del producto **no afecta** pedidos ya creados.
- Entregar con frutas sin tachar devuelve `409`; repetir con `{"confirm": true}` para entregar igual:
  ```json
  POST /api/orders/1/deliver
  {"confirm": true}
  ```
- Pedidos **entregados o cancelados no se editan** (ni datos, ni checklist, ni extras).
- No se puede cambiar la cantidad de un pedido ya cobrado.
- Cancelar un pedido **ya cobrado** genera automáticamente un egreso de devolución (mismo medio) en la caja abierta; si no hay caja abierta, la cancelación se rechaza.

### Horario de entrega y avisos push

Los pedidos tienen un `delivery_time` opcional (`HH:MM`, hora del negocio) junto a `delivery_date`. Si lo tienen, el servidor avisa por notificación push a los dispositivos suscritos `ORDER_REMINDER_MINUTES` (30) minutos antes. Cada pedido avisa una sola vez; cambiar el horario rearma el aviso, y un pedido cargado ya dentro de la ventana no avisa.

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/push/key` | Clave pública VAPID (`enabled` es false si el servidor no tiene claves) |
| POST | `/api/push/subscribe` | Suscribe el dispositivo (`endpoint` y `keys.p256dh`/`keys.auth` de `PushSubscription.toJSON()`) |
| POST | `/api/push/unsubscribe` | Quita el dispositivo (`endpoint`) |

Puesta en marcha: `php artisan push:generate-keys` y copiar `VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY` al `.env` y a las variables de Railway. `BUSINESS_TIMEZONE` (por defecto Buenos Aires) define cómo se interpreta la hora. El aviso lo envía `php artisan orders:send-reminders`, programado cada minuto; `docker/start.sh` deja corriendo `schedule:work` junto al servidor (en local: `php artisan schedule:work`). Cada persona activa los avisos en su celular desde **Caja → Avisos de pedidos**. En iPhone hace falta iOS 16.4+ y la app agregada a la pantalla de inicio.

### Finanzas personales (gastos e ingresos de la pareja)

Sección aparte de la caja del negocio: no la afecta ni se mezcla con ella. Ambas personas ven todos los movimientos y cada uno queda a nombre de quien lo cargó.

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/finances/categories` | Categorías por tipo |
| GET | `/api/finances/summary?period=semana&date=2026-12-28` | Balance, ingresos, gastos, por categoría, por persona y por día |
| GET | `/api/finances?period=dia&date=2026-12-28&type=gasto&user_id=2` | Movimientos del período (paginado; filtros opcionales) |
| POST | `/api/finances` | Registra un gasto o ingreso |
| PATCH | `/api/finances/{id}` | Edita monto, categoría, descripción o fecha |
| DELETE | `/api/finances/{id}` | Elimina (a diferencia de la caja, acá sí se puede) |

`period` puede ser `dia`, `semana` (de lunes a domingo) o `mes` (por defecto), y `date` es cualquier fecha dentro del período (por defecto, hoy). `month=2026-12` sigue funcionando. En el resumen, `user_id` filtra los totales a una persona, pero `by_user` siempre trae a las dos.

```json
POST /api/finances
{"type": "gasto", "amount": "1500.50", "category": "Comida", "description": "Supermercado", "date": "2026-12-26"}
```
Categorías de gasto: Comida, Casa, Servicios, Transporte, Salud, Ocio, Ropa, Otros. De ingreso: Sueldo, Negocio, Otros (se cambian en `config/finance.php`).

Para que la pareja tenga su propio acceso, completar en `.env` `PARTNER_NAME`, `PARTNER_EMAIL` y `PARTNER_PASSWORD` y correr `php artisan db:seed`.

### Caja

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/cash-registers` | Abre la caja con `opening_amount` (solo una abierta a la vez) |
| GET | `/api/cash-registers/current` | Caja abierta con su resumen (404 si no hay) |
| POST | `/api/cash-registers/close` | Cierra con `counted_cash` |
| GET | `/api/cash-registers` | Historial de cajas (paginado) |
| GET | `/api/cash-registers/{id}` | Detalle y resumen |
| GET | `/api/cash-registers/{id}/movements` | Movimientos de esa caja (paginado) |
| POST | `/api/cash-movements` | Ingreso/egreso manual en la caja abierta |
| POST | `/api/cash-movements/{id}/reverse` | Corrige con un movimiento inverso |
| POST | `/api/orders/{id}/pay` | Cobra un pedido |

```json
POST /api/cash-registers
{"opening_amount": "1000.00"}
```
Cobro (`method`: `efectivo` o `transferencia`). Genera un ingreso en la caja abierta; no se puede cobrar dos veces ni sin caja abierta. Se puede cobrar antes o después de entregar (no a un pedido cancelado):
```json
POST /api/orders/1/pay
{"method": "efectivo"}
```
Movimiento manual (`type`: `ingreso` o `egreso`; `method` opcional, por defecto `efectivo`):
```json
POST /api/cash-movements
{"type": "egreso", "amount": "700.25", "description": "Compra de fruta"}
```
Cierre:
```json
POST /api/cash-registers/close
{"counted_cash": "2890.00"}
```
```json
{"data": {"id": 1, "status": "cerrada", "opening_amount": "1000.00", "counted_cash": "2890.00",
  "expected_cash": "2899.75", "difference": "-9.75", "transfers_total": "5000.00",
  "summary": {"cash_in": "2600.00", "cash_out": "700.25", "transfers_in": "5000.00", "transfers_out": "0.00", "...": "..."}}}
```
- `expected_cash = inicial + ingresos en efectivo − egresos en efectivo`.
- `difference = counted_cash − expected_cash` (negativo = falta efectivo).
- Las transferencias no entran en el efectivo y se informan aparte (`transfers_total` = ingresos − egresos por transferencia).
- Los movimientos **no se editan ni se borran** (no hay rutas, y el modelo lo impide). Un error se corrige con `POST /api/cash-movements/{id}/reverse` (opcional `{"reason": "..."}`), que crea el movimiento inverso en la caja abierta; solo se puede revertir una vez y no se revierten los reversos. Los movimientos de un pedido (cobro/devolución) se corrigen cancelando el pedido.
- Cobros, cancelaciones con devolución, aperturas y cierres se ejecutan dentro de transacciones.

## Estructura

- `app/Models`: Product, ProductFruit, Order, OrderFruit, Payment, CashRegister, CashMovement.
- `app/Services`: `OrderService` y `CashService` (reglas de negocio y transacciones).
- `app/Http/Requests`, `app/Http/Resources`, `app/Http/Controllers`.
- `app/Support/Money.php`: aritmética en centavos enteros (sin floats).
- `lang/es`: mensajes de validación y autenticación en español.
- `tests/Feature`: pruebas de autenticación, productos, pedidos y caja.
