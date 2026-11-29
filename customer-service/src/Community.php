<?php
declare(strict_types=1);
namespace Customer;

final class Community
{
    public function __construct(private readonly Store $store, private readonly Listings $listings) {}

    public function favorites(string $uid, int $limit, int $offset): array
    {
        $this->store->account($uid);
        return $this->store->page("SELECT listing.* FROM customer_favorites saved JOIN customer_listings listing ON listing.id = saved.listing_id
            WHERE saved.owner_uid = ? AND listing.status = 'published' ORDER BY saved.created_at DESC, listing.id DESC",
            [$uid], $limit, $offset, fn(array $row): array => $this->listings->listing($row, true));
    }

    public function favorite(string $uid, string $id, bool $saved): array
    {
        $id = Input::id($id);
        return $this->store->transaction(function () use ($uid, $id, $saved): array {
            $this->store->account($uid, true);
            if ($saved) {
                $this->publicRecord($id);
                $this->store->query('INSERT INTO customer_favorites (owner_uid, listing_id) VALUES (?, ?)
                    ON DUPLICATE KEY UPDATE listing_id = VALUES(listing_id)', [$uid, $id]);
            } else {
                $this->store->query('DELETE FROM customer_favorites WHERE owner_uid = ? AND listing_id = ?', [$uid, $id]);
            }
            return ['listingId' => $id, 'saved' => $saved];
        });
    }

    public function favoriteState(string $uid, string $id): array
    {
        $this->store->account($uid);
        $this->listings->publicListing($id);
        $saved = $this->store->one('SELECT listing_id FROM customer_favorites WHERE owner_uid = ? AND listing_id = ?', [$uid, $id]) !== null;
        return ['listingId' => $id, 'saved' => $saved];
    }

    public function inquiries(string $uid, int $limit, int $offset): array
    {
        $this->store->account($uid);
        return $this->store->page('SELECT * FROM customer_inquiries WHERE buyer_uid = ? OR owner_uid = ? ORDER BY updated_at DESC, id DESC',
            [$uid, $uid], $limit, $offset, fn(array $row): array => $this->conversation($uid, $row));
    }

    public function inquiry(string $uid, string $id, int $limit, int $offset): array
    {
        $id = Input::id($id);
        return $this->conversation($uid, $this->participating($uid, $id)) + [
            'messages' => $this->store->page('SELECT * FROM customer_messages WHERE inquiry_id = ? ORDER BY created_at ASC, id ASC',
                [$id], $limit, $offset, $this->message(...)),
        ];
    }

    public function sendInquiry(string $uid, array $input, string $key): array
    {
        Input::fields($input, ['listingId', 'senderName', 'senderPhone', 'message']);
        $data = [
            'listingId' => Input::id($input['listingId'] ?? null, 'listingId'),
            'senderName' => Input::text($input['senderName'] ?? null, 'senderName', 150, true),
            'senderPhone' => Input::phone($input['senderPhone'] ?? null, 'senderPhone', true),
            'message' => Input::text($input['message'] ?? null, 'message', 3000, true),
        ];

        return $this->store->transaction(function () use ($uid, $data, $key): array {
            $this->store->account($uid, true);
            return $this->store->once($uid, 'inquiry.send', $key, $data, function () use ($uid, $data): array {
                $listing = $this->publicRecord($data['listingId']);
                $owner = $listing['owner_uid'];
                if ($owner === $uid) {
                    throw new ApiError(422, 'OWN_LISTING', 'You cannot inquire about your own listing.');
                }
                $this->store->rate($uid, 'inquiry.send', 10, 3600);
                $fields = Store::decode($listing['fields_json']);
                $title = ($fields['titleEn'] ?? '') ?: $fields['titleDa'];
                $id = Store::id();
                $this->store->query('INSERT INTO customer_inquiries (id, listing_id, buyer_uid, owner_uid, listing_title, sender_name, sender_phone, message)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [$id, $data['listingId'], $uid, $owner, $title, $data['senderName'], $data['senderPhone'], $data['message']]);
                $this->store->query("INSERT INTO customer_messages (id, inquiry_id, direction, message) VALUES (?, ?, 'buyer', ?)",
                    [Store::id(), $id, $data['message']]);
                $this->store->notify($owner, 'inquiry_received', $id);
                return $this->conversation($uid, $this->participating($uid, $id));
            });
        });
    }

    public function reply(string $uid, string $id, array $input, string $key): array
    {
        $id = Input::id($id);
        Input::fields($input, ['message']);
        $message = Input::text($input['message'] ?? null, 'message', 3000, true);

        return $this->store->transaction(function () use ($uid, $id, $message, $key): array {
            $this->store->account($uid, true);
            return $this->store->once($uid, 'inquiry.reply:' . $id, $key, ['message' => $message], function () use ($uid, $id, $message): array {
                $row = $this->participating($uid, $id, true);
                if ($row['owner_uid'] !== $uid) {
                    throw new ApiError(403, 'FORBIDDEN', 'Only the listing owner can reply.');
                }
                $this->store->rate($uid, 'inquiry.reply', 30, 3600);
                $messageId = Store::id();
                $this->store->query("INSERT INTO customer_messages (id, inquiry_id, direction, message) VALUES (?, ?, 'owner', ?)",
                    [$messageId, $id, $message]);
                $this->store->query("UPDATE customer_inquiries SET status = 'replied', updated_at = CURRENT_TIMESTAMP(6) WHERE id = ?", [$id]);
                $this->store->notify($row['buyer_uid'], 'inquiry_reply', $id);
                return $this->message($this->store->one('SELECT * FROM customer_messages WHERE id = ?', [$messageId]));
            });
        });
    }

    public function notifications(string $uid, int $limit, int $offset): array
    {
        $this->store->account($uid);
        return $this->store->page('SELECT * FROM customer_notifications WHERE owner_uid = ? ORDER BY created_at DESC, id DESC',
            [$uid], $limit, $offset, $this->notification(...));
    }

    public function read(string $uid, string $id): array
    {
        $id = Input::id($id);
        $this->store->query('UPDATE customer_notifications SET read_at = COALESCE(read_at,CURRENT_TIMESTAMP(6)) WHERE owner_uid = ? AND id = ?', [$uid, $id]);
        $row = $this->store->one('SELECT * FROM customer_notifications WHERE owner_uid = ? AND id = ?', [$uid, $id]);
        return $this->notification($row ?? throw self::missing());
    }

    private function participating(string $uid, string $id, bool $lock = false): array
    {
        return $this->store->one('SELECT * FROM customer_inquiries WHERE id = ? AND (buyer_uid = ? OR owner_uid = ?)' . ($lock ? ' FOR UPDATE' : ''),
            [$id, $uid, $uid]) ?? throw self::missing();
    }

    private function publicRecord(string $id): array
    {
        return $this->store->one("SELECT * FROM customer_listings WHERE id = ? AND status = 'published' LOCK IN SHARE MODE", [$id])
            ?? throw self::missing();
    }

    private function conversation(string $uid, array $row): array
    {
        return ['id' => $row['id'], 'listingId' => $row['listing_id'], 'listingTitle' => $row['listing_title'],
            'direction' => $row['owner_uid'] === $uid ? 'received' : 'sent', 'senderName' => $row['sender_name'],
            'senderPhone' => $row['sender_phone'], 'message' => $row['message'], 'status' => $row['status'],
            'createdAt' => Store::time($row['created_at']), 'updatedAt' => Store::time($row['updated_at'])];
    }

    private function message(array $row): array
    {
        return ['id' => $row['id'], 'direction' => $row['direction'], 'message' => $row['message'], 'createdAt' => Store::time($row['created_at'])];
    }

    private function notification(array $row): array
    {
        return ['id' => $row['id'], 'kind' => $row['kind'], 'targetId' => $row['target_id'],
            'createdAt' => Store::time($row['created_at']), 'readAt' => Store::time($row['read_at'])];
    }

    private static function missing(): ApiError
    {
        return new ApiError(404, 'NOT_FOUND', 'The requested record was not found.');
    }
}
