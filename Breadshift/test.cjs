'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('./model.js');

// One oven charge per batch. Carrying stock into an idle hour is free.
const first = B.step(B.start(), 2, 5);
assert.deepEqual(first, { hour: 1, baked: 8, stock: 3, demand: 5, sold: 5, missed: 0, margin: 340 });
const second = B.step(first, 0, 7);
assert.equal(second.stock, 0);
assert.equal(second.missed, 4);
assert.equal(second.margin, 1240);
assert.equal(first.stock, 3);
const full = B.step(B.step(B.start(), 4, 0), 1, 0);
assert.equal(full.stock, 20);
assert.equal(B.maxTrays(full), 0);
assert.throws(() => B.step(full, 1, 0), RangeError);
for (const trays of [-1, 0.5, 5]) assert.throws(() => B.step(B.start(), trays, 1), RangeError);
assert.throws(() => B.step(B.start(), 1, -2), RangeError);
assert.throws(() => B.step(B.play(Array(8).fill(0), () => 0), 0, 1), RangeError);

const csv = fs.readFileSync(path.join(__dirname, 'example.csv'), 'utf8');
const days = B.parseCSV(csv);
assert.equal(days.length, 40);
assert.deepEqual(B.parseCSV(csv.split('\n').slice(1).join('\r\n')), days);
const { train, test } = B.split(days);
assert.equal(train.length, 32);
assert.deepEqual(test, days.slice(32));
for (const bad of ['1,2', '1,2,3,4,5,6,7,', '0,-1,0,0,0,0,0,0', '101,0,0,0,0,0,0,0']) {
  assert.throws(() => B.parseCSV(csv + bad), /Check day/);
}
assert.throws(() => B.parseCSV(''), /10 to/);
const quiet = Array.from({length: 10}, () => Array(8).fill(0));
const zero = B.fit(quiet, 1000);
assert.equal(B.evaluate(quiet, zero.agent).margin, 0);
const custom = B.fit(train);
assert.deepEqual(B.evaluate(test, custom.agent), B.evaluate(test, B.fit(train).agent));

const model = B.fit(B.simulate(2500, 101));
const holdout = B.simulate(500, 2027);
const report = {};
for (const name of ['agent', 'fixed', 'hourly']) {
  const policy = model[name];
  for (const day of holdout) {
    const end = B.play(day, policy);
    assert.equal(end.hour, 8);
    assert.equal(end.baked, end.sold + end.stock);
    assert.equal(end.demand, end.sold + end.missed);
    assert.equal(end.demand, day.reduce((a, b) => a + b));
    assert.ok(end.stock >= 0 && end.stock <= 20);
  }
  report[name] = B.evaluate(holdout, policy);
}
assert.ok(report.agent.margin > report.fixed.margin);
assert.ok(report.agent.margin > report.hourly.margin);
assert.ok(report.agent.stock < report.fixed.stock);
console.table(Object.fromEntries(Object.entries(report).map(([name, r]) =>
  [name, { marginUSD: (r.margin / 100).toFixed(2), sold: r.sold, missed: r.missed, leftovers: r.stock }])));
console.log('All checks passed. Fixed target:', model.target, 'rolls.');
