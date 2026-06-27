# Tasks: OctoCAT Purchase Order Management

**Input**: Design documents from `/specs/001-purchase-order-management/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Automated tests are required by the constitution for business rules
and workflow coverage.

**Organization**: Tasks are grouped by user story to enable independent
implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel
- **[Story]**: Which user story this task belongs to

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize the workspace and local development flow.

- [ ] T001 Create the root workspace files in `package.json`, `.gitignore`, and
      `README.md`
- [ ] T002 [P] Scaffold the backend package structure in `backend/package.json`,
      `backend/tsconfig.json`, and `backend/vitest.config.ts`
- [ ] T003 [P] Scaffold the frontend package structure in `frontend/package.json`,
      `frontend/tsconfig.json`, `frontend/vite.config.ts`, and
      `frontend/vitest.config.ts`
- [ ] T004 Configure root development scripts for install, dev, build, test,
      and database reset in `package.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish persistence, shared domain concepts, and baseline routing
needed by all user stories.

- [ ] T005 Create the SQLite connection and schema initialization files in
      `backend/src/db/database.ts` and `backend/src/db/schema.ts`
- [ ] T006 [P] Seed local users, suppliers, and products in
      `backend/src/db/seed.ts` and `backend/scripts/reset-db.ts`
- [ ] T007 [P] Define shared purchase order, approval, notification, and catalog
      types in `backend/src/domain/types.ts`
- [ ] T008 [P] Implement shared validation schemas and domain error utilities in
      `backend/src/domain/schemas.ts`, `backend/src/domain/errors.ts`, and
      `backend/src/domain/utils.ts`
- [ ] T009 Create application bootstrap and REST router wiring in
      `backend/src/app.ts`, `backend/src/server.ts`, and `backend/src/routes/index.ts`
- [ ] T010 [P] Create the frontend app shell, routing, and shared type
      definitions in `frontend/src/App.tsx`, `frontend/src/main.tsx`, and
      `frontend/src/types.ts`

**Checkpoint**: Shared infrastructure is ready for story implementation.

---

## Phase 3: User Story 1 - Create and submit a purchase order (Priority: P1) 🎯 MVP

**Goal**: Enable buyers to create, save, edit, validate, and submit purchase
orders, including low-value auto-approval.

**Independent Test**: A buyer can save a draft, reopen it, fix validation
issues, and submit a <=10000 USD order to Approved status.

### Tests for User Story 1

- [ ] T011 [P] [US1] Add backend unit tests for draft creation, submission
      validation, and auto-approval in
      `backend/src/services/purchaseOrderService.test.ts`
- [ ] T012 [P] [US1] Add API tests for create, update, and submit flows in
      `backend/src/routes/purchaseOrders.api.test.ts`
- [ ] T013 [P] [US1] Add frontend tests for draft form totals and save behavior
      in `frontend/src/components/PurchaseOrderForm.test.tsx` and
      `frontend/src/api.test.ts`

### Implementation for User Story 1

- [ ] T014 [P] [US1] Implement catalog and purchase order repositories in
      `backend/src/repositories/catalogRepository.ts` and
      `backend/src/repositories/purchaseOrderRepository.ts`
- [ ] T015 [US1] Implement purchase order draft and submit business rules in
      `backend/src/services/purchaseOrderService.ts`
- [ ] T016 [US1] Expose create, update, detail, and submit endpoints in
      `backend/src/routes/index.ts`
- [ ] T017 [US1] Publish REST contract details for draft and submit operations in
      `backend/openapi/openapi.yaml`
- [ ] T018 [P] [US1] Implement the frontend API client and buyer app shell in
      `frontend/src/api.ts` and `frontend/src/App.tsx`
- [ ] T019 [P] [US1] Build the draft purchase order form UI in
      `frontend/src/components/PurchaseOrderForm.tsx` and
      `frontend/src/pages/PurchaseOrderFormPage.tsx`
- [ ] T020 [US1] Build the purchase order detail page submission workflow in
      `frontend/src/pages/PurchaseOrderDetailPage.tsx`
- [ ] T021 [US1] Add shared application styling for forms, statuses, and layout
      in `frontend/src/App.css` and `frontend/src/index.css`

**Checkpoint**: Buyers can create, edit, validate, and submit low-value orders.

---

## Phase 4: User Story 2 - Review approval-required purchase orders (Priority: P2)

**Goal**: Enable approvers to review, approve, or reject high-value purchase
orders with rejection reasons and notification creation on approval.

**Independent Test**: A submitted >10000 USD order can be approved by an
approver, rejected back to draft with a reason, and cannot be self-approved by
its buyer.

### Tests for User Story 2

- [ ] T022 [P] [US2] Extend backend service tests for approval-required orders,
      self-approval blocking, and rejection behavior in
      `backend/src/services/purchaseOrderService.test.ts`
- [ ] T023 [P] [US2] Extend API tests for approve and reject transitions in
      `backend/src/routes/purchaseOrders.api.test.ts`

### Implementation for User Story 2

- [ ] T024 [US2] Implement approval-decision and notification creation rules in
      `backend/src/services/purchaseOrderService.ts`
- [ ] T025 [US2] Add approve and reject REST endpoints in
      `backend/src/routes/index.ts`
- [ ] T026 [US2] Extend OpenAPI coverage for approve and reject actions in
      `backend/openapi/openapi.yaml`
- [ ] T027 [US2] Implement approver actions, rejection reason capture, and
      notification display on the detail page in
      `frontend/src/pages/PurchaseOrderDetailPage.tsx`

**Checkpoint**: High-value approval and rejection workflows are complete.

---

## Phase 5: User Story 3 - Monitor and complete purchase order workflows (Priority: P3)

**Goal**: Enable list browsing, search, filtering, cancellation, fulfillment,
and notification visibility across the workflow.

**Independent Test**: A user can find orders by status or search term, cancel
eligible orders, fulfill approved orders, and view notifications on the detail
screen.

### Tests for User Story 3

- [ ] T028 [P] [US3] Extend backend service tests for cancel and fulfill rules in
      `backend/src/services/purchaseOrderService.test.ts`
- [ ] T029 [P] [US3] Extend API tests for list filters, cancellation, and
      fulfillment in `backend/src/routes/purchaseOrders.api.test.ts`

### Implementation for User Story 3

- [ ] T030 [US3] Implement purchase order list, search, cancellation, fulfillment,
      and notification queries in `backend/src/repositories/purchaseOrderRepository.ts`
      and `backend/src/services/purchaseOrderService.ts`
- [ ] T031 [US3] Expose list, cancel, fulfill, suppliers, products, users, and
      notifications endpoints in `backend/src/routes/index.ts`
- [ ] T032 [US3] Finalize OpenAPI coverage for list/search, cancel, fulfill,
      suppliers, products, users, and notifications in
      `backend/openapi/openapi.yaml`
- [ ] T033 [P] [US3] Build the purchase order list page with filter and search
      controls in `frontend/src/pages/PurchaseOrderListPage.tsx`
- [ ] T034 [US3] Complete cancel, fulfill, and notification UI states in
      `frontend/src/pages/PurchaseOrderDetailPage.tsx`

**Checkpoint**: Monitoring and completion workflows work independently.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final validation, consistency, and documentation updates.

- [ ] T035 [P] Verify quickstart instructions and local commands in
      `specs/001-purchase-order-management/quickstart.md` and `README.md`
- [ ] T036 [P] Align backend OpenAPI artifact with the planned contract by
      syncing `backend/openapi/openapi.yaml` with
      `specs/001-purchase-order-management/contracts/openapi.yaml`
- [ ] T037 Run end-to-end validation with `npm run db:reset`, `npm test`, and
      `npm run build`

---

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1 must complete before Phase 2.
- Phase 2 blocks all user story work.
- Phase 3 is the MVP and should complete before moving to later stories.
- Phase 4 depends on Phase 3 because approval builds on submission.
- Phase 5 depends on Phase 3 and partially on Phase 4 for full workflow
  visibility.
- Phase 6 depends on all implemented stories.

### User Story Dependencies

- **US1**: No user story dependencies after foundational work.
- **US2**: Depends on US1 because approval starts from submitted orders.
- **US3**: Depends on US1 for base order creation and on US2 for complete
  approval-state coverage.

### Parallel Opportunities

- T002 and T003 can run in parallel.
- T005 through T010 contain several parallelizable foundational tasks once the
  workspace exists.
- Test tasks within each story can run in parallel.
- Frontend and backend implementation tasks marked [P] within the same story can
  run in parallel once shared contracts are understood.

## Parallel Example: User Story 1

```bash
Task: "Add backend unit tests for draft creation, submission validation, and auto-approval in backend/src/services/purchaseOrderService.test.ts"
Task: "Add API tests for create, update, and submit flows in backend/src/routes/purchaseOrders.api.test.ts"
Task: "Add frontend tests for draft form totals and save behavior in frontend/src/components/PurchaseOrderForm.test.tsx and frontend/src/api.test.ts"
```

## Implementation Strategy

### MVP First

1. Complete Setup and Foundational phases.
2. Complete User Story 1.
3. Validate the buyer draft and low-value submission workflow.

### Incremental Delivery

1. Add approval workflows in User Story 2.
2. Add monitoring, cancel, fulfill, and notification workflows in User Story 3.
3. Finish with contract alignment and full validation.

### Parallel Team Strategy

1. One developer owns backend foundations while another owns frontend shell work.
2. During each story, backend and frontend tasks marked [P] can proceed in
   parallel.
3. Cross-cutting validation happens after each story checkpoint.
