# AI Refactor Rules

## Main rule

Do not change business logic. Only move code into separate files.

## During extraction

When extracting a page from `App.tsx`:

1. Copy the full component exactly.
2. Move it to the correct feature folder.
3. Add missing imports used by that component.
4. Export the component as default.
5. Import it in `App.tsx`.
6. Replace the local component usage with the imported component.
7. Delete the old local component from `App.tsx`.
8. Run:
   - `npx tsc --noEmit`
   - `npm run build`

## Do not do yet

- Do not optimize state logic.
- Do not rename routes.
- Do not change localStorage keys.
- Do not change store functions.
- Do not change profit calculations.
- Do not change KYC restrictions.
- Do not change VIP limits.
- Do not change admin permissions.

## Naming

Use default exports for extracted pages:

```tsx
export default function VIPPage() {
  ...
}