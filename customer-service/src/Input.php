<?php
declare(strict_types=1);
namespace Customer;

final class Input
{
    public const EVIDENCE = ['tazkiraId' => 'agency_tazkira', 'portraitId' => 'agency_portrait',
        'licenceId' => 'agency_licence', 'registrationId' => 'agency_registration'];
    public const CATEGORIES = ['villa', 'apartment', 'house', 'commercial', 'land'];
    public const PURPOSES = ['listing_photo', 'agency_tazkira', 'agency_portrait', 'agency_licence', 'agency_registration'];

    public static function fields(array $body, array $allowed): void
    {
        foreach (array_keys($body) as $key) {
            if (!in_array($key, $allowed, true)) {
                throw new ApiError(422, 'INVALID_INPUT', 'The request contains an unsupported field.');
            }
        }
    }

    public static function text(mixed $value, string $field, int $max, bool $required = false): string
    {
        if (!is_string($value) || !preg_match('//u', $value) || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $value)) {
            self::invalid($field);
        }
        $value = trim($value);
        if (preg_match_all('/./us', $value) > $max || ($required && $value === '')) {
            self::invalid($field);
        }
        return $value;
    }

    public static function phone(mixed $value, string $field = 'phone', bool $required = false): string
    {
        $value = preg_replace('/[ ().-]/', '', self::text($value, $field, 40, $required));
        if ($value === '' && !$required) {
            return '';
        }
        if (preg_match('/^(?:0?)(7\d{8})$/D', $value, $matches)) {
            return '+93' . $matches[1];
        }
        if (preg_match('/^937\d{8}$/D', $value)) {
            return '+' . $value;
        }
        if (!preg_match('/^\+[1-9]\d{7,14}$/D', $value)) {
            self::invalid($field);
        }
        return $value;
    }

    public static function id(mixed $value, string $field = 'id'): string
    {
        if (!is_string($value) || !preg_match('/^[a-f0-9]{32}$/D', $value)) {
            self::invalid($field);
        }
        return $value;
    }

    public static function enum(mixed $value, string $field, array $allowed): string
    {
        if (!in_array($value, $allowed, true)) {
            self::invalid($field);
        }
        return $value;
    }

    public static function integer(mixed $value, string $field, int $min, int $max): int
    {
        if (!is_int($value) || $value < $min || $value > $max) {
            self::invalid($field);
        }
        return $value;
    }

    public static function version(array $body, int $min = 1): int
    {
        return self::integer($body['version'] ?? null, 'version', $min, 4294967294);
    }

    public static function decimal(mixed $value, string $field, int $integerDigits = 10): string
    {
        if (!is_string($value) || !preg_match('/^(0|[1-9][0-9]{0,' . ($integerDigits - 1) . '})(?:\.([0-9]{1,2}))?$/D', $value, $parts)) {
            self::invalid($field);
        }
        return $parts[1] . '.' . str_pad($parts[2] ?? '', 2, '0');
    }

    public static function listing(array $body): array
    {
        $text = ['titleEn' => 180, 'titleDa' => 180, 'descriptionEn' => 4000, 'descriptionDa' => 4000,
            'cityEn' => 100, 'cityDa' => 100, 'districtEn' => 120, 'districtDa' => 120];
        $enums = ['category' => self::CATEGORIES, 'dealType' => ['sale', 'rent'], 'currency' => ['USD', 'AFN']];
        $numeric = ['beds' => [0, 100], 'baths' => [0, 100], 'floor' => [-10, 300]];
        self::fields($body, [...array_keys($text), ...array_keys($enums), ...array_keys($numeric), 'price', 'areaSqm', 'photoIds']);
        foreach ($text as $field => $max) {
            if (array_key_exists($field, $body)) {
                $body[$field] = self::text($body[$field], $field, $max);
            }
        }
        foreach ($enums as $field => $allowed) {
            if (isset($body[$field])) {
                $body[$field] = self::enum($body[$field], $field, $allowed);
            }
        }
        foreach ($numeric as $field => [$min, $max]) {
            if (isset($body[$field])) {
                $body[$field] = self::integer($body[$field], $field, $min, $max);
            }
        }
        foreach (['price' => 10, 'areaSqm' => 6] as $field => $digits) {
            if (isset($body[$field])) {
                $body[$field] = self::decimal($body[$field], $field, $digits);
            }
        }
        if (array_key_exists('photoIds', $body)) {
            $ids = $body['photoIds'];
            if (!is_array($ids) || !array_is_list($ids) || count($ids) > 12) {
                self::invalid('photoIds');
            }
            $ids = array_map(fn(mixed $id): string => self::id($id, 'photoIds'), $ids);
            if (count(array_unique($ids)) !== count($ids)) {
                self::invalid('photoIds');
            }
            $body['photoIds'] = $ids;
        }
        return $body;
    }

    public static function readyListing(array $fields): void
    {
        $required = [];
        foreach (['title', 'description', 'city', 'district'] as $field) {
            if (empty($fields[$field . 'En']) && empty($fields[$field . 'Da'])) {
                $required[] = $field;
            }
        }
        foreach (['dealType', 'category', 'currency', 'price', 'areaSqm', 'photoIds'] as $field) {
            if (empty($fields[$field]) || $fields[$field] === '0.00') {
                $required[] = $field;
            }
        }
        if ($required) {
            throw new ApiError(422, 'CONTENT_REQUIRED', 'Complete the listing before submitting it.', $required);
        }
    }

    public static function agency(array $body): array
    {
        $text = ['businessName' => 180, 'registrationNo' => 80, 'businessAddress' => 400,
            'representativeName' => 150, 'businessDetails' => 4000, 'businessEmail' => 254];
        self::fields($body, [...array_keys($text), ...array_keys(self::EVIDENCE), 'businessPhone']);
        foreach ($text as $field => $max) {
            if (array_key_exists($field, $body)) {
                $body[$field] = self::text($body[$field], $field, $max);
            }
        }
        if (!empty($body['businessEmail']) && !filter_var($body['businessEmail'], FILTER_VALIDATE_EMAIL)) {
            self::invalid('businessEmail');
        }
        if (array_key_exists('businessPhone', $body)) {
            $body['businessPhone'] = self::phone($body['businessPhone'], 'businessPhone');
        }
        foreach (array_keys(self::EVIDENCE) as $field) {
            if (isset($body[$field])) {
                $body[$field] = self::id($body[$field], $field);
            }
        }
        return $body;
    }

    public static function readyAgency(array $fields): void
    {
        $required = array_values(array_filter(
            ['businessName', 'businessAddress', 'representativeName', 'businessDetails', 'tazkiraId', 'portraitId', 'licenceId'],
            fn(string $field): bool => empty($fields[$field])
        ));
        if ($required) {
            throw new ApiError(422, 'CONTENT_REQUIRED', 'Complete the application and upload all evidence.', $required);
        }
    }

    public static function key(?string $key): string
    {
        if ($key === null || !preg_match('/^[A-Za-z0-9_.:-]{8,100}$/D', $key)) {
            throw new ApiError(400, 'IDEMPOTENCY_KEY_REQUIRED', 'Send a valid Idempotency-Key header.');
        }
        return $key;
    }

    private static function invalid(string $field): never
    {
        throw new ApiError(422, 'INVALID_INPUT', 'A supplied field has an invalid value.', [$field]);
    }
}
