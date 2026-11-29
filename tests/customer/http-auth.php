<?php
declare(strict_types=1);

namespace Staff {
    // Isolate the real Firebase adapter from the network.
    function curl_init(string $url): object {
        return (object) ['endpoint' => str_contains($url, 'accounts:lookup') ? 'accounts' : 'certificates'];
    }
    function curl_setopt_array(object $curl, array $options): bool { return true; }
    function curl_exec(object $curl): string|false { return $GLOBALS['firebaseResponses'][$curl->endpoint]['body']; }
    function curl_getinfo(object $curl, int $option): int { return $GLOBALS['firebaseResponses'][$curl->endpoint]['status']; }
    function curl_close(object $curl): void {}
}

namespace {
    use Customer\Http;

    require __DIR__ . '/../../customer-service/src/Bootstrap.php';
    require __DIR__ . '/../../customer-service/src/Http.php';

    $key = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA,
        'config' => __DIR__ . '/../../staff-service/tests/openssl.cnf']);
    $publicKey = openssl_pkey_get_details($key)['key'];
    $encode = static fn(array $value): string => rtrim(strtr(base64_encode(json_encode($value)), '+/', '-_'), '=');
    $now = time();
    $payload = $encode(['alg' => 'RS256', 'kid' => 'fixture-key']) . '.' . $encode([
        'aud' => 'fixture-project', 'iss' => 'https://securetoken.google.com/fixture-project',
        'sub' => 'fixture-customer', 'exp' => $now + 3600, 'iat' => $now - 5, 'auth_time' => $now - 10,
    ]);
    openssl_sign($payload, $signature, $key, OPENSSL_ALGO_SHA256);
    $token = $payload . '.' . rtrim(strtr(base64_encode($signature), '+/', '-_'), '=');
    $certificateResponse = ['status' => 200, 'body' => json_encode(['fixture-key' => $publicKey])];
    $cases = [
        'lookup transport error' => ['accounts', 0, false, 503, 'AUTH_UNAVAILABLE'],
        'lookup rate limit' => ['accounts', 429, '{"error":{"message":"QUOTA_EXCEEDED"}}', 503, 'AUTH_UNAVAILABLE'],
        'lookup server error' => ['accounts', 502, 'Unavailable', 503, 'AUTH_UNAVAILABLE'],
        'lookup API key error' => ['accounts', 400, '{"error":{"message":"API_KEY_INVALID"}}', 503, 'AUTH_UNAVAILABLE'],
        'lookup invalid credential' => ['accounts', 400, '{"error":{"message":"INVALID_ID_TOKEN"}}', 401, 'AUTH_INVALID'],
        'lookup revoked credential' => ['accounts', 200, json_encode(['users' => [['localId' => 'fixture-customer', 'validSince' => (string) $now]]]), 401, 'AUTH_INVALID'],
        'certificate server error' => ['certificates', 503, 'Unavailable', 503, 'AUTH_UNAVAILABLE'],
        'certificate malformed body' => ['certificates', 200, '{}', 503, 'AUTH_UNAVAILABLE'],
    ];

    $config = tempnam(sys_get_temp_dir(), 'customer-auth-fixture-');
    try {
        file_put_contents($config, '<?php return ' . var_export([
            'other_document_roots' => [],
            'allow_local_http' => true,
            'firebase' => ['project_id' => 'fixture-project', 'web_api_key' => 'fixture-api-key',
                'verifier_file' => __DIR__ . '/../../staff-service/src/FirebaseAuth.php'],
        ], true) . ';');
        $_SERVER['DOCUMENT_ROOT'] = '';
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['REQUEST_URI'] = '/customer-api/v1/profile';
        $_SERVER['HTTP_X_FORWARDED_PROTO'] = 'https';
        $_SERVER['SERVER_NAME'] = '127.0.0.1';
        $_SERVER['REMOTE_ADDR'] = '127.0.0.1';
        unset($_SERVER['HTTPS'], $_SERVER['HTTP_AUTHORIZATION']);
        ob_start();
        Http::run($config, 'transport-fixture');
        $response = json_decode(ob_get_clean(), true, 16, JSON_THROW_ON_ERROR);
        if (http_response_code() !== 403 || ($response['error']['code'] ?? null) !== 'HTTPS_REQUIRED') {
            throw new RuntimeException('Plain HTTP must fail before authentication, even with a forwarded HTTPS header.');
        }
        $_SERVER['HTTPS'] = 'on';
        $_SERVER['HTTP_AUTHORIZATION'] = 'Bearer ' . $token;
        foreach ($cases as $name => [$endpoint, $status, $body, $expectedStatus, $expectedCode]) {
            $GLOBALS['firebaseResponses'] = ['certificates' => $certificateResponse];
            $GLOBALS['firebaseResponses'][$endpoint] = ['status' => $status, 'body' => $body];
            http_response_code(200);
            ob_start();
            Http::run($config, 'auth-fixture');
            $response = json_decode(ob_get_clean(), true, 16, JSON_THROW_ON_ERROR);
            if (http_response_code() !== $expectedStatus || ($response['error']['code'] ?? null) !== $expectedCode) {
                throw new RuntimeException($name . ' expected HTTP ' . $expectedStatus . ' ' . $expectedCode
                    . ' but received HTTP ' . http_response_code() . ' ' . ($response['error']['code'] ?? 'unknown'));
            }
        }
        echo (count($cases) + 1) . " customer HTTP authentication and transport assertions passed.\n";
    } finally {
        unlink($config);
    }
}
