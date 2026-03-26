# Code Audit Report

**Project:** assignment-ardhanex
**Date:** 2026-03-27
**Files reviewed:** 13 (all `.js`, `.ts`, `.json`, `.md`)

---

## 1. Data Flow Diagram

```mermaid
flowchart TD
    Client([HTTP Client])

    subgraph index.js ["index.js — Express app :3000"]
        MW[express.json middleware]
        RT["POST /api/contacts"]
        VAL[Validate name / email]
        BUILD[Build contact object + UUID]
    end

    subgraph validators.js
        VE[isValidEmail]
    end

    subgraph db-helpers.js
        RU[requireUser]
    end

    subgraph constants.js
        OS[OrderStatus]
        TS[TxnStatus]
    end

    subgraph contact-utils.ts ["contact-utils.ts (TypeScript — no build)"]
        CUE[isValidEmail ⚠ duplicate]
        FP[formatIndianPhone]
        OTP[generateOTP]
    end

    subgraph UserService ["user-service.js"]
        GP[getProfile]
        UP[updateProfile]
        DA[deactivateAccount]
    end

    subgraph OrderService ["order-service.js"]
        PO[placeOrder]
        GOH[getOrderHistory]
        CO[cancelOrder]
    end

    subgraph PaymentService ["payment-service.js"]
        CH[charge]
        RF[refund]
    end

    subgraph NotificationService ["notification-service.js"]
        SE[sendEmail]
        SS[sendSMS]
        UPR[updatePreferences]
    end

    subgraph AnalyticsService ["analytics-service.js"]
        TE[trackEvent]
        GUS[getUserStats]
        GR[generateReport]
    end

    DB[(Database)]
    GW([Payment Gateway])
    MAIL([Mailer])
    SMS([SMS Provider])

    Client -->|POST /api/contacts| MW --> RT
    RT --> VAL
    VAL -->|isValidEmail| VE
    VAL -->|invalid| Client
    VAL -->|valid| BUILD
    BUILD -->|201 + contact| Client

    GP & UP & DA & PO & GOH & CO & CH & RF & SE & SS & UPR & TE & GUS & GR -->|requireUser| RU
    RU --> DB

    PO & CO -->|OrderStatus| OS
    CH & RF & GUS -->|TxnStatus| TS

    GP & UP & DA --> DB
    PO & GOH & CO --> DB
    CH & RF --> DB
    CH & RF --> GW
    SE & SS & UPR --> DB
    SE --> MAIL
    SS --> SMS
    TE & GUS & GR --> DB
```

---

## 2. Function Quality Ratings

### `index.js`
| Function | Rating | Notes |
|---|---|---|
| Route handler `POST /api/contacts` | **Needs work** | Inline validation should be middleware or a named function; no try-catch — unexpected errors can leak stack traces via Express default handler; `req.body` is not null-guarded against non-JSON content types |

### `validators.js`
| Function | Rating | Notes |
|---|---|---|
| `isValidEmail` | **Good** | Simple, focused, trims internally, has JSDoc |

### `db-helpers.js`
| Function | Rating | Notes |
|---|---|---|
| `requireUser` | **Good** | Clean DRY helper, clear error, has JSDoc. Internal variable still named `usr` — not a bug, but inconsistent with the rest of the codebase |

### `constants.js`
| Export | Rating | Notes |
|---|---|---|
| `OrderStatus` | **Good** | Eliminates stringly-typed statuses. Missing `DELIVERED`, `PROCESSING`, `FAILED` for a real-world flow |
| `TxnStatus` | **Good** | Same. Missing `PENDING`, `FAILED` states |

### `contact-utils.ts`
| Function | Rating | Notes |
|---|---|---|
| `isValidEmail` | **Bad** | Exact duplicate of `validators.js:isValidEmail`. Two sources of truth that can silently drift. Has no build tooling so it is dead at runtime |
| `formatIndianPhone` | **Good** | Handles `+91`, `0`, and bare 10-digit formats; validates leading digit range `[6-9]`; clean ternary normalization |
| `generateOTP` | **Good** | Cryptographically secure; rejection sampling correctly avoids modulo bias |

### `user-service.js`
| Function | Rating | Notes |
|---|---|---|
| `getProfile` | **Good** | Explicit field allowlist prevents leaking internal DB fields |
| `updateProfile` | **Needs work** | No validation on update values — an empty string `name` can be saved; mutates the DB object in place before saving (no clone) |
| `deactivateAccount` | **Good** | Soft-delete pattern, returns updated record, uses `requireUser` |

### `order-service.js`
| Function | Rating | Notes |
|---|---|---|
| `placeOrder` | **Good** | Checks `active` flag, uses `OrderStatus` constants |
| `getOrderHistory` | **Good** | Parallel DB fetch; lexicographic ISO sort avoids `Date` allocations |
| `cancelOrder` | **Good** | Ownership check + status guard; uses constants |

### `payment-service.js`
| Function | Rating | Notes |
|---|---|---|
| `charge` | **Needs work** | No validation that `amount > 0` — zero or negative charges reach the gateway; `result.status` is stored verbatim without validating it is a known `TxnStatus` value; no idempotency key |
| `refund` | **Good** | Ownership check, status guard, uses `TxnStatus` constants |

### `notification-service.js`
| Function | Rating | Notes |
|---|---|---|
| `sendEmail` | **Good** | Parallel user + prefs fetch; respects `emailOptOut` |
| `sendSMS` | **Good** | Parallel fetch; phone presence check; respects `smsOptOut` |
| `updatePreferences` | **Needs work** | Spread-merges arbitrary input — unknown keys (e.g. `isAdmin: true`) are silently persisted; inconsistently uses `requireUser` while `sendEmail`/`sendSMS` do inline checks |

### `analytics-service.js`
| Function | Rating | Notes |
|---|---|---|
| `trackEvent` | **Good** | Clean, single-responsibility |
| `getUserStats` | **Good** | Parallel fetch for all three data sources; single-pass reduce |
| `generateReport` | **Good** | Clean event-count aggregation |

### `index.test.js`
| Suite | Rating | Notes |
|---|---|---|
| `POST /api/contacts` (6 tests) | **Good** | Covers happy path, missing fields, invalid email, optional phone, combined errors, and UUID format. Missing: malformed JSON body, non-string type coercion (e.g. `name: 123`) |

### `hello-claude.js`
| Function | Rating | Notes |
|---|---|---|
| `greet` | **Bad** | Dead code — exported but never imported. Violates CLAUDE.md: uses semicolons, no JSDoc |

---

## 3. Bugs, Dead Code, and Security Issues

### Bugs

| # | File | Location | Description |
|---|---|---|---|
| B1 | `index.js` | Line 9 | `req.body` is destructured without a null guard. When `Content-Type` is not `application/json`, Express sets `req.body` to `undefined`, causing `TypeError: Cannot destructure property 'name' of undefined`. The `express.json()` middleware does not reject non-JSON requests — it just skips parsing. |
| B2 | `index.js` | Lines 8–34 | No `try-catch` around the route handler. Any unhandled throw (e.g., from `uuidv4()` or a middleware fault) will fall through to Express's default error handler, which can expose a full stack trace in development mode — violating the CLAUDE.md "no stack traces in responses" rule. |
| B3 | `payment-service.js` | Line 21 | `charge(userId, orderId, amount)` has no guard on `amount`. Passing `0`, `-500`, or `NaN` reaches the payment gateway unchecked. |
| B4 | `payment-service.js` | Line 35 | `txn.status = result.status` stores the raw gateway response status without validating it is a known `TxnStatus` value. A malformed gateway response could persist an unexpected status string. |
| B5 | `contact-utils.ts` | — | File has no `tsconfig.json` or build step. It is never compiled or required by any JS file. `isValidEmail` here and in `validators.js` will silently diverge if either is modified. |
| B6 | `db-helpers.js` | Line 8 | Internal variable named `usr` was not renamed during the batch rename. Not a runtime bug, but creates a naming inconsistency. |

### Dead Code

| File | Why it's dead |
|---|---|
| `hello-claude.js` | Exports `greet` but nothing in the project imports it. Predates the Express app and was never integrated. |
| `contact-utils.ts` | No `tsconfig.json`, no build script, and no JS file requires it. All three exports are unreachable at runtime. |

### Security Issues

| # | Severity | File | Description |
|---|---|---|---|
| S1 | High | `index.js` | No rate limiting. `POST /api/contacts` can be called unlimited times, enabling enumeration and spam. |
| S2 | High | `index.js` | No global error handler. Express's default handler may include stack traces in non-production environments. |
| S3 | Medium | `payment-service.js` | No `amount > 0` check before charging. Negative amounts could trigger unexpected gateway behaviour. |
| S4 | Medium | `notification-service.js` | `updatePreferences` accepts and persists arbitrary keys via object spread. An attacker with access to this endpoint could write unexpected fields to the preferences record. |
| S5 | Medium | `index.js` | Phone field on the contact is stored with no validation or sanitization. Arbitrary strings of any length are accepted. |
| S6 | Low | All services | `throw new Error('...')` messages contain business logic details (e.g. `'User account is not eligible to place orders'`). If any service is wired to an HTTP layer without its own error handler, these messages reach the client verbatim. |
| S7 | Low | `index.js` | No `Content-Type` enforcement — requests with no or wrong content type bypass JSON parsing silently (related to B1). |

---

## 4. Overall Code Quality: 6.5 / 10

**Strengths**
- Clear separation of concerns: shared helpers (`db-helpers`, `constants`, `validators`) eliminate repetition
- Consistent use of `async/await` throughout — no callbacks
- Parallel DB fetches in `NotificationService` and `OrderService` where beneficial
- Response envelope (`{ success, data?, error? }`) matches CLAUDE.md
- Status constants (`OrderStatus`, `TxnStatus`) prevent stringly-typed bugs
- OTP generation is cryptographically sound with rejection sampling
- JSDoc present on every function
- Tests cover all branches of the one tested route

**Weaknesses**
- Project is entirely JavaScript; CLAUDE.md mandates TypeScript strict mode — zero compliance
- No TypeScript tooling (`tsconfig.json`, `ts-node`, build script) despite a `.ts` file being present
- No error-handling middleware — security and reliability gap
- No rate limiting or authentication on any route
- Two sources of truth for email validation (`validators.js` vs `contact-utils.ts`)
- Dead files (`hello-claude.js`, `contact-utils.ts`) add noise
- `PaymentService.charge` missing amount validation
- `NotificationService.updatePreferences` accepts arbitrary input keys

---

## 5. Prioritized Fix Plan

### High Priority

| # | Task | File(s) | Reason |
|---|---|---|---|
| H1 | Add global error-handling middleware to `index.js` | `index.js` | Prevents stack trace leakage; fixes B2/S2; required by CLAUDE.md |
| H2 | Add `req.body` null guard before destructuring | `index.js` | Fixes crash B1 on non-JSON requests |
| H3 | Validate `amount > 0` in `PaymentService.charge` | `payment-service.js` | Fixes B3/S3 — financial correctness |
| H4 | Set up `tsconfig.json` and migrate JS files to TypeScript | All service + utility files | Core CLAUDE.md requirement; enables type safety across the codebase |

### Medium Priority

| # | Task | File(s) | Reason |
|---|---|---|---|
| M1 | Delete `contact-utils.ts` and add a compiled TS equivalent once build tooling exists; or remove `isValidEmail` from it and import from the shared source | `contact-utils.ts`, `validators.js` | Fixes B5; eliminates dual source of truth |
| M2 | Add a field allowlist in `updatePreferences` | `notification-service.js` | Fixes S4 — prevents arbitrary key injection |
| M3 | Validate and sanitize `phone` in the contacts route | `index.js` | Fixes S5 |
| M4 | Add rate-limiting middleware (`express-rate-limit`) | `index.js` | Fixes S1 |
| M5 | Validate `result.status` against known `TxnStatus` values in `charge` | `payment-service.js` | Fixes B4 — prevents corrupt gateway data persisting |
| M6 | Add input validation to `updateProfile` (no empty string for name) | `user-service.js` | Fixes silent bad-data write |

### Low Priority

| # | Task | File(s) | Reason |
|---|---|---|---|
| L1 | Delete `hello-claude.js` | `hello-claude.js` | Dead code, style violations |
| L2 | Rename `usr` → `currentUser` inside `db-helpers.js` | `db-helpers.js` | Consistency with rest of codebase (B6) |
| L3 | Add missing statuses to `constants.js` (`DELIVERED`, `PROCESSING`, `FAILED`) | `constants.js` | Completeness for real-world order/payment flows |
| L4 | Add test: malformed JSON body returns 400 | `index.test.js` | Covers B1 once fixed |
| L5 | Add test: non-string field types (e.g. `name: 123`) | `index.test.js` | Covers type-coercion edge case |
| L6 | Add `Content-Type: application/json` enforcement middleware | `index.js` | Fixes S7; makes B1 impossible |
