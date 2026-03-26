# Ardhanex Assignment

A Node.js/Express REST API with service-layer architecture, input validation, and WhatsApp integration.

## Project Structure

```
├── index.js                  # Express app — POST /api/contacts
├── validators.js             # Shared input validators
├── db-helpers.js             # Shared DB utility (requireUser)
├── constants.js              # OrderStatus and TxnStatus enums
├── contact-utils.ts          # TypeScript utilities: email, phone, OTP
├── user-service.js           # User profile management
├── order-service.js          # Order lifecycle
├── payment-service.js        # Payments and refunds
├── notification-service.js   # Email and SMS notifications
├── analytics-service.js      # Event tracking and reporting
├── whatsapp-service.js       # Meta Cloud API WhatsApp integration
├── index.test.js             # Jest tests for the contacts API
├── audit-report.md           # Code quality audit report
└── .claude/
    └── skills/
        └── deploy-test/      # Claude Code deploy skill
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
npm install
```

### Running the server

```bash
npm start
```

Server starts on [http://localhost:3000](http://localhost:3000).

### Running tests

```bash
npm test
```

## API Reference

### POST /api/contacts

Creates a new contact.

**Request body**

| Field   | Type   | Required | Description              |
|---------|--------|----------|--------------------------|
| `name`  | string | Yes      | Contact name             |
| `email` | string | Yes      | Valid email address      |
| `phone` | string | No       | Phone number (any format)|

**Success response — 201**

```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Alice",
    "email": "alice@example.com",
    "phone": "555-1234"
  }
}
```

**Error response — 400**

```json
{
  "success": false,
  "error": [
    { "field": "email", "message": "email must be a valid email address" }
  ]
}
```

## Services

| Service | Responsibility |
|---|---|
| `UserService` | Get profile, update profile, deactivate account |
| `OrderService` | Place order, order history, cancel order |
| `PaymentService` | Charge, refund |
| `NotificationService` | Send email, send SMS, manage preferences |
| `AnalyticsService` | Track events, user stats, generate reports |

## WhatsApp Integration

Uses the Meta Cloud API (v22.0) to send template messages.

```js
const { sendWhatsAppTemplate } = require('./whatsapp-service')

await sendWhatsAppTemplate({
  phoneNumberId: 'YOUR_PHONE_NUMBER_ID',
  accessToken: process.env.META_ACCESS_TOKEN,
  recipientPhone: '+919876543210',
  templateName: 'order_confirmation',
  language: { code: 'en_US' },
})
```

Requires a pre-approved template in your WhatsApp Business account.

## Environment Variables

| Variable | Description |
|---|---|
| `META_ACCESS_TOKEN` | Meta Cloud API access token for WhatsApp |

## Code Standards

See [CLAUDE.md](CLAUDE.md) for project coding conventions.
