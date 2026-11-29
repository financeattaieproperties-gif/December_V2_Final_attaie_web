<?php
declare(strict_types=1);
namespace Customer;

final class Http
{
    public static function run(string $configFile, string $requestId): void
    {
        try {
            [$method, $route] = self::request();
            $config = Bootstrap::config($configFile);
            self::requireHttps($config);
            $public = $method === 'GET' && ($route === '/catalog' || preg_match('#^/catalog/(?:media/)?[a-f0-9]{32}$#D', $route));
            $identity = $public ? null : self::authenticate($config);
            $service = Bootstrap::connect($config);
            $data = self::dispatch($service, $method, $route, $identity);
            self::json(['data' => $data, 'requestId' => $requestId]);
        } catch (ApiError $error) {
            $details = ['code' => $error->errorCode, 'message' => $error->getMessage()];
            if ($error->fields) {
                $details['fields'] = $error->fields;
            }
            http_response_code($error->status);
            self::json(['error' => $details, 'requestId' => $requestId]);
        } catch (\Throwable $error) {
            // Do not log the exception text, bearer token, request body, or document.
            error_log('Customer API request failed. Request ' . $requestId . ' [' . get_class($error) . ']');
            http_response_code(503);
            self::json(['error' => ['code' => 'SERVICE_UNAVAILABLE', 'message' => 'Customer service is temporarily unavailable.'],
                'requestId' => $requestId]);
        }
    }

    private static function request(): array
    {
        $method = $_SERVER['REQUEST_METHOD'] ?? '';
        $path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
        if (!is_string($path) || !preg_match('#^/customer-api/v1(/.*)?$#D', $path, $match)) {
            throw self::missing();
        }
        $route = rtrim($match[1] ?? '', '/') ?: '/';
        if ($route === '/me' || $route === '/me/account-type') {
            $route = '/profile';
            $method = $method === 'POST' ? 'PUT' : $method;
        } elseif ($route === '/me/saved' || str_starts_with($route, '/me/saved/')) {
            $route = '/favorites' . substr($route, strlen('/me/saved'));
        } elseif (str_starts_with($route, '/me/')) {
            $route = substr($route, strlen('/me'));
        }
        return [$method, $route];
    }

    private static function requireHttps(array $config): void
    {
        if (in_array($_SERVER['HTTPS'] ?? '', ['on', '1'], true)) {
            return;
        }
        $loopback = ['127.0.0.1', '::1', '[::1]'];
        if (($config['allow_local_http'] ?? false) === true && PHP_SAPI === 'cli-server'
            && in_array($_SERVER['SERVER_NAME'] ?? '', $loopback, true)
            && in_array($_SERVER['REMOTE_ADDR'] ?? '', $loopback, true)) {
            return;
        }
        throw new ApiError(403, 'HTTPS_REQUIRED', 'Use HTTPS to access the customer API.');
    }

    private static function authenticate(array $config): array
    {
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if (!is_string($header) || strlen($header) > 16400 || !preg_match('/^Bearer ([A-Za-z0-9_.-]+)$/iD', $header, $match)) {
            header('WWW-Authenticate: Bearer realm="customer"');
            throw new ApiError(401, 'AUTH_REQUIRED', 'Sign in to continue.');
        }
        try {
            $identity = Bootstrap::verifier($config)->verify($match[1]);
        } catch (\Staff\FirebaseAuthUnavailableException) {
            throw new ApiError(503, 'AUTH_UNAVAILABLE', 'Sign-in verification is temporarily unavailable. Try again shortly.');
        } catch (\Staff\FirebaseAuthException) {
            header('WWW-Authenticate: Bearer realm="customer", error="invalid_token"');
            throw new ApiError(401, 'AUTH_INVALID', 'Sign in again to continue.');
        }
        if (!is_string($identity['email'] ?? null)) {
            $identity['email'] = '';
            $identity['emailVerified'] = false;
        }
        return $identity;
    }

    private static function dispatch(Service $service, string $method, string $route, ?array $identity): mixed
    {
        [$limit, $offset] = self::page();
        $listings = $service->listings;
        $community = $service->community;
        $media = $service->media;
        $id = self::recordId($route);
        $uid = $identity['uid'] ?? '';
        $endpoint = $id === null ? $route : preg_replace('#/[a-f0-9]{32}(?=/|$)#D', '/{id}', $route, 1);

        return match ($method . ' ' . $endpoint) {
            'GET /catalog' => $listings->catalog($_GET, $limit, $offset),
            'GET /catalog/{id}' => $listings->publicListing($id),
            'GET /catalog/media/{id}' => self::download($media->publicPhoto($id), true),
            'GET /profile' => $service->profile($identity),
            'PUT /profile', 'PATCH /profile' => $service->saveProfile($identity, self::body()),
            'GET /preferences' => $service->preferences($uid),
            'PUT /preferences', 'PATCH /preferences' => $service->savePreferences($uid, self::body()),
            'GET /listings' => $listings->ownListings($uid, $limit, $offset),
            'GET /listings/{id}' => $listings->ownListing($uid, $id),
            'POST /listings' => $listings->create($uid, self::body(), self::key()),
            'PATCH /listings/{id}' => $listings->update($uid, $id, self::body()),
            'POST /listings/{id}/submit' => $listings->submit(self::verified($identity), $id, self::body(), self::key()),
            'PATCH /listings/{id}/status', 'POST /listings/{id}/status' => $listings->status(self::verified($identity), $id, self::body()),
            'GET /agency' => $listings->agency($uid),
            'PUT /agency', 'PATCH /agency' => $listings->saveAgency($uid, self::body()),
            'POST /agency/submit' => $listings->submitAgency(self::verified($identity), self::body(), self::key()),
            'POST /uploads' => self::upload($media, self::verified($identity), self::key()),
            'GET /uploads/{id}' => self::download($media->own($uid, $id)),
            'GET /favorites' => $community->favorites($uid, $limit, $offset),
            'GET /favorites/{id}' => $community->favoriteState($uid, $id),
            'PUT /favorites/{id}', 'DELETE /favorites/{id}' => $community->favorite($uid, $id, $method === 'PUT'),
            'GET /inquiries' => $community->inquiries($uid, $limit, $offset),
            'GET /inquiries/{id}' => $community->inquiry($uid, $id, $limit, $offset),
            'POST /inquiries' => $community->sendInquiry(self::verified($identity), self::body(), self::key()),
            'POST /catalog/{id}/inquiries' => $community->sendInquiry(self::verified($identity), self::inquiryBody($id), self::key()),
            'POST /inquiries/{id}/replies' => $community->reply(self::verified($identity), $id, self::body(), self::key()),
            'GET /notifications' => $community->notifications($uid, $limit, $offset),
            'PUT /notifications/{id}/read', 'POST /notifications/{id}/read' => $community->read($uid, $id),
            default => throw self::missing(),
        };
    }

    private static function recordId(string $route): ?string
    {
        return preg_match('#/([a-f0-9]{32})(?=/|$)#D', $route, $match) ? $match[1] : null;
    }

    private static function verified(array $identity): string
    {
        if (!$identity['emailVerified'] || $identity['email'] === '') {
            throw new ApiError(403, 'VERIFIED_EMAIL_REQUIRED', 'Verify your email address before continuing.');
        }
        return $identity['uid'];
    }

    private static function inquiryBody(string $id): array
    {
        $body = self::body();
        Input::fields($body, ['senderName', 'senderPhone', 'message']);
        return $body + ['listingId' => $id];
    }

    private static function body(): array
    {
        $type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
        if ($type !== 'application/json') {
            throw new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send an application/json request.');
        }
        $body = file_get_contents('php://input', false, null, 0, 65537);
        if (strlen($body) > 65536) {
            throw new ApiError(413, 'BODY_TOO_LARGE', 'The request exceeds the allowed size.');
        }
        try {
            $payload = json_decode($body, false, 32, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new ApiError(400, 'INVALID_JSON', 'Send a valid JSON object.');
        }
        if (!$payload instanceof \stdClass) {
            throw new ApiError(400, 'INVALID_JSON', 'Send a valid JSON object.');
        }
        return (array) $payload;
    }

    private static function key(): string
    {
        return Input::key($_SERVER['HTTP_IDEMPOTENCY_KEY'] ?? null);
    }

    private static function page(): array
    {
        $number = static function (string $key, int $default, int $min, int $max): int {
            $value = $_GET[$key] ?? null;
            if ($value === null) {
                return $default;
            }
            if (!is_string($value) || !preg_match('/^\d{1,5}$/D', $value)) {
                throw new ApiError(422, 'INVALID_INPUT', 'Choose a valid page.', [$key]);
            }
            return Input::integer((int) $value, $key, $min, $max);
        };
        return [$number('limit', 30, 1, 100), $number('offset', 0, 0, Store::MAX_OFFSET)];
    }

    private static function upload(Media $media, string $uid, string $key): array
    {
        if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > Media::MAX_BYTES + 256 * 1024) {
            throw new ApiError(413, 'UPLOAD_TOO_LARGE', 'The uploaded file exceeds the allowed size.');
        }
        if (!str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'multipart/form-data;')) {
            throw new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Upload a multipart file.');
        }
        Input::fields($_POST, ['purpose']);
        Input::fields($_FILES, ['file']);
        $file = $_FILES['file'] ?? [];
        if (in_array($file['error'] ?? null, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) {
            throw new ApiError(413, 'UPLOAD_TOO_LARGE', 'The uploaded file exceeds the allowed size.');
        }
        if (($file['error'] ?? null) !== UPLOAD_ERR_OK || !is_string($file['tmp_name'] ?? null)
            || !is_uploaded_file($file['tmp_name']) || !is_string($file['name'] ?? null)) {
            throw new ApiError(422, 'INVALID_MEDIA', 'Upload a readable file.');
        }
        $bytes = file_get_contents($file['tmp_name'], false, null, 0, Media::MAX_BYTES + 1);
        if ($bytes === false) {
            throw new ApiError(422, 'INVALID_MEDIA', 'Upload a readable file.');
        }
        return $media->upload($uid, Input::enum($_POST['purpose'] ?? null, 'purpose', Input::PURPOSES), $file['name'], $bytes, $key);
    }

    private static function download(array $file, bool $public = false): never
    {
        $inline = $public || $file['purpose'] === 'listing_photo';
        header('Content-Type: ' . $file['mime']);
        header('Content-Disposition: ' . ($inline ? 'inline' : "attachment; filename=\"customer-document\"; filename*=UTF-8''" . rawurlencode($file['name'])));
        header('Content-Security-Policy: sandbox; default-src \'none\'');
        header('Content-Length: ' . $file['size']);
        echo $file['bytes'];
        exit;
    }

    private static function json(array $response): void
    {
        echo Store::json($response);
    }

    private static function missing(): ApiError
    {
        return new ApiError(404, 'NOT_FOUND', 'This API route was not found.');
    }
}
