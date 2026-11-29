<?php
declare(strict_types=1);
namespace Customer;

final class Listings
{
    public function __construct(
        private readonly Store $store,
        private readonly ?int $individualLimit,
        private readonly ?string $intakeBranch
    ) {}

    public function catalog(array $filters, int $limit, int $offset): array
    {
        $where = ["status = 'published'"];
        $parameters = [];
        $search = Input::text($filters['q'] ?? '', 'q', 100);
        if ($search !== '') {
            $where[] = "search_text LIKE ? ESCAPE '!'";
            $parameters[] = '%' . strtr($search, ['!' => '!!', '%' => '!%', '_' => '!_']) . '%';
        }
        foreach (['dealType' => ['sale', 'rent'], 'category' => Input::CATEGORIES] as $field => $values) {
            if (isset($filters[$field])) {
                $column = $field === 'dealType' ? 'deal_type' : 'category';
                $where[] = "$column = ?";
                $parameters[] = Input::enum($filters[$field], $field, $values);
            }
        }
        return $this->store->page(
            'SELECT * FROM customer_listings WHERE ' . implode(' AND ', $where) . ' ORDER BY published_at DESC, id DESC',
            $parameters, $limit, $offset, fn(array $row): array => $this->listing($row, true)
        );
    }

    public function publicListing(string $id): array
    {
        $row = $this->store->one("SELECT * FROM customer_listings WHERE id = ? AND status = 'published'", [Input::id($id)]);
        return $this->listing($row ?? throw self::missing(), true);
    }

    public function ownListings(string $uid, int $limit, int $offset): array
    {
        $this->store->account($uid);
        return $this->store->page('SELECT * FROM customer_listings WHERE owner_uid = ? ORDER BY updated_at DESC, id DESC',
            [$uid], $limit, $offset, $this->listing(...));
    }

    public function ownListing(string $uid, string $id): array
    {
        return $this->listing($this->owned($uid, Input::id($id)));
    }

    public function create(string $uid, array $input, string $key): array
    {
        $fields = Input::listing($input);
        return $this->store->transaction(function () use ($uid, $fields, $key): array {
            $this->store->account($uid, true);
            return $this->store->once($uid, 'listing.create', $key, $fields, function () use ($uid, $fields): array {
                $this->store->rate($uid, 'listing.create', 30, 3600);
                $id = Store::id();
                $this->store->query("INSERT INTO customer_listings (id, owner_uid, status, fields_json) VALUES (?, ?, 'draft', ?)",
                    [$id, $uid, Store::json($fields)]);
                $this->listingMedia($uid, $id, $fields['photoIds'] ?? []);
                return $this->listing($this->owned($uid, $id));
            });
        });
    }

    public function update(string $uid, string $id, array $input): array
    {
        $id = Input::id($id);
        $version = Input::version($input);
        unset($input['version']);
        $patch = Input::listing($input);

        return $this->store->transaction(function () use ($uid, $id, $version, $patch): array {
            $this->store->account($uid, true);
            $row = $this->owned($uid, $id, true);
            Store::version($row, $version);
            if (!in_array($row['status'], ['draft', 'changes_requested', 'rejected'], true)) {
                throw self::state();
            }
            $fields = array_replace(Store::decode($row['fields_json']), $patch);
            if (array_key_exists('photoIds', $patch)) {
                $this->listingMedia($uid, $id, $fields['photoIds']);
            }
            $this->store->query('UPDATE customer_listings SET fields_json = ?, version = version + 1 WHERE id = ?',
                [Store::json($fields), $id]);
            return $this->listing($this->owned($uid, $id));
        });
    }

    public function submit(string $uid, string $id, array $input, string $key): array
    {
        $id = Input::id($id);
        Input::fields($input, ['version']);
        $version = Input::version($input);

        return $this->store->transaction(function () use ($uid, $id, $version, $key): array {
            $account = $this->store->account($uid, true);
            return $this->store->once($uid, 'listing.submit:' . $id, $key, ['version' => $version], function () use ($uid, $id, $version, $account): array {
                $row = $this->owned($uid, $id, true);
                Store::version($row, $version);
                if (!in_array($row['status'], ['draft', 'changes_requested', 'rejected'], true)) {
                    throw self::state();
                }
                $fields = Store::decode($row['fields_json']);
                Input::readyListing($fields);
                $branch = $row['branch_id'] ?? $this->branch();
                $this->eligible($account);
                $this->store->rate($uid, 'listing.submit', 30, 3600);
                $this->store->query("UPDATE customer_listings SET status = 'pending_review', version = version + 1,
                    branch_id = ?, review_note = '' WHERE id = ?", [$branch, $id]);
                $saved = $this->owned($uid, $id);
                $this->history('listing', $saved, 'customer', $uid);
                return $this->listing($saved);
            });
        });
    }

    public function status(string $uid, string $id, array $input): array
    {
        $id = Input::id($id);
        Input::fields($input, ['version', 'status']);
        $version = Input::version($input);
        $status = Input::enum($input['status'] ?? null, 'status', ['sold', 'rented', 'withdrawn']);

        return $this->store->transaction(function () use ($uid, $id, $version, $status): array {
            $this->store->account($uid, true);
            $row = $this->owned($uid, $id, true);
            Store::version($row, $version);
            $allowed = match ($status) {
                'withdrawn' => in_array($row['status'], ['draft', 'changes_requested', 'rejected', 'pending_review', 'published'], true),
                'sold' => $row['status'] === 'published' && $row['deal_type'] === 'sale',
                'rented' => $row['status'] === 'published' && $row['deal_type'] === 'rent',
            };
            if (!$allowed) {
                throw self::state();
            }
            $this->store->query("UPDATE customer_listings SET status = ?, version = version + 1, review_note = '' WHERE id = ?", [$status, $id]);
            $saved = $this->owned($uid, $id);
            if ($saved['branch_id'] !== null) {
                $this->history('listing', $saved, 'customer', $uid);
            }
            return $this->listing($saved);
        });
    }

    public function agency(string $uid): ?array
    {
        $this->company($uid);
        $row = $this->agencyRow($uid);
        return $row === null ? null : $this->application($row);
    }

    public function saveAgency(string $uid, array $input): array
    {
        $version = Input::version($input, 0);
        unset($input['version']);
        $patch = Input::agency($input);

        return $this->store->transaction(function () use ($uid, $version, $patch): array {
            $this->company($uid, true);
            $row = $this->agencyRow($uid);
            if ($row !== null) {
                Store::version($row, $version);
                if (!in_array($row['status'], ['draft', 'changes_requested', 'rejected'], true)) {
                    throw self::state();
                }
                $id = $row['id'];
                $fields = array_replace(Store::decode($row['fields_json']), $patch);
                $this->store->query('UPDATE customer_agencies SET fields_json = ?, version = version + 1 WHERE id = ?',
                    [Store::json($fields), $id]);
            } else {
                Store::version(['version' => 0], $version);
                $id = Store::id();
                $fields = $patch;
                $this->store->query("INSERT INTO customer_agencies (id, owner_uid, status, version, fields_json)
                    VALUES (?, ?, 'draft', 1, ?)", [$id, $uid, Store::json($fields)]);
            }
            $this->store->query('DELETE FROM customer_agency_media WHERE agency_id = ?', [$id]);
            foreach (Input::EVIDENCE as $field => $purpose) {
                if (isset($fields[$field])) {
                    $this->assertMedia($uid, $fields[$field], $purpose);
                    $this->store->query('INSERT INTO customer_agency_media (agency_id, media_id) VALUES (?, ?)', [$id, $fields[$field]]);
                }
            }
            return $this->application($this->agencyRow($uid));
        });
    }

    public function submitAgency(string $uid, array $input, string $key): array
    {
        Input::fields($input, ['version']);
        $version = Input::version($input);

        return $this->store->transaction(function () use ($uid, $version, $key): array {
            $this->company($uid, true);
            return $this->store->once($uid, 'agency.submit', $key, ['version' => $version], function () use ($uid, $version): array {
                $row = $this->agencyRow($uid) ?? throw self::missing();
                Store::version($row, $version);
                if (!in_array($row['status'], ['draft', 'changes_requested', 'rejected'], true)) {
                    throw self::state();
                }
                Input::readyAgency(Store::decode($row['fields_json']));
                $branch = $row['branch_id'] ?? $this->branch();
                $this->store->rate($uid, 'agency.submit', 8, 3600);
                $this->store->query("UPDATE customer_agencies SET status = 'submitted', branch_id = ?, review_note = '',
                    version = version + 1 WHERE id = ?", [$branch, $row['id']]);
                $saved = $this->agencyRow($uid);
                $this->history('agency', $saved, 'customer', $uid);
                return $this->application($saved);
            });
        });
    }

    public function reviewQueue(StaffActor $actor, string $kind, int $limit, int $offset): array
    {
        [$table, $pending] = $this->reviewSource($kind);
        $sql = "SELECT * FROM $table WHERE status = ? AND branch_id IS NOT NULL";
        $parameters = [$pending];
        if ($actor->role === 'manager') {
            $sql .= ' AND branch_id = ?';
            $parameters[] = $actor->branchId;
        }
        return $this->store->page($sql . ' ORDER BY updated_at ASC, id ASC', $parameters, $limit, $offset,
            fn(array $row): array => $this->moderatorView($kind, $row, $actor));
    }

    public function review(StaffActor $actor, string $kind, string $id, array $input): array
    {
        [$table, $pending] = $this->reviewSource($kind);
        $id = Input::id($id);
        Input::fields($input, ['version', 'decision', 'note']);
        $version = Input::version($input);
        $decision = Input::enum($input['decision'] ?? null, 'decision', ['approve', 'reject', 'request_changes']);
        $note = Input::text($input['note'] ?? '', 'note', 2000, $decision !== 'approve');

        return $this->store->transaction(function () use ($actor, $kind, $table, $pending, $id, $version, $decision, $note): array {
            $row = $this->store->one("SELECT * FROM $table WHERE id = ?", [$id]);
            if ($row === null || !$actor->allows($row['branch_id'])) {
                throw self::missing();
            }
            $account = $this->store->account($row['owner_uid'], true);
            $row = $this->store->one("SELECT * FROM $table WHERE id = ? FOR UPDATE", [$id]);
            if ($row === null || !$actor->allows($row['branch_id'])) {
                throw self::missing();
            }
            Store::version($row, $version);
            if ($row['status'] !== $pending) {
                throw self::state();
            }

            $status = match ($decision) {
                'approve' => $kind === 'listing' ? 'published' : 'approved',
                'reject' => 'rejected',
                'request_changes' => 'changes_requested',
            };
            if ($status === 'published') {
                $this->eligible($account, $id);
                $fields = Store::decode($row['fields_json']);
                Input::readyListing($fields);
                $search = implode(' ', array_map(fn(string $field): string => $fields[$field] ?? '',
                    ['titleEn', 'titleDa', 'cityEn', 'cityDa', 'districtEn', 'districtDa']));
                $this->store->query("UPDATE customer_listings SET status = 'published', review_note = ?, published_at = CURRENT_TIMESTAMP(6),
                    search_text = ?, deal_type = ?, category = ?, version = version + 1 WHERE id = ?",
                    [$note, $search, $fields['dealType'], $fields['category'], $id]);
            } else {
                $this->store->query("UPDATE $table SET status = ?, review_note = ?, version = version + 1 WHERE id = ?", [$status, $note, $id]);
            }
            $saved = $this->store->one("SELECT * FROM $table WHERE id = ?", [$id]);
            $this->history($kind, $saved, 'staff', $actor->uid);
            $this->store->notify($saved['owner_uid'], $kind . '_review', $id);
            return $this->moderatorView($kind, $saved, $actor);
        });
    }

    public function listing(array $row, bool $public = false): array
    {
        $fields = Store::decode($row['fields_json']);
        $ids = $fields['photoIds'] ?? [];
        if ($public) {
            $fields = array_intersect_key($fields, array_flip([
                'titleEn', 'titleDa', 'descriptionEn', 'descriptionDa', 'cityEn', 'cityDa', 'districtEn', 'districtDa',
                'category', 'dealType', 'price', 'currency', 'areaSqm', 'beds', 'baths', 'floor',
            ]));
        }
        $path = $public ? '/customer-api/v1/catalog/media/' : '/customer-api/v1/uploads/';
        $result = $fields + ['id' => $row['id'], 'status' => $row['status'],
            'imageUrls' => array_map(fn(string $id): string => $path . $id, $ids), 'createdAt' => Store::time($row['created_at']),
            'updatedAt' => Store::time($row['updated_at']), 'publishedAt' => Store::time($row['published_at'])];
        return $public ? $result : $result + ['photoIds' => $ids, 'version' => (int) $row['version'], 'reviewNote' => $row['review_note']];
    }

    private function application(array $row): array
    {
        $history = $this->store->query("SELECT version, status, note, created_at FROM customer_review_history
            WHERE kind = 'agency' AND record_id = ? ORDER BY version DESC LIMIT 50", [$row['id']])->fetchAll();
        return Store::decode($row['fields_json']) + ['id' => $row['id'], 'status' => $row['status'],
            'version' => (int) $row['version'], 'reviewNote' => $row['review_note'], 'createdAt' => Store::time($row['created_at']),
            'updatedAt' => Store::time($row['updated_at']), 'history' => array_map(static fn(array $entry): array => [
                'version' => (int) $entry['version'], 'status' => $entry['status'], 'note' => $entry['note'],
                'createdAt' => Store::time($entry['created_at']),
            ], $history)];
    }

    private function moderatorView(string $kind, array $row, StaffActor $actor): array
    {
        if (!$actor->allows($row['branch_id'])) {
            throw self::missing();
        }
        $view = $kind === 'listing' ? $this->listing($row) : $this->application($row);
        return $view + ['branchId' => $row['branch_id']];
    }

    private function history(string $kind, array $row, string $actorKind, string $uid): void
    {
        $this->store->query('INSERT INTO customer_review_history
            (kind, record_id, version, branch_id, actor_kind, actor_uid, status, note, revision_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [$kind, $row['id'], (int) $row['version'], $row['branch_id'], $actorKind, $uid, $row['status'], $row['review_note'], $row['fields_json']]);
    }

    private function company(string $uid, bool $lock = false): void
    {
        if ($this->store->account($uid, $lock)['account_type'] !== 'company') {
            throw new ApiError(403, 'COMPANY_REQUIRED', 'This action requires a company account.');
        }
    }

    private function eligible(array $account, ?string $exceptId = null): void
    {
        $uid = $account['uid'];
        if ($account['account_type'] === 'company') {
            if (($this->agencyRow($uid)['status'] ?? null) !== 'approved') {
                throw new ApiError(403, 'AGENCY_APPROVAL_REQUIRED', 'Obtain company approval before submitting listings.');
            }
            return;
        }
        if ($this->individualLimit === null) {
            throw new ApiError(409, 'LISTING_LIMIT_NOT_CONFIGURED', 'Individual publishing is awaiting a configured listing allowance.');
        }
        $count = $this->store->one("SELECT COUNT(*) AS count FROM customer_listings WHERE owner_uid = ?
            AND status IN ('pending_review','published') AND (? IS NULL OR id <> ?)", [$uid, $exceptId, $exceptId]);
        if ((int) $count['count'] >= $this->individualLimit) {
            throw new ApiError(409, 'LISTING_LIMIT_REACHED', 'Your active listing allowance is full.');
        }
    }

    private function branch(): string
    {
        return $this->intakeBranch ?? throw new ApiError(409, 'INTAKE_NOT_CONFIGURED', 'Customer review intake has not been configured.');
    }

    private function reviewSource(string $kind): array
    {
        return match ($kind) {
            'listing' => ['customer_listings', 'pending_review'],
            'agency' => ['customer_agencies', 'submitted'],
            default => throw self::missing(),
        };
    }

    private function owned(string $uid, string $id, bool $lock = false): array
    {
        return $this->store->one('SELECT * FROM customer_listings WHERE id = ? AND owner_uid = ?' . ($lock ? ' FOR UPDATE' : ''), [$id, $uid])
            ?? throw self::missing();
    }

    private function agencyRow(string $uid): ?array
    {
        return $this->store->one('SELECT * FROM customer_agencies WHERE owner_uid = ?', [$uid]);
    }

    private function listingMedia(string $uid, string $id, array $mediaIds): void
    {
        $this->store->query('DELETE FROM customer_listing_media WHERE listing_id = ?', [$id]);
        foreach ($mediaIds as $position => $mediaId) {
            $this->assertMedia($uid, $mediaId, 'listing_photo');
            $this->store->query('INSERT INTO customer_listing_media (listing_id, media_id, position) VALUES (?, ?, ?)', [$id, $mediaId, $position]);
        }
    }

    private function assertMedia(string $uid, string $id, string $purpose): void
    {
        if ($this->store->one('SELECT id FROM customer_media WHERE id = ? AND owner_uid = ? AND purpose = ?', [$id, $uid, $purpose]) === null) {
            throw new ApiError(422, 'INVALID_MEDIA', 'Use your own uploaded file of the required type.');
        }
    }

    private static function missing(): ApiError
    {
        return new ApiError(404, 'NOT_FOUND', 'The requested record was not found.');
    }

    private static function state(): ApiError
    {
        return new ApiError(409, 'INVALID_STATE', 'This action is unavailable in the current state.');
    }
}
