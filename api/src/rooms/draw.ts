import { randomInt } from 'crypto';

/** Fisher-Yates con el generador criptográfico del sistema: todas las permutaciones son igual de probables. */
export function shuffle<T>(items: readonly T[], rand: (max: number) => number = randomInt): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Sorteo en cadena única: se baraja la lista y cada persona le regala a la siguiente;
 * la última le regala a la primera. El resultado es un solo ciclo que pasa por todos, así que
 * nadie se saca a sí mismo y la entrega de regalos puede hacerse uno tras otro sin que la
 * cadena se corte. Barajar de forma uniforme hace que todos los ciclos posibles sean
 * igual de probables, sin importar cuántos participantes haya.
 */
export function drawChain(ids: readonly string[], rand?: (max: number) => number) {
  if (ids.length < 3) throw new Error('Se necesitan al menos 3 participantes');
  if (new Set(ids).size !== ids.length) throw new Error('Participantes repetidos');
  const order = shuffle(ids, rand);
  const givesTo = new Map<string, string>();
  order.forEach((id, i) => givesTo.set(id, order[(i + 1) % order.length]));
  return { order, givesTo };
}
