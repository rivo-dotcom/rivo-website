# Rivo Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: All unspecified Firestore paths are denied for both reads and writes.
2. **Catalog Integrity (`products/{productId}`)**:
   - Unauthenticated visitors can only `get` or `list` products where `active == true`.
   - Only a verified Rivo admin (`email_verified == true` and matching bootstrapped owner email or `admins/{uid}` record) can create, update, delete, or read inactive products.
   - Product prices must be positive finite numbers (`> 0 && <= 5000000`), strings strictly bounded, arrays bounded (`deliverables <= 10`, `variants <= 6`), and timestamps locked to `request.time` with `createdAt` immutable.
3. **Order PII Isolation (`orders/{orderId}`)**:
   - Orders contain customer PII (`customerEmail`, `customerPhone`, `shippingAddress`, `projectBrief`).
   - `get`, `list`, `update`, and `delete` on `orders` are strictly restricted to verified admins.
   - Public checkout `create` is allowed only when all required keys are present with zero extra shadow keys, `status == 'Pending'`, `orderCode` matches `^RIVO-[A-Z0-9]{4,10}$`, `items` is non-empty and bounded (`<= 20`), `totalInr > 0`, and timestamps equal `request.time`.
   - Admin `update` may only modify `status` and `updatedAt` (all customer details, items, totals, briefs, addresses, and `createdAt` remain immutable).
4. **Admin Escalation Prevention (`admins/{adminUid}`)**:
   - No client-side creates, updates, deletes, or list queries are permitted on `admins`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: Auth token with `email == 'aaravojha93@gmail.com'` and `email_verified == false` attempting to list `orders`.
2. **Public PII Scrape (List)**: Unauthenticated or non-admin user attempting `list` on `/orders`.
3. **Public PII Read (Get)**: Unauthenticated or non-admin user attempting `get` on `/orders/order_123`.
4. **Order Shadow Field Injection**: Public `create` on `/orders/ord_1` including extra ghost field `isPaid: true` or `role: 'admin'`.
5. **Order Status Shortcutting**: Public `create` on `/orders/ord_2` setting `status: 'Completed'` instead of `'Pending'`.
6. **Order Timestamp Forgery**: Public `create` on `/orders/ord_3` passing a client-forged `createdAt` timestamp instead of `request.time`.
7. **Order Path ID Poisoning**: Public `create` on `/orders/bad$id!with*spaces` or a >128 char document ID.
8. **Order Oversized Payload / Denial of Wallet**: Public `create` with a 5000-char `customerName` or 50 items in `items`.
9. **Non-Admin Catalog Tampering**: Regular signed-in user attempting `create` or `update` on `/products/prod_1`.
10. **Public Read of Hidden Product**: Unauthenticated user attempting `get` on an inactive (`active: false`) product.
11. **Admin Order Immutability Violation**: Admin attempting to modify `totalInr` or `customerEmail` during an order `update`.
12. **Self-Admin Privilege Escalation**: Signed-in non-admin user attempting `create` on `/admins/{theirUid}` with `{ role: 'admin' }`.
