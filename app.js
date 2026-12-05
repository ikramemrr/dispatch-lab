(function () {
  'use strict';
  const { simulate, policies, limits } = window.DispatchLab;
  const $ = id => document.getElementById(id);
  const form = $('workload-form'), body = $('processes'), policy = $('policy'), quantum = $('quantum');
  const palette = ['#b7ef82','#94cbff','#ffc289','#d5b8ff','#ffa9d2','#80e6d5','#f4e388','#9beded','#fcb49a','#b4b6ff','#f9a5a4','#a4d998'];
  const example = [[0, 5], [1, 2], [3, 4], [6, 1]];
  const num = n => n.toFixed(2);
  const create = (tag, content, className) => {
    const element = document.createElement(tag);
    if (content !== undefined) element.textContent = content;
    if (className) element.className = className;
    return element;
  };
  const color = id => palette[id - 1];
  function markDirty() {
    $('feedback').textContent = 'Inputs changed. Run simulation to update the results.';
  }
  function renumber() {
    [...body.rows].forEach((row, i) => {
      const name = 'P' + (i + 1);
      row.querySelector('th').textContent = name;
      row.querySelector('.arrival').setAttribute('aria-label', name + ' arrival');
      row.querySelector('.burst').setAttribute('aria-label', name + ' burst');
      const remove = row.querySelector('.remove');
      remove.setAttribute('aria-label', 'Remove ' + name);
      remove.disabled = body.rows.length === 1;
    });
    $('add').disabled = body.rows.length >= limits.count;
  }
  function addRow(arrival, burst) {
    if (body.rows.length >= limits.count) return;
    const row = create('tr'), heading = create('th');
    heading.scope = 'row';
    row.append(heading);
    for (const [name, value, min, max] of [['arrival',arrival,0,limits.arrival],['burst',burst,1,limits.burst]]) {
      const input = create('input', undefined, name), cell = create('td');
      Object.assign(input, { type:'number', inputMode:'numeric', value, min, max, step:1, required:true });
      cell.append(input); row.append(cell);
    }
    const remove = create('button', '×', 'remove'), action = create('td');
    remove.type = 'button';
    remove.addEventListener('click', () => {
      const adjacent = row.nextElementSibling || row.previousElementSibling;
      row.remove(); renumber(); markDirty();
      adjacent?.querySelector('.arrival').focus();
    });
    action.append(remove); row.append(action); body.append(row); renumber();
    return row;
  }
  function drawChart(result) {
    const root = $('chart'), canvas = create('div'), track = create('div', undefined, 'track');
    const detail = create('p', 'Select a block to see its exact interval.', 'chart-detail');
    detail.setAttribute('aria-live','polite');
    const chartWidth = Math.max(490, result.total * 10);
    const widths = result.timeline.map(part => part.end - part.start);
    canvas.style.minWidth = chartWidth + 'px';
    track.style.gridTemplateColumns = widths.map(w => w + 'fr').join(' ');
    result.timeline.forEach(({id,start,end}) => {
      const name = id ? 'P' + id : 'Idle', label = name + ': ' + start + ' to ' + end + ' (' + (end-start) + ' units)';
      const visibleName = (end - start) * chartWidth / result.total >= 28 ? name : '';
      const block = create('button', visibleName, 'block' + (id ? '' : ' idle'));
      block.type = 'button'; block.title = label; block.setAttribute('aria-label',label);
      if (id) block.style.backgroundColor = color(id);
      block.addEventListener('click', () => { detail.textContent = label; });
      track.append(block);
    });
    const ticks = create('div', undefined, 'ticks');
    ticks.append(create('span','t = 0'), create('span','t = '+result.total));
    canvas.append(track,ticks); root.replaceChildren(canvas,detail);
  }
  function run() {
    if (!form.reportValidity()) return;
    const input = [...body.rows].map(row => ({
      arrival: row.querySelector('.arrival').valueAsNumber, burst: row.querySelector('.burst').valueAsNumber
    }));
    try {
      const all = policies.map(key => ({ key, data: simulate(input,key,quantum.valueAsNumber) }));
      const result = all.find(entry => entry.key === policy.value).data;
      $('summary').textContent = policy.value + ' · ' + result.rows.length + ' processes · ' + result.total + ' time units';
      drawChart(result);
      $('wait-stat').textContent = num(result.waiting);
      $('turn-stat').textContent = num(result.turnaround);
      $('util-stat').textContent = num(result.utilization) + '%';
      $('metrics').replaceChildren(...result.rows.map(({id,finish,turnaround,waiting,response}) => {
        const tr = create('tr'), head = create('th'), swatch = create('span', undefined, 'swatch');
        head.scope = 'row'; swatch.style.backgroundColor = color(id); swatch.setAttribute('aria-hidden','true');
        head.append(swatch, 'P' + id); tr.append(head);
        [finish,turnaround,waiting,response].forEach(value => tr.append(create('td',value)));
        return tr;
      }));
      all.sort((a,b) => a.data.waiting - b.data.waiting || policies.indexOf(a.key) - policies.indexOf(b.key));
      $('comparison').replaceChildren(...all.map(({key,data}) => {
        const item = create('li'); item.append(create('b',key), num(data.waiting) + ' avg.'); return item;
      }));
      $('feedback').textContent = 'Results updated.';
    } catch (error) { $('feedback').textContent = error.message; }
  }
  function reset() {
    body.replaceChildren();
    example.forEach(values => addRow(...values));
    policy.value = 'RR'; quantum.value = '2'; run();
  }
  $('add').addEventListener('click', () => {
    addRow(0,1)?.querySelector('.arrival').focus(); markDirty();
  });
  $('reset').addEventListener('click', reset);
  form.addEventListener('input',markDirty);
  form.addEventListener('submit',event => { event.preventDefault(); run(); });
  reset();
})();
