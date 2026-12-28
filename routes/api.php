<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CashMovementController;
use App\Http\Controllers\CashRegisterController;
use App\Http\Controllers\FinanceController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\PushController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/push/key', [PushController::class, 'key']);
    Route::post('/push/subscribe', [PushController::class, 'subscribe']);
    Route::post('/push/unsubscribe', [PushController::class, 'unsubscribe']);

    Route::get('/me', [AuthController::class, 'me']);

    // Productos (sin DELETE: se desactivan)
    Route::get('/products', [ProductController::class, 'index']);
    Route::post('/products', [ProductController::class, 'store']);
    Route::get('/products/{product}', [ProductController::class, 'show']);
    Route::patch('/products/{product}', [ProductController::class, 'update']);
    Route::post('/products/{product}/deactivate', [ProductController::class, 'deactivate']);
    Route::post('/products/{product}/activate', [ProductController::class, 'activate']);
    Route::get('/products/{product}/orders/pending', [ProductController::class, 'pendingOrders']);
    Route::get('/products/{product}/orders/history', [ProductController::class, 'historyOrders']);

    // Pedidos
    Route::get('/orders', [OrderController::class, 'index']);
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders/{order}', [OrderController::class, 'show']);
    Route::patch('/orders/{order}', [OrderController::class, 'update']);
    Route::post('/orders/{order}/fruits', [OrderController::class, 'addFruit']);
    Route::patch('/orders/{order}/fruits/{fruit}', [OrderController::class, 'checkFruit'])->scopeBindings();
    Route::post('/orders/{order}/deliver', [OrderController::class, 'deliver']);
    Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel']);
    Route::post('/orders/{order}/pay', [OrderController::class, 'pay']);

    // Finanzas personales (gastos e ingresos de la pareja, separados de la caja del negocio)
    Route::get('/finances/categories', [FinanceController::class, 'categories']);
    Route::get('/finances/summary', [FinanceController::class, 'summary']);
    Route::get('/finances', [FinanceController::class, 'index']);
    Route::post('/finances', [FinanceController::class, 'store']);
    Route::patch('/finances/{financeEntry}', [FinanceController::class, 'update']);
    Route::delete('/finances/{financeEntry}', [FinanceController::class, 'destroy']);

    // Caja
    Route::get('/cash-registers', [CashRegisterController::class, 'index'])->name('cash-registers.index');
    Route::post('/cash-registers', [CashRegisterController::class, 'store']);
    Route::get('/cash-registers/current', [CashRegisterController::class, 'current']);
    Route::post('/cash-registers/close', [CashRegisterController::class, 'close']);
    Route::get('/cash-registers/{cashRegister}', [CashRegisterController::class, 'show']);
    Route::get('/cash-registers/{cashRegister}/movements', [CashRegisterController::class, 'movements']);
    Route::post('/cash-movements', [CashMovementController::class, 'store']);
    Route::post('/cash-movements/{cashMovement}/reverse', [CashMovementController::class, 'reverse']);
});
