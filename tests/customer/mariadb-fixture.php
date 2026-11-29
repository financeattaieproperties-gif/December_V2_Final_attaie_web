<?php
declare(strict_types=1);

use Customer\ApiError;
use Customer\Bootstrap;
use Customer\StaffActor;
use Customer\Store;

require __DIR__ . '/../../customer-service/src/Bootstrap.php';

function check(bool $allowed, string $message): void {
    if (!$allowed) {
        throw new RuntimeException($message);
    }
}

function rejects(string $code, callable $operation): void {
    try {
        $operation();
    } catch (ApiError $error) {
        check($error->errorCode === $code, "Expected $code, got " . $error->errorCode);
        return;
    }
    throw new RuntimeException("Expected $code.");
}

$serverDsn = 'mysql:host=127.0.0.1;port=3397;charset=utf8mb4';
$options = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false];
$server = new PDO($serverDsn, 'root', '', $options);
check((int) $server->query('SELECT @@port')->fetchColumn() === 3397, 'Expected the dedicated local fixture port.');
$database = 'customer_fixture_' . bin2hex(random_bytes(10));
check(preg_match('/^customer_fixture_[a-f0-9]{20}$/D', $database) === 1, 'Unsafe fixture database name.');
$server->exec("CREATE DATABASE `$database` CHARACTER SET utf8mb4");

try {
    $dsn = "$serverDsn;dbname=$database";
    $schema = new PDO($dsn, 'root', '', $options);
    $sql = file_get_contents(__DIR__ . '/../../customer-service/database/001-customer.sql');
    foreach ([1, 2] as $_) {
        foreach (preg_split('/;\s*(?:\R|$)/', $sql, -1, PREG_SPLIT_NO_EMPTY) as $statement) {
            $schema->exec($statement);
        }
    }
    $config = ['database' => ['dsn' => $dsn, 'user' => 'root', 'password' => ''],
        'intake_branch_id' => 'west', 'individual_active_limit' => 1];
    $service = Bootstrap::connect($config);
    $store = new Store($schema);
    $numbers = 'SELECT seq FROM seq_1_to_10050 ORDER BY seq';
    $mapNumber = static fn(array $row): int => (int) $row['seq'];
    check($store->page($numbers, [], 30, 9970, $mapNumber)['nextOffset'] === 10000, 'An accepted final offset is still available.');
    $lastPage = $store->page($numbers, [], 30, 10000, $mapNumber);
    check($lastPage['items'] === range(10001, 10030) && $lastPage['nextOffset'] === null, 'Do not return a continuation above 10000.');
    $alice = 'fixture-firebase-Alice';
    $buyer = 'fixture-firebase-Buyer';
    $other = 'fixture-firebase-alice';
    $company = 'fixture-firebase-Company';
    $identity = static fn(string $uid, bool $verified = true): array => ['uid' => $uid, 'email' => "$uid@example.test", 'emailVerified' => $verified];

    rejects('PROFILE_REQUIRED', fn() => $service->profile($identity($alice)));
    rejects('INVALID_INPUT', fn() => $service->saveProfile($identity($alice), ['fullName' => 'Alice', 'accountType' => 'individual', 'uid' => $buyer]));
    $first = $service->saveProfile($identity($alice, false), ['fullName' => 'Fixture Alice', 'phone' => '0700123456', 'accountType' => 'individual']);
    check($first['uid'] === $alice && $first['emailVerified'] === false && $first['phone'] === '+93700123456', 'Profile identity came from Firebase and phone normalized.');
    check($service->profile($identity($alice))['emailVerified'] === true, 'Email verification must reflect current identity data.');
    rejects('ACCOUNT_TYPE_FIXED', fn() => $service->saveProfile($identity($alice), ['accountType' => 'company']));
    foreach ([$buyer => 'individual', $other => 'individual', $company => 'company'] as $uid => $type) {
        $service->saveProfile($identity($uid), ['fullName' => 'Fixture profile', 'accountType' => $type]);
    }
    check($service->profile($identity($other))['uid'] !== $first['uid'], 'Firebase UID remains case-sensitive.');
    check($service->savePreferences($other, ['language' => 'fa', 'notificationsEnabled' => false]) === ['language' => 'fa', 'notificationsEnabled' => false], 'Preferences persist.');

    $l = $service->listings;
    $m = $service->media;
    $c = $service->community;
    $ceo = new StaffActor('fixture-ceo', 'ceo', null);
    $manager = new StaffActor('fixture-west', 'manager', 'west');
    $outsider = new StaffActor('fixture-east', 'manager', 'east');
    $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO++C1sAAAAASUVORK5CYII=');
    rejects('INVALID_MEDIA', fn() => $m->upload($alice, 'listing_photo', 'fixture.png', '<html>fake</html>', 'invalid-media'));
    rejects('COMPANY_REQUIRED', fn() => $m->upload($alice, 'agency_portrait', 'fixture.png', $png, 'invalid-acct'));
    $photo = $m->upload($alice, 'listing_photo', 'fixture.png', $png, 'photo-fixture');
    check($m->upload($alice, 'listing_photo', 'fixture.png', $png, 'photo-fixture')['id'] === $photo['id'], 'Upload retries retain the existing file.');
    check($m->own($alice, $photo['id'])['bytes'] === $png, 'Actual image bytes persisted.');
    rejects('NOT_FOUND', fn() => $m->own($other, $photo['id']));
    rejects('NOT_FOUND', fn() => $m->publicPhoto($photo['id']));
    rejects('NOT_FOUND', fn() => $service->reviewEvidence($manager, $photo['id']));

    $draft = $l->create($alice, ['titleDa' => 'خانه آزمایشی'], 'listing-draft');
    $id = $draft['id'];
    check($draft['status'] === 'draft' && $l->create($alice, ['titleDa' => 'خانه آزمایشی'], 'listing-draft')['id'] === $id, 'Draft creation is retry-safe.');
    rejects('IDEMPOTENCY_CONFLICT', fn() => $l->create($alice, ['titleEn' => 'Different'], 'listing-draft'));
    rejects('NOT_FOUND', fn() => $l->ownListing($other, $id));
    rejects('NOT_FOUND', fn() => $l->update($other, $id, ['version' => 1, 'titleEn' => 'Foreign']));
    rejects('INVALID_MEDIA', fn() => $l->create($other, ['photoIds' => [$photo['id']]], 'media-cross'));
    rejects('NOT_FOUND', fn() => $l->publicListing($id));
    rejects('CONTENT_REQUIRED', fn() => $l->submit($alice, $id, ['version' => 1], 'listing-init'));
    $listingFields = ['titleEn' => 'Fixture Villa', 'titleDa' => 'خانه آزمایشی', 'descriptionEn' => 'Fictional',
        'cityEn' => 'Kabul', 'districtEn' => 'Fixture district', 'category' => 'villa', 'dealType' => 'sale',
        'price' => '2400.12', 'currency' => 'USD', 'areaSqm' => '100', 'beds' => 2, 'photoIds' => [$photo['id']]];
    $draft = $l->update($alice, $id, ['version' => 1] + $listingFields);
    rejects('VERSION_CONFLICT', fn() => $l->update($alice, $id, ['version' => 1, 'titleEn' => 'Stale']));
    $unset = Bootstrap::connect(array_replace($config, ['individual_active_limit' => null]));
    rejects('LISTING_LIMIT_NOT_CONFIGURED', fn() => $unset->listings->submit($alice, $id, ['version' => 2], 'limit-unset'));
    $noBranch = Bootstrap::connect(array_replace($config, ['intake_branch_id' => null]));
    rejects('INTAKE_NOT_CONFIGURED', fn() => $noBranch->listings->submit($alice, $id, ['version' => 2], 'branch-unset'));

    $pending = $l->submit($alice, $id, ['version' => $draft['version']], 'submit-draft');
    check($pending['status'] === 'pending_review', 'Submitted listing enters review.');
    check($l->submit($alice, $id, ['version' => $draft['version']], 'submit-draft')['version'] === $pending['version'], 'Listing review retry is idempotent.');
    rejects('INVALID_STATE', fn() => $l->update($alice, $id, ['version' => $pending['version'], 'titleEn' => 'Changed during review']));
    rejects('NOT_FOUND', fn() => $l->publicListing($id));
    rejects('NOT_FOUND', fn() => $m->publicPhoto($photo['id']));
    check($service->reviewQueue($outsider, 'listing')['items'] === [], 'Manager cannot view other branches.');
    check($service->reviewQueue($manager, 'listing')['items'][0]['id'] === $id, 'Intake branch manager can review.');
    rejects('NOT_FOUND', fn() => $service->reviewEvidence($outsider, $photo['id']));
    check($service->reviewEvidence($manager, $photo['id'])['bytes'] === $png, 'Branch reviewer can download pending listing evidence.');
    rejects('NOT_FOUND', fn() => $service->review($outsider, 'listing', $id, ['decision' => 'approve', 'version' => $pending['version']]));
    rejects('VERSION_CONFLICT', fn() => $service->review($ceo, 'listing', $id, ['decision' => 'approve', 'version' => 1]));
    $second = $l->create($alice, $listingFields, 'second-draft');
    rejects('LISTING_LIMIT_REACHED', fn() => $l->submit($alice, $second['id'], ['version' => 1], 'second-submit'));

    $changes = $service->review($manager, 'listing', $id, ['decision' => 'request_changes', 'version' => $pending['version'], 'note' => 'Check fixture title']);
    check($changes['status'] === 'changes_requested', 'Requested changes preserve a review decision.');
    $replacementPng = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=');
    $replacementPhoto = $m->upload($alice, 'listing_photo', 'replacement.png', $replacementPng, 'photo-correction');
    $updated = $l->update($alice, $id, ['version' => $changes['version'], 'titleEn' => 'Verified Fixture Villa', 'photoIds' => [$replacementPhoto['id']]]);
    check($m->own($alice, $replacementPhoto['id'])['bytes'] === $replacementPng, 'Owner can download replacement listing photo from the correction.');
    rejects('NOT_FOUND', fn() => $service->reviewEvidence($manager, $replacementPhoto['id']));
    rejects('NOT_FOUND', fn() => $service->reviewEvidence($ceo, $replacementPhoto['id']));
    $pending = $l->submit($alice, $id, ['version' => $updated['version']], 'submit-again');
    rejects('NOT_FOUND', fn() => $service->reviewEvidence($outsider, $replacementPhoto['id']));
    check($service->reviewEvidence($manager, $replacementPhoto['id'])['bytes'] === $replacementPng, 'Branch reviewer can download the photo after resubmission.');
    $published = $service->review($ceo, 'listing', $id, ['decision' => 'approve', 'version' => $pending['version']]);
    check($published['status'] === 'published', 'Review publication is durable.');
    check($l->catalog(['q' => 'verified', 'dealType' => 'sale'], 10, 0)['items'][0]['id'] === $id, 'Catalog searches approved listings.');
    $public = $l->publicListing($id);
    foreach (['photoIds', 'version', 'reviewNote', 'ownerUid', 'ownerId', 'branchId'] as $privateField) {
        check(!array_key_exists($privateField, $public), "Catalog leaks $privateField.");
    }
    check($public['price'] === '2400.12' && $m->publicPhoto($replacementPhoto['id'])['bytes'] === $replacementPng, 'Published media and money match reviewed records.');
    check($service->reviewEvidence($manager, $replacementPhoto['id'])['bytes'] === $replacementPng, 'Branch reviewer can download published listing evidence.');

    check($c->favoriteState($buyer, $id)['saved'] === false, 'Starts unsaved.');
    $c->favorite($buyer, $id, true);
    $c->favorite($buyer, $id, true);
    check($c->favoriteState($buyer, $id)['saved'] === true && count($c->favorites($buyer, 30, 0)['items']) === 1, 'Saving is idempotent.');
    check($c->favorites($other, 30, 0)['items'] === [], 'Favorites are private.');

    $message = ['listingId' => $id, 'senderName' => 'Fixture buyer', 'senderPhone' => '+93700111222', 'message' => 'Fixture inquiry'];
    rejects('OWN_LISTING', fn() => $c->sendInquiry($alice, $message, 'invalid-self'));
    $inquiry = $c->sendInquiry($buyer, $message, 'buyer-inquiry');
    $conversation = $inquiry['id'];
    check($c->sendInquiry($buyer, $message, 'buyer-inquiry')['id'] === $conversation, 'Inquiry retry retains one conversation.');
    rejects('NOT_FOUND', fn() => $c->inquiry($other, $conversation, 30, 0));
    rejects('FORBIDDEN', fn() => $c->reply($buyer, $conversation, ['message' => 'Wrong side'], 'buyer-reply'));
    $c->reply($alice, $conversation, ['message' => 'Confirmed fixture'], 'owner-reply');
    $c->reply($alice, $conversation, ['message' => 'Confirmed fixture'], 'owner-reply');
    $details = $c->inquiry($buyer, $conversation, 30, 0);
    check($details['status'] === 'replied' && count($details['messages']['items']) === 2
        && $details['messages']['items'][1]['message'] === 'Confirmed fixture', 'Owner reply is durable and retry-safe.');
    $notification = $c->notifications($buyer, 30, 0)['items'][0];
    check($notification['kind'] === 'inquiry_reply' && $notification['readAt'] === null, 'Buyer receives reply notification.');
    rejects('NOT_FOUND', fn() => $c->read($other, $notification['id']));
    $read = $c->read($buyer, $notification['id']);
    check($read['readAt'] !== null && $c->read($buyer, $notification['id'])['readAt'] === $read['readAt'], 'Reading preserves first read time.');

    $l->status($alice, $id, ['version' => $published['version'], 'status' => 'sold']);
    rejects('NOT_FOUND', fn() => $l->publicListing($id));
    rejects('NOT_FOUND', fn() => $m->publicPhoto($replacementPhoto['id']));
    rejects('NOT_FOUND', fn() => $c->sendInquiry($buyer, $message, 'new-inquiry'));
    check($c->favorites($buyer, 30, 0)['items'] === [], 'Unpublished favorites are hidden.');
    check($l->submit($alice, $second['id'], ['version' => 1], 'second-submit')['status'] === 'pending_review', 'Terminal status frees cap.');

    rejects('COMPANY_REQUIRED', fn() => $l->agency($buyer));
    check($l->agency($company) === null, 'Company application is optional until saved.');
    $companyPhoto = $m->upload($company, 'listing_photo', 'fixture.png', $png, 'company-photo');
    $companyListing = $l->create($company, array_replace($listingFields, ['photoIds' => [$companyPhoto['id']]]), 'company-listing');
    rejects('AGENCY_APPROVAL_REQUIRED', fn() => $l->submit($company, $companyListing['id'], ['version' => 1], 'company-submit'));
    $registration = $m->upload($company, 'agency_registration', 'fixture.png', $png, 'registration-upload');
    $tazkira = $m->upload($company, 'agency_tazkira', 'fixture.png', $png, 'tazkira-upload');
    $portrait = $m->upload($company, 'agency_portrait', 'fixture.png', $png, 'portrait-upload');
    $licence = $m->upload($company, 'agency_licence', 'fixture.png', $png, 'licence-upload');
    rejects('NOT_FOUND', fn() => $service->reviewEvidence($ceo, $tazkira['id']));
    rejects('NOT_FOUND', fn() => $m->publicPhoto($tazkira['id']));
    rejects('INVALID_MEDIA', fn() => $l->saveAgency($company, ['version' => 0, 'tazkiraId' => $portrait['id']]));
    $agency = $l->saveAgency($company, ['version' => 0, 'businessName' => 'Fixture Company', 'businessAddress' => 'Fixture Address',
        'businessDetails' => 'Fictional company background', 'representativeName' => 'Fixture representative',
        'tazkiraId' => $tazkira['id'], 'portraitId' => $portrait['id'], 'registrationId' => $registration['id']]);
    rejects('CONTENT_REQUIRED', fn() => $l->submitAgency($company, ['version' => 1], 'agency-submit'));
    $agency = $l->saveAgency($company, ['version' => $agency['version'], 'licenceId' => $licence['id']]);
    $agency = $l->submitAgency($company, ['version' => $agency['version']], 'agency-submit');
    check($agency['status'] === 'submitted' && count($service->reviewQueue($manager, 'agency')['items']) === 1, 'Agency was sent to configured branch.');
    rejects('NOT_FOUND', fn() => $service->reviewEvidence($outsider, $tazkira['id']));
    check($service->reviewEvidence($manager, $licence['id'])['bytes'] === $png, 'Branch reviewer reads private agency evidence.');
    $agency = $service->review($manager, 'agency', $agency['id'], ['version' => $agency['version'], 'decision' => 'reject', 'note' => 'Replace fixture proof']);
    $replacementTazkira = $m->upload($company, 'agency_tazkira', 'replacement.png', $replacementPng, 'tazkira-correction');
    $agency = $l->saveAgency($company, ['version' => $agency['version'], 'tazkiraId' => $replacementTazkira['id']]);
    check($m->own($company, $replacementTazkira['id'])['bytes'] === $replacementPng, 'Owner can download replacement identity evidence from the correction.');
    rejects('NOT_FOUND', fn() => $service->reviewEvidence($manager, $replacementTazkira['id']));
    rejects('NOT_FOUND', fn() => $service->reviewEvidence($ceo, $replacementTazkira['id']));
    $agency = $l->submitAgency($company, ['version' => $agency['version']], 'agency-resubmit');
    rejects('NOT_FOUND', fn() => $service->reviewEvidence($outsider, $replacementTazkira['id']));
    check($service->reviewEvidence($manager, $replacementTazkira['id'])['bytes'] === $replacementPng, 'Branch reviewer can download the identity evidence after resubmission.');
    $approved = $service->review($manager, 'agency', $agency['id'], ['version' => $agency['version'], 'decision' => 'approve']);
    check($approved['status'] === 'approved' && count($approved['history']) === 4, 'Agency submissions and decisions recorded.');
    check($service->reviewEvidence($manager, $replacementTazkira['id'])['bytes'] === $replacementPng, 'Branch reviewer can download approved agency evidence.');
    check($l->submit($company, $companyListing['id'], ['version' => 1], 'company-submit')['status'] === 'pending_review', 'Agency approval is separate from publication.');
    rejects('NOT_FOUND', fn() => $l->publicListing($companyListing['id']));
    check((int) $schema->query("SELECT COUNT(*) FROM customer_review_history WHERE kind = 'listing' AND actor_kind = 'staff'")->fetchColumn() === 2,
        'Independent review audit retains staff decisions.');
    echo "Customer MariaDB lifecycle fixture passed.\n";
} finally {
    $server->exec("DROP DATABASE `$database`");
}
