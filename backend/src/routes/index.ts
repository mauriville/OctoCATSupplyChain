import { Router, Request, Response, NextFunction } from 'express';
import type Database from 'better-sqlite3';
import { createPurchaseOrderService } from '../services/purchaseOrderService.js';
import { createCatalogRepository } from '../repositories/catalogRepository.js';
import { AppError } from '../domain/errors.js';
import {
  draftPurchaseOrderInputSchema,
  approvalDecisionInputSchema,
  rejectionDecisionInputSchema,
} from '../domain/schemas.js';

export function createRouter(db: Database.Database): Router {
  const router = Router();
  const service = createPurchaseOrderService(db);
  const catalog = createCatalogRepository(db);

  function handleError(err: unknown, res: Response): void {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message, details: err.details });
    } else {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // GET /purchase-orders
  router.get('/purchase-orders', (req: Request, res: Response) => {
    try {
      const { status, q } = req.query as { status?: string; q?: string };
      const orders = service.listOrders(status, q);
      res.json(orders);
    } catch (err) {
      handleError(err, res);
    }
  });

  // POST /purchase-orders
  router.post('/purchase-orders', (req: Request, res: Response) => {
    try {
      const buyerId = req.headers['x-user-id'] as string;
      if (!buyerId) {
        res.status(400).json({ error: 'x-user-id header is required' });
        return;
      }
      const parsed = draftPurchaseOrderInputSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Validation failed', details: parsed.error.issues });
        return;
      }
      const po = service.createDraft(buyerId, parsed.data);
      res.status(201).json(po);
    } catch (err) {
      handleError(err, res);
    }
  });

  // GET /purchase-orders/:id
  router.get('/purchase-orders/:id', (req: Request, res: Response) => {
    try {
      const detail = service.getOrder(req.params.id);
      res.json(detail);
    } catch (err) {
      handleError(err, res);
    }
  });

  // PUT /purchase-orders/:id
  router.put('/purchase-orders/:id', (req: Request, res: Response) => {
    try {
      const buyerId = req.headers['x-user-id'] as string;
      if (!buyerId) {
        res.status(400).json({ error: 'x-user-id header is required' });
        return;
      }
      const parsed = draftPurchaseOrderInputSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Validation failed', details: parsed.error.issues });
        return;
      }
      const po = service.updateDraft(req.params.id, buyerId, parsed.data);
      res.json(po);
    } catch (err) {
      handleError(err, res);
    }
  });

  // POST /purchase-orders/:id/submit
  router.post('/purchase-orders/:id/submit', (req: Request, res: Response) => {
    try {
      const userId = req.headers['x-user-id'] as string;
      if (!userId) {
        res.status(400).json({ error: 'x-user-id header is required' });
        return;
      }
      const po = service.submitOrder(req.params.id, userId);
      res.json(po);
    } catch (err) {
      handleError(err, res);
    }
  });

  // POST /purchase-orders/:id/approve
  router.post('/purchase-orders/:id/approve', (req: Request, res: Response) => {
    try {
      const parsed = approvalDecisionInputSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Validation failed', details: parsed.error.issues });
        return;
      }
      const po = service.approveOrder(req.params.id, parsed.data.userId, parsed.data.reason);
      res.json(po);
    } catch (err) {
      handleError(err, res);
    }
  });

  // POST /purchase-orders/:id/reject
  router.post('/purchase-orders/:id/reject', (req: Request, res: Response) => {
    try {
      const parsed = rejectionDecisionInputSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Validation failed', details: parsed.error.issues });
        return;
      }
      const po = service.rejectOrder(req.params.id, parsed.data.userId, parsed.data.reason);
      res.json(po);
    } catch (err) {
      handleError(err, res);
    }
  });

  // POST /purchase-orders/:id/cancel
  router.post('/purchase-orders/:id/cancel', (req: Request, res: Response) => {
    try {
      const po = service.cancelOrder(req.params.id);
      res.json(po);
    } catch (err) {
      handleError(err, res);
    }
  });

  // POST /purchase-orders/:id/fulfill
  router.post('/purchase-orders/:id/fulfill', (req: Request, res: Response) => {
    try {
      const po = service.fulfillOrder(req.params.id);
      res.json(po);
    } catch (err) {
      handleError(err, res);
    }
  });

  // GET /suppliers
  router.get('/suppliers', (_req: Request, res: Response) => {
    res.json(catalog.getSuppliers());
  });

  // GET /products
  router.get('/products', (_req: Request, res: Response) => {
    res.json(catalog.getProducts());
  });

  // GET /users
  router.get('/users', (_req: Request, res: Response) => {
    res.json(catalog.getUsers());
  });

  // GET /notifications
  router.get('/notifications', (_req: Request, res: Response) => {
    res.json(catalog.getNotifications());
  });

  return router;
}
