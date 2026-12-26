# Ensaladas de Fruta — frontend

App para celular (390 × 844) conectada a la API de Laravel. React + Vite + Tailwind CSS 4, tipografía Figtree.

## Uso en desarrollo
1. Backend (en la carpeta raíz): `php artisan serve` (puerto 8000).
2. Frontend:
```bash
cd frontend
npm install
npm run dev      # http://localhost:5173 (abrir en modo celular del navegador)
```
Vite reenvía `/api` a `http://127.0.0.1:8000`, así que no hace falta configurar nada más.
Ingresá con el correo y la contraseña de `ADMIN_EMAIL` / `ADMIN_PASSWORD` del `.env` del backend.

## Producción
- `VITE_API_URL=https://api.midominio.com npm run build` y servir `dist/`.
- En el backend, agregar el origen del frontend a `CORS_ALLOWED_ORIGINS` en `.env`.

## Estructura
- `src/api.js`: cliente de la API (token Bearer en `localStorage`; un 401 cierra la sesión).
- `src/format.js`: dinero, fechas y adaptadores API → pantalla.
- `src/App.jsx`: carga de datos y acciones. Los errores del servidor se muestran en el aviso.
- `src/components`, `src/screens`: componentes visuales y pantallas.
