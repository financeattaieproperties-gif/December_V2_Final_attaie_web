<?php
declare(strict_types=1);
namespace Customer;

final class ApiError extends \RuntimeException
{
    public function __construct(
        public readonly int $status,
        public readonly string $errorCode,
        string $message,
        public readonly array $fields = []
    ) {
        parent::__construct($message);
    }
}

final class StaffActor
{
    public function __construct(
        public readonly string $uid,
        public readonly string $role,
        public readonly ?string $branchId
    ) {
        if ($uid === '' || strlen($uid) > 128 || !in_array($role, ['ceo', 'manager'], true)
            || ($role === 'manager' && ($branchId === null || $branchId === ''))) {
            throw new ApiError(403, 'FORBIDDEN', 'Customer moderation requires an authorized staff account.');
        }
    }

    public function allows(?string $branch): bool
    {
        return $branch !== null && ($this->role === 'ceo' || $this->branchId === $branch);
    }
}
