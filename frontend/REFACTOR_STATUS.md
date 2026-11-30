# Marketflow Refactor Status

## Goal

Reduce App.tsx monolith by extracting pages, hooks, and feature modules without changing business logic.

## Completed

- [x] Extracted `useTranslation`
- [x] Extracted `ProfilePage`
- [x] Extracted `EditProfilePage`
- [x] Extracted `SettingsPage`
- [x] Fixed SettingsPage 2FA bug
- [x] Added SettingsPage language modal
- [x] Added SettingsPage tutorial modal
- [x] Extracted `DashboardPage`
- [x] Extracted `RecordsPage`
- [x] Extracted `KYCPage`

## Current App.tsx size

- Original: ~8500 lines
- Current: ~5716 lines
- Removed: ~2800 lines
- Progress: ~68%

## Next extractions

- [ ] `VIPPage`
- [ ] `PaymentMethodsPage`
- [ ] `TradesPage`
- [ ] Public/auth pages
- [ ] Remaining admin pages/stubs

## Safe rules

- Do not change business logic during extraction.
- Move code first, optimize later.
- Keep imports and routes stable.
- Run checks after each extraction:
  - `npx tsc --noEmit`
  - `npm run build`
  - Browser smoke test

## Risk areas

### TradesPage

High risk because it touches:

- KYC restrictions
- VIP limits
- Wallet balance
- Trade purchase
- Profits
- Transaction history
- Fulfillment approval
- Store/localStorage state

### Admin pages

Medium risk because some functions may be stubs or partially restored.

### Auth pages

Medium risk because they affect login, registration, password reset, and verification flows.