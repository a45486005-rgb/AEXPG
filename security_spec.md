# Security Specification - UPI PayLink

## Data Invariants
1. A transaction code must be exactly 8 characters of alphanumeric characters.
2. The `status` field must only be 'pending' or 'paid'.
3. A 'paid' transaction cannot be modified again.
4. `upiId`, `amount`, and `code` are immutable after creation.
5. `createdAt` must be set to the server time during creation.
6. `updatedAt` must be set to the server time during any update.

## The Dirty Dozen Payloads
Below are payloads that must be rejected by Firestore Security Rules:

1. **Identity Spoofing**: Attempt to create a transaction with a fake `createdAt` (e.g., 2020-01-01).
2. **Resource Poisoning**: Use a 10KB string as the document ID instead of an 8-char code.
3. **State Shortcutting**: Directly create a transaction with `status: 'paid'`.
4. **Value Poisoning**: Send a negative amount or a non-numeric amount.
5. **Malicious Injection**: Add a custom field `isAdmin: true` to the transaction document.
6. **Double Spend / State Reversal**: Update a `paid` transaction back to `pending`.
7. **Immutable Breach**: Attempt to change the `amount` of an existing transaction.
8. **UPI Spoofing**: Attempt to change the `upiId` of an existing transaction.
9. **Timestamp Fraud**: Update a document without updating `updatedAt` to `request.time`.
10. **Orphaned Write**: Create a transaction without the `code` field.
11. **Type Mismatch**: Send the `amount` as a string instead of a number.
12. **Blanket Read Attack**: Attempt to list all transactions without any filters (this should be carefully handled if the app grows).

## Test Cases Plan
- Test create with valid data.
- Test create with `status: 'paid'` -> FAIL.
- Test update `status` from `pending` to `paid` -> PASS.
- Test update `status` from `paid` to `pending` -> FAIL.
- Test update immutable field `amount` -> FAIL.
- Test malformed document IDs.
