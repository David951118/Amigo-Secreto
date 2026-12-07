import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawChain } from './draw';

const people = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

test('nadie se saca a sí mismo y la cadena recorre a todos sin cortarse', () => {
  for (let n = 3; n <= 60; n++) {
    for (let round = 0; round < 50; round++) {
      const ids = people(n);
      const { order, givesTo } = drawChain(ids);
      assert.equal(givesTo.size, n);
      for (const id of ids) assert.notEqual(givesTo.get(id), id);
      // Todos reciben exactamente un regalo.
      assert.equal(new Set(givesTo.values()).size, n);
      // Siguiendo la cadena desde el primero se visita a todos antes de volver al inicio.
      const seen = new Set<string>();
      let current = order[0];
      while (!seen.has(current)) {
        seen.add(current);
        current = givesTo.get(current)!;
      }
      assert.equal(seen.size, n);
      assert.equal(current, order[0]);
    }
  }
});

test('todos los ciclos posibles salen con frecuencia parecida', () => {
  // Con 4 personas hay (4-1)! = 6 cadenas distintas.
  const counts = new Map<string, number>();
  const rounds = 12_000;
  for (let i = 0; i < rounds; i++) {
    const { givesTo } = drawChain(people(4));
    const key = people(4).map((p) => givesTo.get(p)).join(',');
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  assert.equal(counts.size, 6);
  for (const n of counts.values()) assert.ok(Math.abs(n - rounds / 6) < 250, `frecuencia ${n}`);
});

test('rechaza menos de 3 participantes', () => {
  assert.throws(() => drawChain(people(2)));
});
