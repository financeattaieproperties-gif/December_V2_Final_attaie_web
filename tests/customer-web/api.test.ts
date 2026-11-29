import { describe, expect, it, vi } from 'vitest';
import { CustomerApi, CustomerApiError } from '../../apps/customer/src/api';

describe('customer API transport', () => {
  it('keeps guest catalog access public and asks for a live identity on each private request', async () => {
    const getToken = vi.fn(async () => 'current-token');
    const send = vi.fn(async (_url: string, _options: RequestInit) => Response.json({ data: [] }));
    const api = new CustomerApi(getToken, send);
    await api.request('/catalog', { public: true });
    await api.request('/listings');
    expect(getToken).toHaveBeenCalledTimes(1);
    expect(new Headers(send.mock.calls[0][1].headers).has('Authorization')).toBe(false);
    expect(new Headers(send.mock.calls[1][1].headers).get('Authorization')).toBe('Bearer current-token');
  });

  it('retains the mutation key after an ambiguous connection failure', async () => {
    const send = vi.fn<(url: string, options: RequestInit) => Promise<Response>>()
      .mockRejectedValueOnce(new TypeError('network'))
      .mockResolvedValueOnce(Response.json({ data: { id: 'draft' } }));
    const api = new CustomerApi(async () => 'token', send);
    const save = () => api.request('/listings', { method: 'POST', body: { titleEn: 'Fixture' } });
    await expect(save()).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    await expect(save()).resolves.toEqual({ id: 'draft' });
    const keys = send.mock.calls.map(([, options]) => new Headers(options.headers).get('Idempotency-Key'));
    expect(keys[0]).toMatch(/^[a-f0-9-]{36}$/);
    expect(keys[0]).toBe(keys[1]);
  });

  it('surfaces cross-account absence and optimistic version conflicts without success data', async () => {
    const send = vi.fn<(url: string, options: RequestInit) => Promise<Response>>()
      .mockResolvedValueOnce(Response.json({ error: { code: 'NOT_FOUND' }, requestId: 'req-1' }, { status: 404 }))
      .mockResolvedValueOnce(Response.json({ error: { code: 'VERSION_CONFLICT' } }, { status: 409 }));
    const api = new CustomerApi(async () => 'token', send);
    await expect(api.request('/listings/elsewhere')).rejects.toMatchObject({ status: 404, requestId: 'req-1' });
    await expect(api.request('/listings/mine', { method: 'PATCH', body: { version: 2 } })).rejects.toBeInstanceOf(CustomerApiError);
    expect(send.mock.calls[1][1].body).toBe('{"version":2}');
  });

  it('refreshes a rejected token once and keeps the mutation key through an auth outage', async () => {
    const invalid = () => Response.json({ error: { code: 'AUTH_INVALID' } }, { status: 401 });
    const getToken = vi.fn(async (refresh: boolean) => refresh ? 'refreshed' : 'cached');
    const invalidate = vi.fn();
    const send = vi.fn<(url: string, options: RequestInit) => Promise<Response>>()
      .mockImplementationOnce(async () => invalid())
      .mockResolvedValueOnce(Response.json({ error: { code: 'AUTH_UNAVAILABLE' } }, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ data: { id: 'draft' } }));
    const api = new CustomerApi(getToken, send, { isCurrent: () => true, invalidate });
    const save = () => api.request('/listings', { method: 'POST', body: { titleEn: 'Fixture' } });
    await expect(save()).rejects.toMatchObject({ code: 'AUTH_UNAVAILABLE', status: 503 });
    expect(invalidate).not.toHaveBeenCalled();
    await expect(save()).resolves.toEqual({ id: 'draft' });
    const headers = send.mock.calls.map(([, options]) => new Headers(options.headers));
    expect(getToken.mock.calls).toEqual([[false], [true], [false]]);
    expect(headers.map(value => value.get('Authorization'))).toEqual(['Bearer cached', 'Bearer refreshed', 'Bearer cached']);
    expect(new Set(headers.map(value => value.get('Idempotency-Key'))).size).toBe(1);
  });

  it('invalidates only the generation that receives a definitive token rejection', async () => {
    let current = true;
    let requests = 0;
    const invalidate = vi.fn();
    const getToken = vi.fn(async () => 'token');
    const send = vi.fn(async () => {
      requests++;
      if (requests === 4) current = false;
      return Response.json({ error: { code: 'AUTH_INVALID' } }, { status: 401 });
    });
    const api = new CustomerApi(getToken, send, { isCurrent: () => current, invalidate });
    await expect(api.request('/profile')).rejects.toMatchObject({ code: 'AUTH_INVALID' });
    expect(invalidate).toHaveBeenCalledTimes(1);
    await expect(api.request('/profile')).rejects.toMatchObject({ code: 'AUTH_INVALID' });
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(getToken.mock.calls).toEqual([[false], [true], [false], [true]]);
  });

  it.each(['json', 'blob', 'abort'] as const)('suppresses delayed private %s responses from an ended view or session', async kind => {
    let current = true;
    let respond!: (response: Response) => void;
    const controller = new AbortController();
    const api = new CustomerApi(async () => 'token', () => new Promise(resolve => { respond = resolve; }), { isCurrent: () => current, invalidate: vi.fn() });
    const result = kind === 'json' ? api.request('/profile', { signal: controller.signal }) : api.download('private-evidence', controller.signal);
    await vi.waitFor(() => expect(respond).toBeTypeOf('function'));
    if (kind === 'abort') controller.abort();
    else current = false;
    respond(kind === 'json' ? Response.json({ data: { fullName: 'Private' } }) : new Response('private evidence'));
    await expect(result).rejects.toMatchObject(kind === 'abort' ? { name: 'AbortError' } : { code: 'SESSION_CHANGED' });
  });
});
