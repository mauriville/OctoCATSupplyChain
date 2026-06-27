# Feature Specification: OctoCAT Purchase Order Management

**Feature Branch**: `001-purchase-order-management`

**Created**: 2026-06-26

**Status**: Draft

**Input**: User description: "Build a Purchase Order management system for
OctoCAT Supply Chain."

## Clarifications

### Session 2026-06-26

- Q: How should supplier notifications be handled in the initial release? -> A:
  Simulate email notifications inside the application and database.
- Q: Who approves high-value purchase orders? -> A: A user with the Approver
  role must approve orders over 10000 USD.
- Q: Can buyers approve their own purchase orders? -> A: No, buyers cannot
  approve purchase orders they created.
- Q: What happens when an approver rejects an order? -> A: Rejected orders
  return to Draft and store a rejection reason.
- Q: When is the PO number assigned? -> A: Generate a unique human-readable PO
  number when the order is first created.
- Q: What product source should the system use? -> A: Use a local product table
  seeded with sample products.
- Q: What supplier source should the system use? -> A: Use a local supplier
  table seeded with sample suppliers.
- Q: What currencies are supported? -> A: USD only.
- Q: How is fulfillment recorded? -> A: A buyer or approver can mark an
  approved order as fulfilled manually.
- Q: What authentication approach is needed for local development? -> A: Use
  simple role simulation rather than a full authentication provider.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and submit a purchase order (Priority: P1)

As a buyer, I want to create a purchase order with supplier details, line
items, pricing, notes, and delivery expectations so I can prepare and submit an
order for review or automatic approval.

**Why this priority**: Without draft creation and submission, the product
cannot deliver any procurement value.

**Independent Test**: A buyer can create a draft, save it, reopen it, and
submit it with valid supplier, item, price, quantity, and delivery data.

**Acceptance Scenarios**:

1. **Given** a buyer starts a new purchase order, **When** they save a draft
   with supplier, notes, delivery date, and one or more line items,
   **Then** the system stores the draft with a unique PO number and Draft
   status.
2. **Given** a draft purchase order with a total value of 10000 USD or less,
   **When** the buyer submits it, **Then** the system validates the order,
   automatically approves it, and records the submitted and approved timestamps.
3. **Given** a draft purchase order is missing a supplier, line item details,
   valid quantities, valid unit prices, or a future delivery date, **When** the
   buyer submits it, **Then** the system blocks submission and explains the
   validation errors.

---

### User Story 2 - Review approval-required purchase orders (Priority: P2)

As an approver, I want to review high-value purchase orders and either approve
or reject them so procurement controls are applied before suppliers are
contacted.

**Why this priority**: Approval control is essential for purchase orders above
the defined threshold and is a core business rule.

**Independent Test**: An approver can open a submitted high-value purchase
order, approve it, or reject it with a reason, while the original buyer cannot
self-approve.

**Acceptance Scenarios**:

1. **Given** a submitted purchase order with a total value greater than
   10000 USD, **When** an approver reviews it, **Then** the order remains in
   Submitted status until it is explicitly approved or rejected.
2. **Given** a submitted high-value purchase order, **When** an approver
   approves it, **Then** the system changes the status to Approved, records the
   approval timestamp, and generates a supplier notification record.
3. **Given** a submitted high-value purchase order, **When** an approver
   rejects it with a reason, **Then** the system returns the order to Draft,
   preserves the rejection reason, and allows the buyer to revise it.

---

### User Story 3 - Monitor and complete purchase order workflows (Priority: P3)

As a buyer or approver, I want to view, filter, search, cancel, and fulfill
purchase orders so I can track each order from creation through completion.

**Why this priority**: Visibility and controlled status transitions turn the
workflow into an operational tool instead of a one-time form.

**Independent Test**: A user can browse the list, filter by status, search by
supplier or PO number, open details, cancel eligible orders, and mark approved
orders as fulfilled.

**Acceptance Scenarios**:

1. **Given** multiple purchase orders exist, **When** a user filters by status
   or searches by supplier or PO number, **Then** the system returns only
   matching records.
2. **Given** a purchase order is in Draft, Submitted, or Approved status,
   **When** a user cancels it, **Then** the system changes the status to
   Cancelled and records the cancellation timestamp.
3. **Given** a purchase order is already Fulfilled, **When** a user attempts to
   cancel it, **Then** the system blocks the action.
4. **Given** a purchase order is Approved, **When** a buyer or approver marks
   it as fulfilled, **Then** the system changes the status to Fulfilled and
   records the fulfillment timestamp.

### Edge Cases

- A draft with no line items can be saved, but it cannot be submitted.
- A purchase order with a delivery date in the past is invalid for submission.
- A line item with missing product, non-positive quantity, or non-positive
  expected unit price is invalid for submission.
- A buyer cannot approve or reject a purchase order they created.
- A rejected purchase order keeps its PO number and returns to Draft rather than
  creating a replacement order.
- A cancelled order remains visible in search and list results with its final
  timestamps intact.
- A supplier notification is generated only when a purchase order becomes
  Approved.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow buyers to create purchase orders with a
  generated human-readable PO number at creation time.
- **FR-002**: The system MUST allow buyers to save purchase orders in Draft
  status before submission.
- **FR-003**: The system MUST store supplier information, one or more line
  items, product details, quantities, expected unit prices, total price,
  expected delivery date, and notes for each purchase order.
- **FR-004**: The system MUST support purchase order statuses of Draft,
  Submitted, Approved, Fulfilled, and Cancelled.
- **FR-005**: The system MUST validate on submission that a supplier is
  selected, at least one line item exists, each line item includes a product,
  quantity, and expected unit price, quantity is greater than zero, expected
  unit price is greater than zero, and expected delivery date is not in the
  past.
- **FR-006**: The system MUST calculate total purchase order value from the line
  items.
- **FR-007**: The system MUST automatically approve purchase orders with a total
  value of 10000 USD or less after successful submission.
- **FR-008**: The system MUST require approval by a user with the Approver role
  for purchase orders with a total value greater than 10000 USD.
- **FR-009**: The system MUST prevent buyers from approving purchase orders they
  created.
- **FR-010**: The system MUST allow approvers to approve or reject approval-
  required purchase orders.
- **FR-011**: The system MUST require a rejection reason when an approver
  rejects a purchase order and MUST return the purchase order to Draft status.
- **FR-012**: The system MUST generate a supplier notification record whenever a
  purchase order becomes Approved.
- **FR-013**: The system MUST allow users to view a purchase order list, filter
  by status, search by supplier or PO number, and open a detail view.
- **FR-014**: The system MUST allow users to cancel purchase orders in Draft,
  Submitted, or Approved status.
- **FR-015**: The system MUST prevent cancellation of purchase orders in
  Fulfilled status.
- **FR-016**: The system MUST allow a buyer or approver to mark an Approved
  purchase order as Fulfilled manually.
- **FR-017**: The system MUST track createdAt, submittedAt, approvedAt,
  fulfilledAt, and cancelledAt timestamps for each purchase order.
- **FR-018**: The system MUST use a local supplier dataset and a local product
  dataset seeded with sample records for the initial release.
- **FR-019**: The system MUST operate in USD only for the initial release.
- **FR-020**: The system MUST support simple local role simulation for buyer and
  approver behaviors without a full authentication provider.

### Key Entities *(include if feature involves data)*

- **Purchase Order**: A procurement record identified by a generated PO number,
  with buyer, supplier, notes, currency, total value, current status, rejection
  reason, and lifecycle timestamps.
- **Purchase Order Line Item**: A purchase order entry containing product,
  quantity, expected unit price, and derived line total.
- **Supplier**: A local reference record representing a vendor that receives
  approved purchase orders.
- **Product**: A local reference record representing an item that can be added
  to purchase order line items.
- **User**: A local actor record representing a buyer or approver in simulated
  role-based workflows.
- **Approval Decision**: A decision record that links an approver to an
  approval-required purchase order and captures approval or rejection activity.
- **Supplier Notification**: A simulated outbound notification record created
  when an order becomes Approved.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A buyer can create and save a valid draft purchase order with at
  least one line item in a single local session without manual database edits.
- **SC-002**: A valid purchase order worth 10000 USD or less can be submitted
  and moved to Approved status in one end-to-end workflow.
- **SC-003**: A valid purchase order worth more than 10000 USD can be submitted,
  reviewed by an approver, and moved to either Approved or Draft-with-rejection
  in one end-to-end workflow.
- **SC-004**: Users can retrieve a purchase order by browsing the list, filtering
  by status, or searching by supplier or PO number.
- **SC-005**: All invalid submission cases defined in the specification return
  explicit validation feedback instead of silently failing.
- **SC-006**: Supplier notification creation is observable whenever a purchase
  order becomes Approved.

## Assumptions

- The initial release is a local workshop-quality environment intended for
  demonstration and development rather than production deployment.
- Real email delivery, external identity providers, and live supplier system
  integrations are out of scope for this feature.
- Buyers and approvers use the same application interface with simulated role
  switching for local validation.
- Approved purchase orders are fulfilled manually; inventory receiving and
  partial fulfillment workflows are out of scope.
