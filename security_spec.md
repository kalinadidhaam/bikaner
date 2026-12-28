# Security Specification — Kali Nadi Dhaam Bikaner

## 1. Data Invariants
1. **Default Deny**: All unspecified Firestore paths reject read/write.
2. **PII Isolation**: Full applicant records (`/registrations/{registrationId}`) contain phone, email, address, Aadhaar ref, and photograph; they are **never** readable or listable by unauthenticated users or non-admins.
3. **Public Status Lookup Safety**: `/publicStatus/{statusLookupKey}` stores only non-PII status fields (Registration ID, masked name, role, amount, masked UTR, status, remarks) and allows `get` only by exact composite key (`REGISTRATIONID_MOBILE`). `list` is strictly restricted to admins.
4. **No Self-Approval**: Applicants creating a registration MUST set `status == 'payment_verification_pending'`, `paymentStatus == 'pending'`, and `consentAccepted == true`. Age minimums (Groom >= 21, Bride >= 18) are enforced both on client and in Firestore rules.
5. **Duplicate UTR Lock**: Every registration must atomically create `/utrClaims/{utrNumber}` (`existsAfter`), and `/utrClaims` rejects overwrites/updates/deletes from non-admins, guaranteeing unique transaction reference numbers.
6. **Admin Integrity**: Only verified admin (`email_verified == true` matching bootstrapped trust owner OR listed in `/admins/{uid}`) may read registrations, approve/reject payments, edit `siteSettings`, manage `gallery`, or read `contactMessages`.
7. **Server Timestamps**: `createdAt` and `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Status Shortcutting (Create Confirmed)**: Applicant submits registration with `"status": "confirmed"` -> **DENIED**.
2. **Payment Bypass (Create Verified)**: Applicant submits registration with `"paymentStatus": "verified"` -> **DENIED**.
3. **Underage Groom**: Registration with `"role": "groom", "age": 19` -> **DENIED**.
4. **Underage Bride**: Registration with `"role": "bride", "age": 16` -> **DENIED**.
5. **Consent Missing**: Registration with `"consentAccepted": false` -> **DENIED**.
6. **Shadow Field Injection**: Registration containing extra field `"isVerified": true` -> **DENIED**.
7. **Duplicate UTR Replay**: Submitting second registration claiming existing `/utrClaims/412345678901` -> **DENIED**.
8. **Missing Atomic UTR Lock**: Creating `/registrations/KND-1` without creating matching `/utrClaims/{utr}` -> **DENIED**.
9. **PII Scraping (`list /registrations`)**: Non-admin executes collection query on `registrations` -> **DENIED**.
10. **Email Spoofing**: Unverified token (`email_verified: false`) matching admin email -> **DENIED**.
11. **Admin Self-Escalation**: Non-admin attempts `create /admins/{uid}` -> **DENIED**.
12. **Resource Poisoning / Oversized ID**: Creating registration with 200-char doc ID or >350KB photo string -> **DENIED**.
