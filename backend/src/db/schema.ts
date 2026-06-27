export const schema = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('BUYER','APPROVER'))
);

CREATE TABLE IF NOT EXISTS suppliers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contactEmail TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  defaultPrice REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id TEXT PRIMARY KEY,
  poNumber TEXT NOT NULL UNIQUE,
  buyerId TEXT NOT NULL,
  supplierId TEXT,
  status TEXT NOT NULL DEFAULT 'Draft',
  currency TEXT NOT NULL DEFAULT 'USD',
  notes TEXT,
  totalValue REAL NOT NULL DEFAULT 0,
  rejectionReason TEXT,
  expectedDeliveryDate TEXT,
  createdAt TEXT NOT NULL,
  submittedAt TEXT,
  approvedAt TEXT,
  fulfilledAt TEXT,
  cancelledAt TEXT,
  FOREIGN KEY(buyerId) REFERENCES users(id),
  FOREIGN KEY(supplierId) REFERENCES suppliers(id)
);

CREATE TABLE IF NOT EXISTS purchase_order_line_items (
  id TEXT PRIMARY KEY,
  purchaseOrderId TEXT NOT NULL,
  productId TEXT,
  quantity REAL,
  expectedUnitPrice REAL,
  lineTotal REAL NOT NULL DEFAULT 0,
  FOREIGN KEY(purchaseOrderId) REFERENCES purchase_orders(id),
  FOREIGN KEY(productId) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS approval_decisions (
  id TEXT PRIMARY KEY,
  purchaseOrderId TEXT NOT NULL,
  approverId TEXT NOT NULL,
  decision TEXT NOT NULL CHECK(decision IN ('APPROVED','REJECTED')),
  reason TEXT,
  createdAt TEXT NOT NULL,
  decidedAt TEXT,
  FOREIGN KEY(purchaseOrderId) REFERENCES purchase_orders(id),
  FOREIGN KEY(approverId) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS supplier_notifications (
  id TEXT PRIMARY KEY,
  purchaseOrderId TEXT NOT NULL,
  supplierId TEXT NOT NULL,
  message TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  FOREIGN KEY(purchaseOrderId) REFERENCES purchase_orders(id),
  FOREIGN KEY(supplierId) REFERENCES suppliers(id)
);
`;
