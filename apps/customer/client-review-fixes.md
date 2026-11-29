# Customer web review fixes

- Customer requests retry one 401 `AUTH_INVALID` with a forced Firebase token refresh. The retry keeps the same write idempotency key. A second definitive rejection clears the current session and its private views. A provider outage remains retryable and retains the session and write key.
- Private API responses are checked against the active authentication generation before and after asynchronous work. Evidence downloads also abort when the view closes or changes and recheck the generation before triggering the download.
- Adapter tests cover token refresh, definitive rejection, stale generation, provider outage, retained idempotency keys and delayed JSON or binary responses. The browser fixture exercises a pending evidence download while a second request definitively revokes the session.
