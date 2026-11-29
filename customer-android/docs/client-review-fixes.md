# Android customer client review fixes

These changes address the Android findings in the [independent client review](../../docs/verification/2026-11-28/client-review.md).

- The customer API retries an authenticated 401 once with a refreshed Firebase token. Both attempts use the same HTTP body and idempotency key. A second 401 with `AUTH_INVALID` clears the requesting login's stored credential and private screen state. A temporary 503 remains retryable, and a delayed response from an older login cannot expire a newer login.
- The search price range has a USD or AFN selector and compares the original decimal amounts only within that currency. Price sorting groups records by currency, with the selected currency first, and sorts each group by its own amounts. The app applies no currency conversion.
- The listing editor can switch between English and Dari text. Each required text field may be filled in either language. Switching preserves both versions and the submission summary displays the available title and location.

Regression tests cover the confirmed-invalid and temporarily unavailable credential responses, same-user relogin isolation, recovery state after revocation, decimal sorting and ranges for both currencies, and submission validation for a single-language listing. See `CustomerCredentialRetryTest` and `SessionSafetyTest`. These tests use fictional data. Confirm hosted V2 and Firebase behavior separately with disposable test accounts.
