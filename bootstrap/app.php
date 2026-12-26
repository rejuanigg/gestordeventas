<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Detrás del proxy de Railway (HTTPS).
        $middleware->trustProxies(at: '*');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->render(fn (AuthenticationException $e, Request $r) => response()->json(['message' => 'No autenticado. Inicie sesión para continuar.'], 401));
        $exceptions->render(fn (NotFoundHttpException $e, Request $r) => response()->json(['message' => 'El recurso solicitado no existe.'], 404));
        $exceptions->render(fn (MethodNotAllowedHttpException $e, Request $r) => response()->json(['message' => 'Método no permitido.'], 405));
        $exceptions->render(fn (TooManyRequestsHttpException $e, Request $r) => response()->json(['message' => 'Demasiados intentos. Intente nuevamente en unos minutos.'], 429));
    })->create();
