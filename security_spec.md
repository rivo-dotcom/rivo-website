# Rivo Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Strict Admin Isolation**: All sensitive customer PII collections (`orders`, `inquiries`) and all administrative mutations (`products`, `demoWebsites`, `paymentMethods`, `settings/store`) are strictly restricted to verified administrators (`request.auth.token.email_verified == true` matching the store owner OR an allowlisted `admins/{uid}` record). Ordinary authenticated or unauthenticated customers can NEVER read orders, read inquiries, or mutate catalog/settings.
2. **Public Creation Locks**:
   - `orders/{orderId}` creation is open to customers placing real orders, strictly schema-validated, and locked to `status == 'Pending'` and `paymentStatus in ['Unpaid', 'Verification Pending']` with server timestamps (`request.time`).
   - `inquiries/{inquiryId}` creation is open to customers submitting real project inquiries, strictly schema-validated, and locked to `status == 'New'` with server timestamps (`request.time`).
3. **Public Active Reads Only**: Unauthenticated storefront visitors can only read `products` where `active == true`, `demoWebsites` where `active == true`, `paymentMethods` where `enabled == true`, and `settings/store`.
4. **Immutable Audit Fields & Strict Key Allowlists**: `createdAt` and `orderCode` cannot be mutated on update. Every document rejects unknown/shadow fields via `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
5. **No Client Privilege Escalation**: `admins/{adminUid}` allows `get` only for `request.auth.uid == adminUid` and denies `list`, `create`, `update`, and `delete`.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)

1. **Ordinary Customer Reads Orders**: Authenticated non-admin calls `getDocs(collection(db, 'orders'))` -> DENIED (`isAdmin()` fails).
2. **Ordinary Customer Reads Inquiries**: Authenticated non-admin calls `getDocs(collection(db, 'inquiries'))` -> DENIED (`isAdmin()` fails).
3. **Unverified Email Spoofing**: User with `email == 'aaravojha93@gmail.com'` and `email_verified == false` attempts admin read/write -> DENIED (`isVerifiedUser()` fails).
4. **Order Payment Status Spoofing**: Customer submits `orders/ord-1` with `paymentStatus: 'Paid'` -> DENIED (`incoming().paymentStatus in ['Unpaid', 'Verification Pending']`).
5. **Order Status Spoofing**: Customer submits `orders/ord-2` with `status: 'Delivered'` -> DENIED (`incoming().status == 'Pending'`).
6. **Inquiry Status Spoofing**: Customer submits `inquiries/inq-1` with `status: 'Archived'` -> DENIED (`incoming().status == 'New'`).
7. **Shadow Field Injection on Inquiry**: Customer submits `inquiries/inq-2` with extra field `isAdmin: true` -> DENIED (`hasOnly`).
8. **Self-Assigned Admin Escalation**: Non-admin attempts `setDoc(doc(db, 'admins', uid), { email, role: 'admin' })` -> DENIED (`allow create: if false`).
9. **Path ID Poisoning**: Attacker writes `inquiries/../../../etc` or 200-char ID -> DENIED (`isValidId()`).
10. **Non-Admin Product Mutation**: Ordinary user attempts to update `products/rivo-website-build` price to `1` -> DENIED (`isAdmin()` fails).
11. **Non-Admin Demo Website Mutation**: Ordinary user attempts to create `demoWebsites/hack` -> DENIED (`isAdmin()` fails).
12. **Client Timestamp Forgery**: Attacker creates order/inquiry with backdated client `createdAt` != `request.time` -> DENIED (`incoming().createdAt == request.time`).
