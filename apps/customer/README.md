# Customer web

The customer website runs under `/customer/`. The discovery page is available to guests. Account pages use Firebase Email/Password or Google sign-in, with email verification enforced for protected actions by the customer API.

## Run locally

From the repository root:

```powershell
npm ci
npm run customer:dev -- --host 127.0.0.1
```

Use the Vite URL followed by `/customer/`. The development server forwards `/api` and `/customer-api` to the local PHP server on port 8888. Follow the [Customer API guide](../../docs/api/customer-v1.md) to set up the dedicated V2 customer database and PHP configuration. Use only disposable V2 data for local tests.

## Firebase and deployment

The app initializes Firebase under the name `attaie-customer`. To override the checked-in web app settings, define all four public Firebase web settings in the build environment:

- `VITE_CUSTOMER_FIREBASE_API_KEY`
- `VITE_CUSTOMER_FIREBASE_AUTH_DOMAIN`
- `VITE_CUSTOMER_FIREBASE_PROJECT_ID`
- `VITE_CUSTOMER_FIREBASE_APP_ID`

Enable Email/Password and Google in the Firebase project and authorize the V2 testing hostname. The PHP verifier must trust the same Firebase project. The public web settings are designed to be included in the browser bundle. Keep service credentials and the PHP configuration private. The customer Google provider uses standard authentication scopes.

`VITE_CUSTOMER_AUTH_EMULATOR` accepts a loopback HTTP URL during Vite development only. The deployed PHP verifier expects a genuine Firebase token.

```powershell
npx tsc --noEmit -p apps/customer/tsconfig.json
npm run build:customer
npx vitest run --config tests/customer-web/vitest.config.ts
node tests/customer-web/browser.mjs
```

The build writes `public/customer/` for inclusion in the V2 staging build. Use the [V2 staging package](../../docs/deployment/2026-11-28-cpanel-and-android.md) for deployment, including the customer API, the SPA rewrite, and the separate database setup. Keep the public property and project links pointed at their existing website detail pages.

The browser fixture intercepts the Firebase identity and customer API requests with disposable data. It checks UI routes, authorized headers, registration, verification, reset, saved listings, listing drafts and review, agency uploads, inquiries, notifications, and mobile Dari layout. It uses installed Microsoft Edge by default. Set `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome. Set `CUSTOMER_WEB_SCREENSHOTS` to an output directory to capture desktop and mobile screenshots.

For hosted acceptance, use dedicated test accounts to verify actual Firebase email delivery and Google sign-in. Verify staff intake and moderation using the same isolated customer store. Both account types are free. The configured Individual allowance and review intake branch control listing submission. The customer API accepts replies from the listing owner.
