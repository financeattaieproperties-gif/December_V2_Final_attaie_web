<?php
declare(strict_types=1);
namespace Customer;

final class Store
{
    public const MAX_OFFSET = 10000;

    public function __construct(private readonly \PDO $pdo) {}

    public function query(string $sql, array $parameters = []): \PDOStatement
    {
        $statement = $this->pdo->prepare($sql);
        foreach (array_values($parameters) as $index => $value) {
            $type = match (true) {
                $value === null => \PDO::PARAM_NULL,
                is_int($value) => \PDO::PARAM_INT,
                default => \PDO::PARAM_STR,
            };
            $statement->bindValue($index + 1, $value, $type);
        }
        $statement->execute();
        return $statement;
    }

    public function one(string $sql, array $parameters = []): ?array
    {
        return $this->query($sql, $parameters)->fetch() ?: null;
    }

    public function page(string $sql, array $parameters, int $limit, int $offset, callable $map): array
    {
        $rows = $this->query($sql . ' LIMIT ? OFFSET ?', [...$parameters, $limit + 1, $offset])->fetchAll();
        $more = count($rows) > $limit;
        if ($more) {
            array_pop($rows);
        }
        $nextOffset = $offset + $limit;
        return ['items' => array_map($map, $rows), 'nextOffset' => $more && $nextOffset <= self::MAX_OFFSET ? $nextOffset : null];
    }

    public function transaction(callable $work): mixed
    {
        for ($attempt = 0; ; $attempt++) {
            $this->pdo->beginTransaction();
            try {
                $result = $work();
                $this->pdo->commit();
                return $result;
            } catch (\Throwable $error) {
                if ($this->pdo->inTransaction()) {
                    $this->pdo->rollBack();
                }
                $deadlock = $error instanceof \PDOException && ($error->errorInfo[1] ?? 0) === 1213;
                if (!$deadlock || $attempt >= 2) {
                    throw $error;
                }
                usleep(random_int(10000, 40000));
            }
        }
    }

    public function account(string $uid, bool $lock = false): array
    {
        return $this->one('SELECT * FROM customer_accounts WHERE uid = ?' . ($lock ? ' FOR UPDATE' : ''), [$uid])
            ?? throw new ApiError(404, 'PROFILE_REQUIRED', 'Create your customer profile first.');
    }

    public function once(string $uid, string $operation, string $key, array $input, callable $work): array
    {
        $key = Input::key($key);
        ksort($input);
        $hash = hash('sha256', self::json($input), true);
        // Mutating callers hold the account lock. Each key and business write commit together.
        $saved = $this->one('SELECT request_hash, result_json FROM customer_idempotency WHERE owner_uid = ? AND operation = ? AND request_key = ?', [$uid, $operation, $key]);
        if ($saved !== null) {
            if (!hash_equals($saved['request_hash'], $hash)) {
                throw new ApiError(409, 'IDEMPOTENCY_CONFLICT', 'This key was used for a different request.');
            }
            return self::decode($saved['result_json']);
        }
        $result = $work();
        $this->query('INSERT INTO customer_idempotency (owner_uid, operation, request_key, request_hash, result_json) VALUES (?, ?, ?, ?, ?)',
            [$uid, $operation, $key, $hash, self::json($result)]);
        return $result;
    }

    public function rate(string $uid, string $operation, int $cap, int $seconds): void
    {
        // Mutating callers hold the account lock.
        $stamp = intdiv(time(), $seconds) * $seconds;
        $row = $this->one('SELECT window_start, attempt_count FROM customer_rate_limits WHERE owner_uid = ? AND operation = ?', [$uid, $operation]);
        if ($row !== null && (int) $row['window_start'] === $stamp && (int) $row['attempt_count'] >= $cap) {
            throw new ApiError(429, 'RATE_LIMITED', 'Too many requests. Try again later.');
        }
        $this->query('INSERT INTO customer_rate_limits (owner_uid, operation, window_start, attempt_count) VALUES (?, ?, ?, 1)
            ON DUPLICATE KEY UPDATE attempt_count = IF(window_start = VALUES(window_start), attempt_count + 1, 1),
                window_start = VALUES(window_start)', [$uid, $operation, $stamp]);
    }

    public function notify(string $uid, string $kind, string $target): void
    {
        $this->query('INSERT INTO customer_notifications (id, owner_uid, kind, target_id)
            SELECT ?, uid, ?, ? FROM customer_accounts WHERE uid = ? AND notifications_enabled = TRUE',
            [self::id(), $kind, $target, $uid]);
    }

    public static function id(): string
    {
        return bin2hex(random_bytes(16));
    }

    public static function json(array $data): string
    {
        return json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    public static function decode(string $value): array
    {
        return json_decode($value, true, 32, JSON_THROW_ON_ERROR);
    }

    public static function time(?string $value): ?string
    {
        return $value === null ? null : str_replace(' ', 'T', $value) . 'Z';
    }

    public static function version(array $row, int $expected): void
    {
        if ((int) $row['version'] !== $expected) {
            throw new ApiError(409, 'VERSION_CONFLICT', 'The record changed. Refresh it before trying again.');
        }
    }
}
