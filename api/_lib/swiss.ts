/** Swiss pairing: players on similar points meet, and rematches are avoided when possible. */
export type Entrant = { id: number; points: number; hadBye: boolean };
export type Pairing = { p1: number; p2: number | null };

const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

export function playedKey(a: number, b: number) {
  return key(a, b);
}

export function pairRound(entrants: Entrant[], played: Set<string>, random: () => number = Math.random): Pairing[] {
  const order = entrants
    .map((e) => ({ e, r: random() }))
    .sort((a, b) => b.e.points - a.e.points || a.r - b.r)
    .map((x) => x.e);

  // With an odd count the lowest-placed player without a bye sits out and takes a win.
  let bye: Entrant | null = null;
  if (order.length % 2 === 1) {
    let index = order.length - 1;
    for (let i = order.length - 1; i >= 0; i--) {
      if (!order[i].hadBye) { index = i; break; }
    }
    bye = order.splice(index, 1)[0];
  }

  let budget = 20000;
  const solve = (rest: Entrant[]): Pairing[] | null => {
    if (rest.length === 0) return [];
    const [first, ...others] = rest;
    for (let i = 0; i < others.length; i++) {
      if (played.has(key(first.id, others[i].id))) continue;
      if (--budget < 0) return null;
      const tail = solve(others.filter((_, j) => j !== i));
      if (tail) return [{ p1: first.id, p2: others[i].id }, ...tail];
    }
    return null;
  };

  let pairs = solve(order);
  if (!pairs) {
    // No rematch-free pairing exists (or the search ran long): pair straight down the standings.
    pairs = [];
    for (let i = 0; i < order.length; i += 2) pairs.push({ p1: order[i].id, p2: order[i + 1].id });
  }
  if (bye) pairs.push({ p1: bye.id, p2: null });
  return pairs;
}
