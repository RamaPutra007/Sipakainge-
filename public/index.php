<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

// Route /api/* and /up to the Laravel backend in backend/
if ($uriPath === '/up' || $uriPath === '/api' || str_starts_with($uriPath, '/api/')) {
    define('LARAVEL_START', microtime(true));

    if (file_exists($maintenance = __DIR__.'/../backend/storage/framework/maintenance.php')) {
        require $maintenance;
    }

    require __DIR__.'/../backend/vendor/autoload.php';

    /** @var Application $app */
    $app = require_once __DIR__.'/../backend/bootstrap/app.php';

    $app->handleRequest(Request::capture());

    return;
}

// Serve static assets from frontend/dist/ if they exist
$distDir = realpath(__DIR__.'/../frontend/dist');
if ($distDir !== false) {
    $requestedFile = realpath($distDir.$uriPath);
    if (
        $requestedFile !== false
        && str_starts_with($requestedFile, $distDir)
        && is_file($requestedFile)
    ) {
        $ext = strtolower(pathinfo($requestedFile, PATHINFO_EXTENSION));
        $mimeTypes = [
            'css' => 'text/css; charset=utf-8',
            'js' => 'application/javascript; charset=utf-8',
            'mjs' => 'application/javascript; charset=utf-8',
            'json' => 'application/json; charset=utf-8',
            'png' => 'image/png',
            'jpg' => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'webp' => 'image/webp',
            'svg' => 'image/svg+xml',
            'ico' => 'image/x-icon',
            'woff' => 'font/woff',
            'woff2' => 'font/woff2',
        ];
        if (isset($mimeTypes[$ext])) {
            header('Content-Type: '.$mimeTypes[$ext]);
        }
        readfile($requestedFile);

        return;
    }

    // Fallback to React SPA index.html
    $indexHtml = $distDir.'/index.html';
    if (is_file($indexHtml)) {
        header('Content-Type: text/html; charset=utf-8');
        readfile($indexHtml);

        return;
    }
}

http_response_code(503);
echo 'Frontend build not found. Run "npm run build" in frontend/.';


