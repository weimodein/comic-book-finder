import { describe, test, expect, beforeEach, vi } from 'vitest';
import { openDb } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import { listSellers } from '../src/db/repo.js';
import { buildGraphFromDb } from '../src/services/graphStore.js';
import { search } from '../src/services/discovery.js';

const buyer = (lookingFor1, lookingFor2 = null) => ({ lookingFor1, lookingFor2, x: 180, y: 330 });

let db, graph, sellers;
beforeEach(() => {
  db = openDb(':memory:');
  seedDatabase(db);
  graph = buildGraphFromDb(db);
  sellers = listSellers(db);
});

describe('discovery.search', () => {
  test('matches case-insensitively and exactly, never partially', () => {
    const out = search({ graph, sellers, buyer: buyer('  BATMAN   #1 ') });
    expect(out.results.map((r) => r.sellerId)).toEqual([5, 7]);
    expect(search({ graph, sellers, buyer: buyer('Batman') }).status).toBe('NO_MATCH');
  });

  test('two titles use OR and a seller appears once', () => {
    const out = search({ graph, sellers, buyer: buyer('batman #1', 'Saga #1') });
    expect(out.results.map((r) => r.sellerId)).toEqual([5, 6, 7]);
    expect(out.unreachable.map((r) => r.sellerId)).toEqual([8]);
    expect(out.results[0].matches).toEqual([
      { title: 'Batman #1', price: 420 },
      { title: 'Saga #1', price: 380 },
    ]);
    expect(out.message).toBe('Found 3 seller(s). Nearest: S5 Northside Variants, 6.0 km. 1 matching seller(s) have no route.');
  });

  test('non-matching sellers are excluded from rows but used as intermediates', () => {
    const out = search({ graph, sellers, buyer: buyer('batman #1', 'Saga #1') });
    const ids = [...out.results, ...out.unreachable].map((r) => r.sellerId);
    expect([1, 2, 3, 4].some((id) => ids.includes(id))).toBe(false);
    expect(out.results[0].path).toContain('S1');
  });

  test('sorted nearest first with the nearest path', () => {
    const out = search({ graph, sellers, buyer: buyer('batman #1', 'Saga #1') });
    expect(out.results.map((r) => r.distanceKm)).toEqual([6.0, 6.9, 8.8]);
    expect(out.nearest).toEqual({ sellerId: 5, label: 'S5', distanceKm: 6.0, path: ['YOU', 'S1', 'S5'] });
    expect(out.results[2].path).toEqual(['YOU', 'S1', 'S3', 'S6', 'S7']);
    expect(out.dijkstra.visitOrder).toEqual(['YOU', 'S1', 'S2', 'S4', 'S3', 'S5', 'S6', 'S7']);
    expect(out.dijkstra.distances.S8).toBeNull();
  });

  test('no match skips Dijkstra and leaves the graph unchanged', () => {
    const spy = vi.spyOn(graph, 'dijkstra');
    const v = graph.vertexCount;
    const e = graph.edgeCount;
    const out = search({ graph, sellers, buyer: buyer('Akira #1') });
    expect(out).toMatchObject({ status: 'NO_MATCH', message: 'No seller has this comic.', dijkstra: null, graph: null, nearest: null });
    expect(spy).not.toHaveBeenCalled();
    expect([graph.vertexCount, graph.edgeCount]).toEqual([v, e]);
  });

  test('only unreachable matches give NO_ROUTE', () => {
    const trimmed = sellers.map((s) =>
      s.id === 5 || s.id === 6 ? { ...s, listings: s.listings.filter((l) => l.title !== 'Saga #1') } : s,
    );
    const out = search({ graph, sellers: trimmed, buyer: buyer('Saga #1') });
    expect(out.status).toBe('NO_ROUTE');
    expect(out.message).toBe('No available route to the matching seller.');
    expect(out.results).toEqual([]);
    expect(out.unreachable.map((r) => r.sellerId)).toEqual([8]);
    expect(out.unreachable[0]).toMatchObject({ distanceKm: null, path: [], reachable: false });
    expect(out.nearest).toBeNull();
  });

  test('the temporary YOU vertex is removed after a search', () => {
    const v = graph.vertexCount;
    const e = graph.edgeCount;
    const spy = vi.spyOn(graph, 'dijkstra');
    search({ graph, sellers, buyer: buyer('batman #1') });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(graph.hasVertex('YOU')).toBe(false);
    expect([graph.vertexCount, graph.edgeCount]).toEqual([v, e]);
  });

  test('YOU is removed even when Dijkstra throws', () => {
    const v = graph.vertexCount;
    const e = graph.edgeCount;
    vi.spyOn(graph, 'dijkstra').mockImplementation(() => {
      throw new Error('boom');
    });
    expect(() => search({ graph, sellers, buyer: buyer('batman #1') })).toThrow('boom');
    expect(graph.hasVertex('YOU')).toBe(false);
    expect([graph.vertexCount, graph.edgeCount]).toEqual([v, e]);
  });

  test('the snapshot includes YOU and exactly 2 temporary edges, never to S8', () => {
    const { graph: snap } = search({ graph, sellers, buyer: buyer('batman #1', 'Saga #1') });
    expect(snap.vertices.find((v) => v.id === 'YOU')).toMatchObject({ kind: 'buyer', x: 180, y: 330 });
    expect(snap.vertices.find((v) => v.id === 'S5').matching).toBe(true);
    expect(snap.vertices.find((v) => v.id === 'S1').matching).toBe(false);
    const temp = snap.edges.filter((e) => e.temporary);
    expect(temp).toHaveLength(2);
    const byOther = Object.fromEntries(temp.map((e) => [e.a === 'YOU' ? e.b : e.a, e.km]));
    expect(byOther).toEqual({ S1: 2.0, S2: 2.2 });
    expect(snap.edges.filter((e) => e.a === 'S8' || e.b === 'S8')).toEqual([]);
    expect(snap.vertices).toHaveLength(9);
    expect(snap.edges).toHaveLength(11);
  });
});
