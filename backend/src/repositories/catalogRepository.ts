import type Database from 'better-sqlite3';
import type { Supplier, Product, User, SupplierNotification } from '../domain/types.js';

export function createCatalogRepository(db: Database.Database) {
  return {
    getSuppliers(): Supplier[] {
      return db.prepare('SELECT * FROM suppliers ORDER BY name').all() as Supplier[];
    },

    getSupplierById(id: string): Supplier | undefined {
      return db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id) as Supplier | undefined;
    },

    getProducts(): Product[] {
      return db.prepare('SELECT * FROM products ORDER BY name').all() as Product[];
    },

    getProductById(id: string): Product | undefined {
      return db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Product | undefined;
    },

    getUsers(): User[] {
      return db.prepare('SELECT * FROM users ORDER BY name').all() as User[];
    },

    getUserById(id: string): User | undefined {
      return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined;
    },

    getNotifications(): SupplierNotification[] {
      return db
        .prepare('SELECT * FROM supplier_notifications ORDER BY createdAt DESC')
        .all() as SupplierNotification[];
    },

    createNotification(
      id: string,
      purchaseOrderId: string,
      supplierId: string,
      message: string,
      createdAt: string
    ): void {
      db.prepare(
        'INSERT INTO supplier_notifications (id, purchaseOrderId, supplierId, message, createdAt) VALUES (?, ?, ?, ?, ?)'
      ).run(id, purchaseOrderId, supplierId, message, createdAt);
    },
  };
}

export type CatalogRepository = ReturnType<typeof createCatalogRepository>;
