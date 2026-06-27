# Quickstart: OctoCAT Purchase Order Management

## Prerequisites

- Node.js 22+
- npm

## Setup

```bash
npm install
npm run db:reset
```

## Run

```bash
npm run dev
```

- Frontend should be available locally through the Vite dev server.
- Backend should expose the REST API used by the frontend.

## Validation Scenarios

### 1. Create and save a draft

1. Open the purchase order app.
2. Act as a buyer.
3. Create a draft purchase order with a supplier, delivery date, and at least
   one line item.
4. Save the draft.
5. Confirm the draft appears with a generated PO number and Draft status.

### 2. Submit an order at or below 10000 USD

1. Open a valid draft purchase order whose total is 10000 USD or less.
2. Submit the order.
3. Confirm the order moves directly to Approved.
4. Confirm `submittedAt` and `approvedAt` are recorded.
5. Confirm a supplier notification record exists.

### 3. Submit an order above 10000 USD

1. Open a valid draft purchase order whose total is above 10000 USD.
2. Submit the order.
3. Confirm the order moves to Submitted.
4. Confirm no supplier notification is created yet.

### 4. Approve the high-value order

1. Switch to an approver.
2. Open the submitted high-value purchase order.
3. Approve it.
4. Confirm the order moves to Approved.
5. Confirm a supplier notification record exists.

### 5. Reject a high-value order

1. Submit another high-value draft purchase order.
2. Switch to an approver and reject it with a reason.
3. Confirm the order returns to Draft.
4. Confirm the rejection reason is visible.

### 6. Cancel and fulfill

1. Cancel a Draft, Submitted, or Approved order and confirm it moves to
   Cancelled.
2. Attempt to cancel a Fulfilled order and confirm the action is blocked.
3. Mark an Approved order as Fulfilled and confirm the fulfillment timestamp is
   recorded.

## Test and Build

```bash
npm test
npm run build
```
