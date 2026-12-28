<?php

use Illuminate\Support\Facades\Route;

// La app para celular (frontend compilado) se sirve desde public/app.
Route::get('/', function () {
    $index = public_path('app/index.html');
    abort_unless(is_file($index), 404);

    return response()->file($index);
});

// El service worker tiene que estar en la raíz para controlar toda la app.
Route::get('/sw.js', function () {
    $file = public_path('app/sw.js');
    abort_unless(is_file($file), 404);

    return response()->file($file, [
        'Content-Type' => 'application/javascript',
        'Cache-Control' => 'no-cache',
    ]);
});
