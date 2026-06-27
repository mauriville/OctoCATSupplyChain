import { describe, expect, it, vi, afterEach } from 'vitest';
import { api } from './api';

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps JSON content type when custom headers are sent', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'po-1' }),
    });

    vi.stubGlobal('fetch', fetchMock);

    await api.createDraft('user-buyer-1', {
      supplierId: 'supplier-1',
      items: [],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/purchase-orders',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          'x-user-id': 'user-buyer-1',
        }),
      })
    );
  });
});
