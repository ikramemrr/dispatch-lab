/* Pure scheduling logic. Works in a browser and in Node. */
(function () {
  'use strict';
  const policies = ['FCFS', 'SJF', 'SRTF', 'RR'];
  const limits = Object.freeze({ count: 12, arrival: 999, burst: 100, quantum: 100 });
  const isInt = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

  function simulate(input, policy, quantum = 2) {
    if (!policies.includes(policy)) throw new Error('Choose a scheduling policy.');
    if (!Array.isArray(input) || !isInt(input.length, 1, limits.count))
      throw new Error('Enter between 1 and 12 processes.');
    if (policy === 'RR' && !isInt(quantum, 1, limits.quantum))
      throw new Error('Quantum must be a whole number from 1 to 100.');
    const jobs = input.map(({ arrival, burst }, i) => {
      if (!isInt(arrival, 0, limits.arrival) || !isInt(burst, 1, limits.burst))
        throw new Error('P' + (i + 1) + ': use an arrival from 0 to 999 and a burst from 1 to 100.');
      return { id: i + 1, arrival, burst, left: burst, start: null, finish: null };
    });
    const pending = [...jobs].sort((a, b) => a.arrival - b.arrival || a.id - b.id);
    const ready = [], timeline = [];
    let time = 0, next = 0, current = null, slice = 0;
    const admit = () => {
      while (next < pending.length && pending[next].arrival <= time) ready.push(pending[next++]);
    };
    function record(id, start, end) {
      const last = timeline[timeline.length - 1];
      if (last && last.id === id) last.end = end;
      else timeline.push({ id, start, end });
    }

    // For Round Robin, arrivals at a slice boundary join before the expired job.
    while (next < pending.length || ready.length || current) {
      admit();
      if (!current && !ready.length) {
        const wake = pending[next].arrival;
        record(null, time, wake);
        time = wake;
        continue;
      }
      if (policy === 'SRTF' && current && ready.some(job => job.left < current.left)) {
        ready.push(current);
        current = null;
      }
      if (!current) {
        if (policy === 'SJF' || policy === 'SRTF') {
          ready.sort((a, b) => a.left - b.left || a.arrival - b.arrival || a.id - b.id);
        }
        current = ready.shift();
        current.start ??= time;
        slice = 0;
      }
      const step = policy === 'SRTF' ? 1 :
        policy === 'RR' ? Math.min(current.left, quantum - slice) : current.left;
      record(current.id, time, time + step);
      time += step;
      current.left -= step;
      slice += step;
      if (!current.left) {
        current.finish = time;
        current = null;
      } else if (policy === 'RR' && slice === quantum) {
        admit();
        ready.push(current);
        current = null;
      }
    }
    const rows = jobs.map(({ id, arrival, burst, start, finish }) => ({
      id, arrival, burst, finish,
      turnaround: finish - arrival,
      waiting: finish - arrival - burst,
      response: start - arrival
    }));
    const mean = key => rows.reduce((sum, row) => sum + row[key], 0) / rows.length;
    return { timeline, rows, total: time, waiting: mean('waiting'), turnaround: mean('turnaround'),
      utilization: jobs.reduce((sum, job) => sum + job.burst, 0) / time * 100 };
  }
  const api = { simulate, policies: Object.freeze(policies), limits };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.DispatchLab = api;
})();
