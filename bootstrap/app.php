<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

$app = Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            \App\Http\Middleware\HandleInertiaRequests::class,
            \Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->redirectGuestsTo(function (Request $request): string {
            if ($request->routeIs('kiosk.*') || str_starts_with($request->path(), 'kiosk')) {
                return route('kiosk.login');
            }

            if ($request->routeIs('system.*') || str_starts_with($request->path(), 'system')) {
                return route('system.login');
            }

            return route('student.login');
        });

        //
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (HttpExceptionInterface $exception, Request $request) {
            if ($exception->getStatusCode() !== 403 || $request->expectsJson()) {
                return null;
            }

            return Inertia::render('Errors/Forbidden', [
                'message' => 'You do not have permission to access this page.',
            ])->toResponse($request)->setStatusCode(403);
        });
    })->create();

$projectPublicPath = dirname(__DIR__).'/public';
$publicHtmlPath = dirname(__DIR__, 2).'/public_html';
$projectManifestPath = $projectPublicPath.'/build/manifest.json';
$publicHtmlManifestPath = $publicHtmlPath.'/build/manifest.json';

$shouldUsePublicHtmlPath = is_dir($publicHtmlPath) && (
    ! is_dir($projectPublicPath)
    || (! file_exists($projectManifestPath) && file_exists($publicHtmlManifestPath))
);

if ($shouldUsePublicHtmlPath) {
    $app->usePublicPath($publicHtmlPath);
}

return $app;
