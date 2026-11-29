<?php
declare(strict_types=1);

use Customer\ApiError;
use Customer\Input;
use Customer\StaffActor;

if (!is_file(__DIR__ . '/../../customer-service/src/Bootstrap.php')) {
    fwrite(STDERR, "Customer bootstrap missing.\n");
    exit(1);
}
require __DIR__ . '/../../customer-service/src/Bootstrap.php';

function same(mixed $expected, mixed $actual, string $message): void {
    if ($expected !== $actual) {
        throw new RuntimeException($message . ': ' . var_export($actual, true));
    }
}

function denied(string $code, callable $work): void {
    try {
        $work();
    } catch (ApiError $error) {
        same($code, $error->errorCode, 'Error code');
        return;
    }
    throw new RuntimeException("Expected $code.");
}

same('+93700123456', Input::phone('0700 123 456'), 'Afghan phone normalization');
denied('INVALID_INPUT', fn() => Input::phone('0700'));
denied('INVALID_INPUT', fn() => Input::id('../uploads/file'));
same('95000.50', Input::decimal('95000.5', 'price'), 'Money uses decimal arithmetic');
denied('INVALID_INPUT', fn() => Input::decimal(95000.5, 'price'));
denied('INVALID_INPUT', fn() => Input::listing(['ownerId' => 'other']));
denied('INVALID_INPUT', fn() => Input::listing(['photoIds' => ['content://local/image']]));
denied('CONTENT_REQUIRED', fn() => Input::readyListing(Input::listing(['titleEn' => 'Draft'])));
same(true, (new StaffActor('manager-fixture', 'manager', 'south'))->allows('south'), 'Own branch');
same(false, (new StaffActor('manager-fixture', 'manager', 'south'))->allows('north'), 'Other branch');
same(true, (new StaffActor('ceo-fixture', 'ceo', null))->allows('north'), 'CEO branch');
denied('FORBIDDEN', fn() => new StaffActor('seller-fixture', 'sales', 'north'));
echo "Customer input and staff scope checks passed.\n";
