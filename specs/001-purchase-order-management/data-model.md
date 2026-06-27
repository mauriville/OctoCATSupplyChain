# Data Model: OctoCAT Purchase Order Management

## Entities

### User

- **Purpose**: Represents a locally simulated actor in the workflow.
- **Fields**:
  - `id`
  - `name`
  - `email`
  - `role` (`BUYER` or `APPROVER`)
- **Rules**:
  - A buyer can create, submit, cancel, and fulfill eligible purchase orders.
  - An approver can approve, reject, cancel, and fulfill eligible purchase
    orders.
  - A buyer cannot approve or reject their own purchase orders.

### Supplier

- **Purpose**: Represents a vendor available for purchase orders.
- **Fields**:
  - `id`
  - `name`
  - `contactEmail`
- **Rules**:
  - Suppliers are seeded locally for the initial release.

### Product

- **Purpose**: Represents a purchasable catalog item.
- **Fields**:
  - `id`
  - `sku`
  - `name`
  - `defaultPrice`
- **Rules**:
  - Products are seeded locally for the initial release.

### PurchaseOrder

- **Purpose**: Represents the main procurement workflow entity.
- **Fields**:
  - `id`
  - `poNumber`
  - `buyerId`
  - `supplierId`
  - `status`
  - `currency` (`USD`)
  - `notes`
  - `totalValue`
  - `rejectionReason`
  - `expectedDeliveryDate`
  - `createdAt`
  - `submittedAt`
  - `approvedAt`
  - `fulfilledAt`
  - `cancelledAt`
- **Rules**:
  - `poNumber` is generated on creation and remains stable.
  - `status` is one of Draft, Submitted, Approved, Fulfilled, Cancelled.
  - `totalValue` is derived from associated line items.
  - Orders over 10000 USD require explicit approval.

### PurchaseOrderLineItem

- **Purpose**: Represents an ordered product on a purchase order.
- **Fields**:
  - `id`
  - `purchaseOrderId`
  - `productId`
  - `quantity`
  - `expectedUnitPrice`
  - `lineTotal`
- **Rules**:
  - Submission requires product, quantity, and expected unit price.
  - Quantity must be greater than zero.
  - Expected unit price must be greater than zero.
  - `lineTotal` is derived from quantity times expected unit price.

### ApprovalDecision

- **Purpose**: Captures approver action on high-value purchase orders.
- **Fields**:
  - `id`
  - `purchaseOrderId`
  - `approverId`
  - `decision`
  - `reason`
  - `createdAt`
  - `decidedAt`
- **Rules**:
  - Only approval-required orders create approval records.
  - Rejections require a reason.

### SupplierNotification

- **Purpose**: Stores the simulated supplier notification generated on approval.
- **Fields**:
  - `id`
  - `purchaseOrderId`
  - `supplierId`
  - `message`
  - `createdAt`
- **Rules**:
  - Notification records are created only when an order becomes Approved.

## Relationships

- One `User` can create many `PurchaseOrder` records.
- One `Supplier` can be referenced by many `PurchaseOrder` records.
- One `PurchaseOrder` has many `PurchaseOrderLineItem` records.
- One `PurchaseOrder` can have zero or more `ApprovalDecision` records.
- One `PurchaseOrder` can have zero or more `SupplierNotification` records.
- One `Product` can appear in many `PurchaseOrderLineItem` records.

## State Transitions

- `Draft -> Submitted` when a buyer submits a valid high-value order.
- `Draft -> Approved` when a buyer submits a valid order worth 10000 USD or less.
- `Submitted -> Approved` when an approver approves a high-value order.
- `Submitted -> Draft` when an approver rejects a high-value order with reason.
- `Draft -> Cancelled`, `Submitted -> Cancelled`, `Approved -> Cancelled` when a
  user cancels an eligible order.
- `Approved -> Fulfilled` when a buyer or approver marks the order fulfilled.
- `Fulfilled` is terminal for cancellation.
- `Cancelled` is terminal.
