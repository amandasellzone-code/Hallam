# Marketflow - Manual Test Checklist

## Build checks

- [ ] `npx tsc --noEmit`
- [ ] `npm run build`
- [ ] App loads on localhost
- [ ] No visible console error on first load

## Public pages

- [ ] Landing page loads
- [ ] Login page loads
- [ ] Register page loads
- [ ] Forgot password page loads
- [ ] Terms page loads
- [ ] Privacy page loads

## Auth flow

- [ ] Login with valid user
- [ ] Login with invalid credentials shows error
- [ ] Register form validates required fields
- [ ] Password validation works

## User pages

- [ ] Dashboard loads
- [ ] Profile page loads
- [ ] Edit profile page loads
- [ ] Settings page loads
- [ ] Language modal opens
- [ ] Tutorial modal opens
- [ ] 2FA modal opens
- [ ] Change password modal opens
- [ ] Account security modal opens

## Wallet

- [ ] Wallet page loads
- [ ] Deposit modal opens
- [ ] Withdrawal modal opens
- [ ] Payment methods page loads
- [ ] Payment method edit form opens

## KYC

- [ ] KYC page loads
- [ ] KYC form validates required fields
- [ ] Upload fields still work
- [ ] Pending/approved/rejected status displays correctly

## Records

- [ ] Records page loads
- [ ] Transactions display correctly
- [ ] Empty state displays correctly

## VIP

- [ ] VIP page loads
- [ ] Current VIP level displays correctly
- [ ] Upgrade request flow opens
- [ ] VIP limits display correctly

## Trades

- [ ] Trades page loads
- [ ] Offers display correctly
- [ ] KYC restriction still works
- [ ] VIP limit restriction still works
- [ ] Buy lot action still works
- [ ] Balance calculation remains correct
- [ ] Profit calculation remains correct
- [ ] Fulfillment flow still works

## Admin

- [ ] Admin dashboard loads
- [ ] Admin users page loads
- [ ] Admin transactions page loads
- [ ] Admin KYC page loads
- [ ] Admin support page loads
- [ ] Stub/admin placeholder functions identified

## Mobile layout

- [ ] Bottom navigation works
- [ ] Header profile menu works
- [ ] Notification dropdown works
- [ ] Mobile menu opens/closes
- [ ] Pages remain scrollable