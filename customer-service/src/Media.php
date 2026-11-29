<?php
declare(strict_types=1);
namespace Customer;

final class Media
{
    public const MAX_BYTES = 8 * 1024 * 1024;

    public function __construct(private readonly Store $store) {}

    public function upload(string $uid, string $purpose, string $name, string $bytes, string $key): array
    {
        $purpose = Input::enum($purpose, 'purpose', Input::PURPOSES);
        $name = Input::text(basename(str_replace('\\', '/', $name)), 'name', 180, true);
        if (preg_match('/[\x00-\x1f\x7f]/', $name)) {
            throw new ApiError(422, 'INVALID_INPUT', 'Use a valid file name.', ['file']);
        }
        $size = strlen($bytes);
        $imageOnly = in_array($purpose, ['listing_photo', 'agency_portrait'], true);
        if ($size < 1) {
            throw new ApiError(422, 'INVALID_MEDIA', 'The uploaded file is empty.');
        }
        if ($size > ($imageOnly ? 5 * 1024 * 1024 : self::MAX_BYTES)) {
            throw new ApiError(413, 'UPLOAD_TOO_LARGE', 'The uploaded file exceeds the allowed size.');
        }
        $mime = self::mime($bytes, $purpose, $imageOnly);

        return $this->store->transaction(function () use ($uid, $purpose, $name, $bytes, $mime, $size, $key): array {
            $account = $this->store->account($uid, true);
            if ($purpose !== 'listing_photo' && $account['account_type'] !== 'company') {
                throw new ApiError(403, 'COMPANY_REQUIRED', 'This action requires a company account.');
            }
            return $this->store->once($uid, 'media.upload', $key,
                ['purpose' => $purpose, 'name' => $name, 'sha256' => hash('sha256', $bytes)],
                function () use ($uid, $purpose, $name, $bytes, $mime, $size): array {
                    $this->store->rate($uid, 'media.upload', 50, 86400);
                    $id = Store::id();
                    $this->store->query('INSERT INTO customer_media (id, owner_uid, purpose, mime, original_name, byte_size, bytes)
                        VALUES (?, ?, ?, ?, ?, ?, ?)', [$id, $uid, $purpose, $mime, $name, $size, $bytes]);
                    $row = $this->store->one('SELECT created_at FROM customer_media WHERE id = ?', [$id]);
                    return ['id' => $id, 'purpose' => $purpose, 'mime' => $mime, 'size' => $size, 'name' => $name,
                        'url' => '/customer-api/v1/uploads/' . $id, 'createdAt' => Store::time($row['created_at'])];
                }
            );
        });
    }

    public function own(string $uid, string $id): array
    {
        return $this->file($this->store->one('SELECT * FROM customer_media WHERE id = ? AND owner_uid = ?', [Input::id($id), $uid]));
    }

    public function publicPhoto(string $id): array
    {
        $row = $this->store->one("SELECT media.* FROM customer_media media WHERE media.id = ? AND media.purpose = 'listing_photo'
            AND EXISTS (SELECT 1 FROM customer_listing_media attachment JOIN customer_listings listing ON listing.id = attachment.listing_id
                WHERE attachment.media_id = media.id AND listing.owner_uid = media.owner_uid AND listing.status = 'published')", [Input::id($id)]);
        return $this->file($row);
    }

    public function evidence(StaffActor $actor, string $id): array
    {
        $id = Input::id($id);
        // Editable records point to the owner's current draft, which may differ from the reviewed submission.
        $sql = "SELECT media.* FROM customer_media media WHERE media.id = ? AND (
            (media.purpose <> 'listing_photo' AND EXISTS (
                SELECT 1 FROM customer_agency_media attachment JOIN customer_agencies record ON record.id = attachment.agency_id
                WHERE attachment.media_id = media.id AND record.owner_uid = media.owner_uid
                  AND record.status IN ('submitted','approved') AND record.branch_id IS NOT NULL
                  AND (? IS NULL OR record.branch_id = ?)
            )) OR (media.purpose = 'listing_photo' AND EXISTS (
                SELECT 1 FROM customer_listing_media attachment JOIN customer_listings record ON record.id = attachment.listing_id
                WHERE attachment.media_id = media.id AND record.owner_uid = media.owner_uid
                  AND record.status IN ('pending_review','published') AND record.branch_id IS NOT NULL
                  AND (? IS NULL OR record.branch_id = ?)
            )))";
        $branch = $actor->role === 'manager' ? $actor->branchId : null;
        return $this->file($this->store->one($sql, [$id, $branch, $branch, $branch, $branch]));
    }

    private function file(?array $row): array
    {
        if ($row === null) {
            throw new ApiError(404, 'NOT_FOUND', 'The requested file was not found.');
        }
        return ['id' => $row['id'], 'purpose' => $row['purpose'], 'mime' => $row['mime'], 'size' => (int) $row['byte_size'],
            'name' => $row['original_name'], 'bytes' => $row['bytes'], 'createdAt' => Store::time($row['created_at'])];
    }

    private static function mime(string $bytes, string $purpose, bool $imageOnly): string
    {
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
        if ($mime === 'application/pdf' && !$imageOnly && str_starts_with($bytes, '%PDF-')
            && preg_match('/%%EOF\s*\z/', substr($bytes, -1024))) {
            return $mime;
        }
        $allowed = $purpose === 'listing_photo' ? ['image/jpeg', 'image/png', 'image/webp'] : ['image/jpeg', 'image/png'];
        if (in_array($mime, $allowed, true)) {
            $size = @getimagesizefromstring($bytes);
            if (is_array($size) && ($size['mime'] ?? null) === $mime && $size[0] > 0 && $size[1] > 0
                && $size[0] <= 10000 && $size[1] <= 10000 && $size[0] * $size[1] <= 40000000) {
                return $mime;
            }
        }
        throw new ApiError(422, 'INVALID_MEDIA', 'The file contents are not an allowed image or document.');
    }
}
