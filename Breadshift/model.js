// Shared by the offline simulator and the Node benchmark. All money is in cents.
const Breadshift = (() => {
  const HOURS = 8, CAPACITY = 20, TRAY = 4, OPTIONS = 5;
  const PRICE = 300, COST = 120, OVEN = 200;
  const EPISODES = 60000;

  function random(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // A shared daily rush makes early observations useful later in the shift.
  function simulate(count, seed) {
    const rng = random(seed);
    return Array.from({ length: count }, () => {
      const traffic = 0.45 + rng() * 1.1;
      return [5, 10, 12, 7, 6, 9, 5, 3].map(mean => {
        const noise = (rng() + rng() + rng() - 1.5) * 4;
        return Math.max(0, Math.round(mean * traffic + noise));
      });
    });
  }

  function parseCSV(text) {
    const lines = text.trim().split(/\r?\n/);
    if (lines[0].replace(/\s/g, '') === '07,08,09,10,11,12,13,14') lines.shift();
    if (lines.length < 10 || lines.length > 10000)
      throw Error('Provide 10 to 10,000 days, one per row.');
    return lines.map((line, i) => {
      const fields = line.split(',').map(x => x.trim());
      if (fields.length !== HOURS || fields.some(x => !/^\d+$/.test(x) || Number(x) > 100))
        throw Error('Check day ' + (i + 1) + '. Enter eight whole numbers from 0 to 100.');
      return fields.map(Number);
    });
  }

  function split(days) {
    const cut = Math.floor(days.length * 0.8);
    return { train: days.slice(0, cut), test: days.slice(cut) };
  }

  function start() {
    return { hour: 0, stock: 0, baked: 0, demand: 0, sold: 0, missed: 0, margin: 0 };
  }
  const maxTrays = s => Math.min(OPTIONS - 1, Math.floor((CAPACITY - s.stock) / TRAY));

  function step(s, trays, demand) {
    if (s.hour >= HOURS || !Number.isInteger(trays) || trays < 0 || trays > maxTrays(s))
      throw RangeError('Invalid bake decision');
    if (!Number.isInteger(demand) || demand < 0) throw RangeError('Invalid demand');
    const batch = trays * TRAY;
    const sold = Math.min(s.stock + batch, demand);
    const reward = sold * PRICE - batch * COST - (trays ? OVEN : 0);
    return {
      hour: s.hour + 1, stock: s.stock + batch - sold, baked: s.baked + batch,
      demand: s.demand + demand, sold: s.sold + sold, missed: s.missed + demand - sold,
      margin: s.margin + reward
    };
  }

  function play(day, policy) {
    let state = start();
    for (const demand of day) state = step(state, policy(state), demand);
    return state;
  }

  function evaluate(days, policy) {
    const total = { margin: 0, missed: 0, stock: 0, sold: 0 };
    for (const day of days) {
      const result = play(day, policy);
      for (const key in total) total[key] += result[key];
    }
    for (const key in total) total[key] /= days.length;
    return total;
  }

  function restock(s, target) {
    return Math.max(0, Math.min(maxTrays(s), Math.ceil((target - s.stock) / TRAY)));
  }

  function fit(days, episodes = EPISODES, seed = 29) {
    const means = days[0].map((_, i) => days.reduce((n, d) => n + d[i], 0) / days.length);
    const expected = [0];
    for (const mean of means) expected.push(expected.at(-1) + mean);
    let target = 0, best = -Infinity;
    for (let t = 0; t <= CAPACITY; t++) {
      const score = evaluate(days, s => restock(s, t)).margin;
      if (score > best) { best = score; target = t; }
    }
    const fixed = s => restock(s, target);
    const hourly = s => restock(s, Math.round(means[s.hour]));

    // Encode pace relative to typical cumulative demand before this decision.
    function pace(s) {
      if (!expected[s.hour]) return 2;
      const ratio = s.demand / expected[s.hour];
      return ratio < 0.65 ? 0 : ratio < 0.9 ? 1 : ratio < 1.1 ? 2 : ratio < 1.35 ? 3 : 4;
    }
    const index = s => ((s.hour * 5 + pace(s)) * (CAPACITY + 1) + s.stock) * OPTIONS;
    const q = new Float64Array(HOURS * 5 * (CAPACITY + 1) * OPTIONS);
    const visits = new Uint32Array(q.length);
    function greedy(s) {
      const offset = index(s), limit = maxTrays(s);
      let pick = 0;
      for (let i = 1; i <= limit; i++) {
        if (q[offset + i] > q[offset + pick]) pick = i;
      }
      return pick;
    }
    function agent(s) {
      const action = greedy(s);
      return visits[index(s) + action] ? action : hourly(s);
    }
    const rng = random(seed);
    for (let episode = 0; episode < episodes; episode++) {
      const day = days[Math.floor(rng() * days.length)];
      const epsilon = 0.6 - 0.55 * episode / episodes;
      let s = start();
      for (const demand of day) {
        const a = rng() < epsilon ? Math.floor(rng() * (maxTrays(s) + 1)) : greedy(s);
        const next = step(s, a, demand);
        const i = index(s) + a;
        const alpha = 0.7 / Math.pow(++visits[i], 0.55);
        const future = next.hour === HOURS ? 0 : q[index(next) + greedy(next)];
        q[i] += alpha * (next.margin - s.margin + future - q[i]);
        s = next;
      }
    }
    return { agent, fixed, hourly, target, means, pace };
  }

  return { HOURS, CAPACITY, TRAY, PRICE, COST, OVEN, EPISODES, simulate, parseCSV,
    split, start, maxTrays, step, play, evaluate, fit };
})();
if (typeof module !== 'undefined') module.exports = Breadshift;
