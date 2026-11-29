# Customer design tokens

Private versioned shared package, following the recovered enterprise target: one repository, independently deployable applications and shared versioned packages.

The owner specified these six colors on 2026-11-28. Neutral surfaces dominate; blue is the primary action color; green is used sparingly for positive states. This supersedes the original master prompt's green primary CTA rule. On the exact blue background, use the dark ink token for normal-size button labels to preserve contrast; do not assume white labels pass normal-text contrast.

The revised landing prototypes import `tokens.json` directly. Future property discovery, project details, inquiries, authentication and customer workspace implementations should consume this same contract. Native Kotlin uses equivalent native tokens and component relationships; no Android source or its concurrent production-preparation work was changed here. A native token-generation/integration step is still required before claiming cross-platform implementation parity.

This package currently supplies tokens, not a finished component library or customer application. Existing staff UI Variant 1 and its role/session behavior remain separate. Public website `/`, customer app `/customer/` under planned `apps/customer`, and staff `/portal/`/department routes are distinct applications under the recovered architecture.
