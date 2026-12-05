const test = require('node:test');
const assert = require('node:assert/strict');
const { simulate, policies } = require('./scheduler.js');
const input = (...pairs) => pairs.map(([arrival, burst]) => ({ arrival, burst }));
const timeline = result => result.timeline.map(({ id, start, end }) => [id, start, end]);

test('FCFS uses arrival order, breaks ties by row, and represents CPU idle time', () => {
  const r = simulate(input([4, 2], [1, 2], [1, 1], [8, 1]), 'FCFS');
  assert.deepEqual(timeline(r), [[null,0,1],[2,1,3],[3,3,4],[1,4,6],[null,6,8],[4,8,9]]);
  assert.equal(r.utilization, 6 / 9 * 100);
});

test('SJF chooses the shortest ready job without preempting', () => {
  const r = simulate(input([0,5],[1,3],[2,1]), 'SJF');
  assert.deepEqual(timeline(r), [[1,0,5],[3,5,6],[2,6,9]]);
});

test('SRTF preempts on a strictly shorter remaining job', () => {
  const r = simulate(input([0,5],[1,2],[2,1]), 'SRTF');
  assert.deepEqual(timeline(r), [[1,0,1],[2,1,3],[3,3,4],[1,4,8]]);
  assert.deepEqual(r.rows.map(row => row.response), [0,0,1]);
});

test('Round Robin admits an arrival at the quantum boundary first', () => {
  const r = simulate(input([0,5],[2,2]), 'RR', 2);
  assert.deepEqual(timeline(r), [[1,0,2],[2,2,4],[1,4,7]]);
  assert.equal(r.waiting, 1);
  assert.equal(r.turnaround, 4.5);
});

test('All algorithms preserve runtime and produce contiguous timeline segments', () => {
  let seed = 1234;
  const rand = max => (seed = (Math.imul(1664525,seed)+1013904223) >>> 0) % max;
  for (let i=0; i<100; i++) {
    const jobs = Array.from({length:1+rand(12)}, () => ({arrival:rand(60),burst:1+rand(30)}));
    for (const key of policies) {
      const r = simulate(jobs,key,1+rand(10));
      let now = 0;
      for (const part of r.timeline) { assert.equal(part.start,now); assert.ok(part.end>now); now=part.end; }
      assert.equal(now,r.total);
      for (const row of r.rows) {
        const parts = r.timeline.filter(part => part.id===row.id);
        assert.equal(parts.reduce((sum,part) => sum+part.end-part.start,0),row.burst);
        assert.ok(parts[0].start>=row.arrival);
        assert.equal(row.finish,parts.at(-1).end);
        assert.ok(row.waiting>=0);
      }
    }
  }
});

test('Rejects invalid workload, policy and quantum', () => {
  assert.throws(() => simulate([], 'FCFS'), /between/);
  assert.throws(() => simulate(input([0,0]), 'FCFS'), /P1/);
  assert.throws(() => simulate(input([0,2]), '???'), /policy/);
  assert.throws(() => simulate(input([0,2]), 'RR', 0), /Quantum/);
});
