import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { openDb } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import { createGraphStore, buildGraphFromDb } from '../src/services/graphStore.js';
import { createApp } from '../src/app.js';

let db, store, server, base;

beforeEach(async () => {
  db = openDb(':memory:');
  seedDatabase(db);
  store = createGraphStore(db);
  store.rebuild();
  server = createApp({ db, graphStore: store }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
afterEach(() => new Promise((resolve) => server.close(resolve)));

const call = async (method, path, body) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

const sellerPayload = (over = {}) => ({
  name: 'Maria Santos',
  contact: '0917 555 0142',
  address: '12 Rizal Ave',
  businessName: 'Kapow Corner II',
  x: 120,
  y: 100,
  listings: [{ title: 'Watchmen #1', price: 550 }],
  ...over,
});
const buyerPayload = (over = {}) => ({
  name: 'Juan Dela Cruz',
  contact: '0918 222 3344',
  lookingFor1: 'batman #1',
  lookingFor2: 'Saga #1',
  x: 180,
  y: 330,
  ...over,
});

describe('API', () => {
  test('search without a pin returns 400', async () => {
    const r = await call('POST', '/api/search', buyerPayload({ x: undefined, y: undefined }));
    expect(r.status).toBe(400);
    expect(r.body).toEqual({ error: { code: 'VALIDATION_ERROR', message: 'Please pin your location first.' } });
  });

  test('search returns the full response from the seed data', async () => {
    const r = await call('POST', '/api/search', buyerPayload());
    expect(r.status).toBe(200);
    expect(r.body.status).toBe('OK');
    expect(r.body.results.map((x) => x.label)).toEqual(['S5', 'S6', 'S7']);
    expect(r.body.nearest.path).toEqual(['YOU', 'S1', 'S5']);
    expect(store.graph.hasVertex('YOU')).toBe(false);
  });

  test('duplicate business name returns 409 DUPLICATE_SELLER', async () => {
    const r = await call('POST', '/api/sellers', sellerPayload({ businessName: 'inkwell books' }));
    expect(r.status).toBe(409);
    expect(r.body.error).toEqual({ code: 'DUPLICATE_SELLER', message: 'Seller already exists.' });
  });

  test('a pin 10 units from S1 returns 409 LOCATION_OVERLAP', async () => {
    const r = await call('POST', '/api/sellers', sellerPayload({ x: 340, y: 200 }));
    expect(r.status).toBe(409);
    expect(r.body.error).toEqual({ code: 'LOCATION_OVERLAP', message: 'Location overlaps an existing location.' });
    const b = await call('POST', '/api/buyers', buyerPayload({ x: 340, y: 200 }));
    expect(b.status).toBe(409);
  });

  test('a valid seller is saved, connected to its 2 nearest, and mirrored in the graph', async () => {
    const r = await call('POST', '/api/sellers', sellerPayload());
    expect(r.status).toBe(201);
    expect(r.body.seller).toMatchObject({ id: 9, label: 'S9', businessName: 'Kapow Corner II' });
    expect(r.body.edges).toEqual([
      { a: 'S9', b: 'S1', km: 2.3 },
      { a: 'S9', b: 'S2', km: 4.1 },
    ]);

    const g = (await call('GET', '/api/graph')).body.graph;
    expect(g.vertices).toHaveLength(9);
    expect(g.edges).toHaveLength(11);
    expect(g.edges).toContainEqual({ a: 'S1', b: 'S9', km: 2.3, temporary: false });
    expect(g.edges).toContainEqual({ a: 'S2', b: 'S9', km: 4.1, temporary: false });

    const rebuilt = buildGraphFromDb(db);
    const key = (e) => `${e.a}-${e.b}`;
    expect(rebuilt.vertices()).toEqual(store.graph.vertices());
    expect(rebuilt.edges().sort((p, q) => key(p).localeCompare(key(q)))).toEqual(
      store.graph.edges().sort((p, q) => key(p).localeCompare(key(q))),
    );
  });

  test('seller validation messages', async () => {
    const msg = async (over) => (await call('POST', '/api/sellers', sellerPayload(over))).body.error?.message;
    expect(await msg({ name: '' })).toBe('Please fill in all required fields.');
    expect(await msg({ contact: 'abc' })).toBe('Please enter a valid contact number.');
    expect(await msg({ listings: [{ title: 'A', price: 0 }] })).toBe('Please enter a valid price.');
    expect(await msg({ listings: [{ title: 'A', price: 1 }, { title: ' a ', price: 2 }] })).toBe('Each comic can only be listed once.');
    expect(await msg({ x: undefined })).toBe('Please pin your location first.');
  });

  test('buyers are saved and GET /api/sellers lists sellers', async () => {
    const b = await call('POST', '/api/buyers', buyerPayload());
    expect(b.status).toBe(201);
    expect(b.body.buyer).toMatchObject({ id: 2, name: 'Juan Dela Cruz', businessName: null });
    const s = await call('GET', '/api/sellers');
    expect(s.body.sellers).toHaveLength(8);
    expect(s.body.sellers[4]).toMatchObject({ id: 5, label: 'S5', businessName: 'Northside Variants' });
  });

  test('saving a result re-runs the search and checks route and match', async () => {
    const ok = await call('POST', '/api/results', { buyerId: 1, sellerId: 5 });
    expect(ok.status).toBe(201);
    expect(ok.body.savedResult).toMatchObject({ buyerId: 1, sellerId: 5, distanceKm: 6, path: ['YOU', 'S1', 'S5'] });
    expect(db.prepare('SELECT COUNT(*) AS n FROM saved_results').get().n).toBe(1);

    const noRoute = await call('POST', '/api/results', { buyerId: 1, sellerId: 8 });
    expect([noRoute.status, noRoute.body.error.code]).toEqual([409, 'NO_ROUTE']);
    const notMatch = await call('POST', '/api/results', { buyerId: 1, sellerId: 1 });
    expect([notMatch.status, notMatch.body.error.code]).toEqual([409, 'NOT_A_MATCH']);
    expect((await call('POST', '/api/results', { buyerId: 99, sellerId: 5 })).status).toBe(404);
    expect((await call('POST', '/api/results', { buyerId: 1, sellerId: 99 })).status).toBe(404);
  });

  test('unknown /api routes and bad JSON return JSON errors', async () => {
    expect((await call('GET', '/api/unknown')).body.error.code).toBe('NOT_FOUND');
    const bad = await fetch(base + '/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' });
    expect(bad.status).toBe(400);
    expect((await bad.json()).error.code).toBe('VALIDATION_ERROR');
  });

  test('a failed graph sync triggers a rebuild from SQLite', async () => {
    store.graph.addEdge = () => {
      throw new Error('sync boom');
    };
    const r = await call('POST', '/api/sellers', sellerPayload());
    expect(r.status).toBe(201);
    expect(store.graph.vertexCount).toBe(9);
    expect(store.graph.edgeCount).toBe(11);
  });

  test('an unavailable graph returns 503', async () => {
    store.ready = false;
    store.rebuild = () => {};
    const r = await call('GET', '/api/graph');
    expect([r.status, r.body.error.code]).toEqual([503, 'GRAPH_UNAVAILABLE']);
  });
});
