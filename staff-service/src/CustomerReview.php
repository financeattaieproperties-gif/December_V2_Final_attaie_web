<?php
declare(strict_types=1);
namespace Staff;

/** Adapts an already authenticated staff session to the isolated customer store. */
trait CustomerReview
{
    private function customerReviewRoute(string $route, string $method): mixed
    {
        if (!str_starts_with($route, 'customer-reviews/') && !str_starts_with($route, 'customer-review-evidence/')) {
            return null;
        }
        if (!in_array($this->user['role'] ?? '', ['ceo', 'manager'], true)) {
            throw new HttpError(403, 'Customer review requires an authorized manager.');
        }
        $branch = $this->user['role'] === 'ceo' ? null : (string) $this->requireUserBranchId();
        $directory = $this->config['customer_service_directory'] ?? '';
        $configFile = $this->config['customer_config_file'] ?? '';
        $root = realpath($_SERVER['DOCUMENT_ROOT'] ?? __DIR__);
        $directory = is_string($directory) ? realpath($directory) : false;
        $configFile = is_string($configFile) ? realpath($configFile) : false;
        $insideRoot = static function (string $file, string $webroot): bool {
            $normalize = static fn(string $path): string => strtolower(rtrim(str_replace('\\', '/', $path), '/') . '/');
            return str_starts_with($normalize($file), $normalize($webroot));
        };
        if (!$directory || !$configFile || !$root || $insideRoot($directory, $root) || $insideRoot($configFile, $root)
            || !is_file($directory . '/src/Bootstrap.php')) {
            throw new HttpError(503, 'Customer review service is not configured.');
        }
        require_once $directory . '/src/Bootstrap.php';
        try {
            $service = \Customer\Bootstrap::service($configFile);
            $identity = $this->one('SELECT firebase_uid FROM core_users WHERE id=?', [$this->uid()]);
            $uid = $identity['firebase_uid'] ?? '';
            if (!is_string($uid) || $uid === '') {
                throw new HttpError(403, 'A verified staff identity is required.');
            }
            $actor = new \Customer\StaffActor($uid, $this->user['role'], $branch);
            if ($method === 'GET' && preg_match('#^customer-reviews/(listing|agency)$#D', $route, $match)) {
                $limit = filter_var($_GET['limit'] ?? 30, FILTER_VALIDATE_INT);
                $offset = filter_var($_GET['offset'] ?? 0, FILTER_VALIDATE_INT);
                if ($limit === false || $limit < 1 || $limit > 100 || $offset === false || $offset < 0 || $offset > 10000) {
                    throw new HttpError(422, 'Invalid review page.');
                }
                return $service->reviewQueue($actor, $match[1], $limit, $offset);
            }
            if ($method === 'POST' && preg_match('#^customer-reviews/(listing|agency)/([a-f0-9]{32})$#D', $route, $match)) {
                // The customer service owns its transaction/audit. Do not imply a cross-database transaction with staff mutations.
                return $service->review($actor, $match[1], $match[2], $this->body());
            }
            if ($method === 'GET' && preg_match('#^customer-review-evidence/([a-f0-9]{32})$#D', $route, $match)) {
                $file = $service->reviewEvidence($actor, $match[1]);
                header('Content-Type: ' . $file['mime']);
                header('Content-Disposition: attachment; filename="customer-evidence"');
                header('Cache-Control: private, no-store');
                header('X-Content-Type-Options: nosniff');
                header("Content-Security-Policy: sandbox; default-src 'none'");
                echo $file['bytes'];
                exit;
            }
            throw new HttpError(404, 'Review route not found.');
        } catch (\Customer\ApiError $error) {
            throw new HttpError($error->status, $error->getMessage());
        }
    }
}
