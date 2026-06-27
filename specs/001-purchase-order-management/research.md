# Research: OctoCAT Purchase Order Management

## Decision: Use simple local role simulation

**Rationale**: The feature explicitly targets local workshop and demo use, so
simulated buyer and approver roles satisfy the need without adding external auth
integration complexity.

**Alternatives considered**:
- Full OAuth or SSO integration: rejected as unnecessary scope for local
  validation.
- Hard-coded single-user workflow: rejected because the approval rule depends on
  distinct buyer and approver roles.

## Decision: Model supplier notification as a stored in-app record

**Rationale**: The clarified requirements call for simulated email notification
only. Persisting notification records makes the approval workflow observable and
testable without external services.

**Alternatives considered**:
- Real email delivery: rejected as out of scope.
- Logging-only notifications: rejected because the UI needs a durable
  notification artifact to display.

## Decision: Use a repository/service/controller backend structure

**Rationale**: This structure is simple enough for a workshop project while
still keeping persistence, business rules, and HTTP concerns separate.

**Alternatives considered**:
- Direct route-to-database logic: rejected because approval and validation rules
  would become harder to test in isolation.
- Additional layers or DDD modules: rejected as unnecessary abstraction for the
  project size.

## Decision: Keep contracts RESTful and OpenAPI-documented

**Rationale**: The constitution requires REST APIs and OpenAPI. The workflow
contains explicit state transitions that map naturally to resource endpoints and
transition actions.

**Alternatives considered**:
- GraphQL: rejected because it is not required and would add complexity.
- Undocumented JSON endpoints: rejected because the constitution mandates API
  documentation.
