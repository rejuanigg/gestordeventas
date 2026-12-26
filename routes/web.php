<?php

use Illuminate\Support\Facades\Route;

// La app para celular (frontend compilado) se sirve desde public/app.
Route::get('/', function () {
    $index = public_path('app/index.html');
    abort_unless(is_file($index), 404);

    return response()->file($index);
});
