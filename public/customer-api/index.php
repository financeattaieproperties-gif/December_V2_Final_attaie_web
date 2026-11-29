<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('X-Content-Type-Options: nosniff');
$requestId = bin2hex(random_bytes(8));

try {
    $locator = __DIR__ . '/paths.php';
    $paths = is_file($locator) ? require $locator : [
        'app_directory' => getenv('CUSTOMER_APP_DIRECTORY'),
        'config_file' => getenv('CUSTOMER_CONFIG_FILE'),
    ];
    $root = realpath($_SERVER['DOCUMENT_ROOT'] ?? __DIR__);
    $resolve = static function (mixed $path) use ($root): string {
        $resolved = is_string($path) && $path !== '' ? realpath($path) : false;
        $normalize = static fn(string $item): string => strtolower(rtrim(str_replace('\\', '/', $item), '/') . '/');
        if (!$root || !$resolved || str_starts_with($normalize($resolved), $normalize($root))) {
            throw new RuntimeException('Customer service private path missing.');
        }
        return $resolved;
    };
    $directory = $resolve($paths['app_directory'] ?? null);
    $configFile = $resolve($paths['config_file'] ?? null);
    if (!is_file($directory . '/src/Bootstrap.php') || !is_file($configFile)) {
        throw new RuntimeException('Customer service bootstrap missing.');
    }
    require_once $directory . '/src/Bootstrap.php';
    require_once $directory . '/src/Http.php';
    Customer\Http::run($configFile, $requestId);
} catch (Throwable $error) {
    error_log('Customer API service unavailable. Request ' . $requestId);
    http_response_code(503);
    echo json_encode(['error' => ['code' => 'NOT_CONFIGURED', 'message' => 'Customer service is unavailable.'],
        'requestId' => $requestId]);
}
