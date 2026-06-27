import type Database from 'better-sqlite3';

export function seedDatabase(db: Database.Database): void {
  db.transaction(() => {
    // Users
    const insertUser = db.prepare(
      'INSERT OR IGNORE INTO users (id, name, email, role) VALUES (?, ?, ?, ?)'
    );
    insertUser.run('user-buyer-1', 'Alice Johnson', 'alice@octocat.com', 'BUYER');
    insertUser.run('user-buyer-2', 'Bob Smith', 'bob@octocat.com', 'BUYER');
    insertUser.run('user-approver-1', 'Carol Williams', 'carol@octocat.com', 'APPROVER');
    insertUser.run('user-approver-2', 'David Brown', 'david@octocat.com', 'APPROVER');

    // Suppliers
    const insertSupplier = db.prepare(
      'INSERT OR IGNORE INTO suppliers (id, name, contactEmail) VALUES (?, ?, ?)'
    );
    insertSupplier.run('sup-001', 'Acme Corp', 'acme@acmecorp.com');
    insertSupplier.run('sup-002', 'TechParts Inc', 'parts@techparts.com');
    insertSupplier.run('sup-003', 'Global Supplies Co', 'info@globalsupplies.com');

    // Products
    const insertProduct = db.prepare(
      'INSERT OR IGNORE INTO products (id, sku, name, defaultPrice) VALUES (?, ?, ?, ?)'
    );
    insertProduct.run('prod-001', 'WIDGET-A', 'Standard Widget', 25.0);
    insertProduct.run('prod-002', 'GADGET-B', 'Premium Gadget', 150.0);
    insertProduct.run('prod-003', 'COMP-C', 'Industrial Component', 500.0);
    insertProduct.run('prod-004', 'TOOL-D', 'Professional Tool', 1200.0);
    insertProduct.run('prod-005', 'EQUIP-E', 'Heavy Equipment', 8500.0);
  })();
}
