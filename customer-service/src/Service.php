<?php
declare(strict_types=1);
namespace Customer;

final class Service
{
    public readonly Listings $listings;
    public readonly Community $community;
    public readonly Media $media;

    public function __construct(
        private readonly Store $store,
        private readonly ?int $individualLimit,
        private readonly ?string $intakeBranch
    ) {
        $this->listings = new Listings($store, $individualLimit, $intakeBranch);
        $this->community = new Community($store, $this->listings);
        $this->media = new Media($store);
    }

    public function profile(array $identity): array
    {
        $row = $this->store->account($identity['uid']);
        return ['uid' => $identity['uid'], 'fullName' => $row['full_name'], 'phone' => $row['phone'],
            'email' => $identity['email'], 'emailVerified' => $identity['emailVerified'], 'accountType' => $row['account_type'],
            'createdAt' => Store::time($row['created_at']), 'updatedAt' => Store::time($row['updated_at']),
            'policy' => ['free' => true, 'individualActiveLimit' => $this->individualLimit, 'intakeConfigured' => $this->intakeBranch !== null]];
    }

    public function saveProfile(array $identity, array $body): array
    {
        Input::fields($body, ['fullName', 'phone', 'accountType']);
        $uid = $identity['uid'];
        $name = array_key_exists('fullName', $body) ? Input::text($body['fullName'], 'fullName', 150, true) : null;
        $phone = array_key_exists('phone', $body) ? Input::phone($body['phone']) : null;
        $type = array_key_exists('accountType', $body) ? Input::enum($body['accountType'], 'accountType', ['individual', 'company']) : null;

        return $this->store->transaction(function () use ($identity, $uid, $name, $phone, $type): array {
            $existing = $this->store->one('SELECT account_type FROM customer_accounts WHERE uid = ? FOR UPDATE', [$uid]);
            if ($existing === null) {
                if ($name === null || $type === null) {
                    throw new ApiError(422, 'INVALID_INPUT', 'Choose an account type and enter your name.', ['fullName', 'accountType']);
                }
                $this->store->query('INSERT INTO customer_accounts (uid, account_type, full_name, phone) VALUES (?, ?, ?, ?)
                    ON DUPLICATE KEY UPDATE uid = VALUES(uid)', [$uid, $type, $name, $phone ?? '']);
                $existing = $this->store->account($uid, true);
            }
            if ($type !== null && $type !== $existing['account_type']) {
                throw new ApiError(409, 'ACCOUNT_TYPE_FIXED', 'The account type was already selected.');
            }
            $this->store->query('UPDATE customer_accounts SET full_name = COALESCE(?, full_name), phone = COALESCE(?, phone) WHERE uid = ?',
                [$name, $phone, $uid]);
            return $this->profile($identity);
        });
    }

    public function preferences(string $uid): array
    {
        $row = $this->store->account($uid);
        return ['language' => $row['language'], 'notificationsEnabled' => (bool) $row['notifications_enabled']];
    }

    public function savePreferences(string $uid, array $body): array
    {
        Input::fields($body, ['language', 'notificationsEnabled']);
        $language = array_key_exists('language', $body) ? Input::enum($body['language'], 'language', ['en', 'fa']) : null;
        $enabled = $body['notificationsEnabled'] ?? null;
        if (array_key_exists('notificationsEnabled', $body) && !is_bool($enabled)) {
            throw new ApiError(422, 'INVALID_INPUT', 'Enter a notification preference.', ['notificationsEnabled']);
        }
        $this->store->query('UPDATE customer_accounts SET language = COALESCE(?, language),
            notifications_enabled = COALESCE(?, notifications_enabled) WHERE uid = ?', [$language, $enabled === null ? null : (int) $enabled, $uid]);
        return $this->preferences($uid);
    }

    public function reviewQueue(StaffActor $actor, string $kind, int $limit = 50, int $offset = 0): array
    {
        Input::integer($limit, 'limit', 1, 100);
        Input::integer($offset, 'offset', 0, Store::MAX_OFFSET);
        return $this->listings->reviewQueue($actor, $kind, $limit, $offset);
    }

    public function review(StaffActor $actor, string $kind, string $id, array $body): array
    {
        return $this->listings->review($actor, $kind, $id, $body);
    }

    public function reviewEvidence(StaffActor $actor, string $id): array
    {
        return $this->media->evidence($actor, $id);
    }
}
