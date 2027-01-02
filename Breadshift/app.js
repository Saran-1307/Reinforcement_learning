'use strict';
const B = Breadshift;
const $ = id => document.getElementById(id);
const labels = { agent: 'Q-learning', fixed: 'Fixed target', hourly: 'Hourly average', manual: 'Manual' };
const money = cents => (cents < 0 ? '−' : '') + '$' + (Math.abs(cents) / 100).toFixed(2);
const time = h => ((7 + h) % 12 || 12) + (h < 5 ? ':00 AM' : ':00 PM');
const pad = n => String(n).padStart(2, '0');
const row = values => '<tr>' + values.map(v => '<td>' + v + '</td>').join('') + '</tr>';
let days, model, state, day, trays, log, timer;

function prepare(imported) {
  const { train, test } = imported ? B.split(imported) :
    { train: B.simulate(2500, 101), test: B.simulate(500, 2027) };
  days = test;
  model = B.fit(train);
  document.querySelectorAll('.source').forEach(el => {
    el.textContent = imported ? 'Imported demand' : 'Simulated demand';
  });
  $('policy').value = 'agent';
  $('restore').disabled = !imported;
  compare(train.length);
  reset(0);
}

function compare(size) {
  $('sample').textContent = 'The agent practiced for ' + B.EPISODES.toLocaleString('en-US') +
    ' shifts sampled from ' + size.toLocaleString('en-US') + ' training days. Results below are averages over ' +
    days.length.toLocaleString('en-US') + ' separate test days.';
  const results = ['agent', 'fixed', 'hourly'].map(key => ({
    label: labels[key], ...B.evaluate(days, model[key])
  }));
  const low = Math.min(0, ...results.map(r => r.margin));
  const high = Math.max(0, ...results.map(r => r.margin));
  const scale = 100 / (high - low || 1);
  $('chart').innerHTML = results.map(r => {
    const left = (Math.min(0, r.margin) - low) * scale;
    return '<div class="bar"><span>' + r.label + '</span><div class="track"><i style="left:' +
      left + '%;width:' + Math.abs(r.margin) * scale + '%"></i></div><b>' + money(r.margin) + '</b></div>';
  }).join('');
  $('scores').innerHTML = results.map(r => row([r.label, r.sold.toFixed(2), r.missed.toFixed(2),
    r.stock.toFixed(2), money(r.margin)])).join('');
  const [agent, fixed] = results;
  function change(key, format, more, less) {
    const delta = agent[key] - fixed[key];
    return format(Math.abs(delta)) + (delta < 0 ? less : more);
  }
  $('insight').textContent = 'Compared with the fixed target, the agent averaged ' +
    change('margin', money, ' more margin', ' less margin') + ', ' +
    change('stock', n => n.toFixed(2), ' more rolls left', ' fewer rolls left') + ' and ' +
    change('missed', n => n.toFixed(2), ' more missed sales', ' fewer missed sales') + ' per day.';
  $('details').textContent = 'The fixed rule aims for ' + model.target +
    ' rolls on the shelf every hour, the most profitable constant target in training. The hourly rule aims for the rounded average demand for that hour. The Q-learning agent also considers how busy the day has been so far.';
}

function stop() {
  clearInterval(timer);
  timer = null;
}
function reset(index) {
  stop();
  day = (index + days.length) % days.length;
  log = [];
  state = B.start();
  trays = 0;
  choose();
}
function choose() {
  const strategy = $('policy').value;
  if (state.hour === B.HOURS) trays = 0;
  else if (strategy !== 'manual') trays = model[strategy](state);
  else trays = Math.min(trays, B.maxTrays(state));
  render();
}
function advance() {
  if (state.hour === B.HOURS) return reset(day + 1);
  const demand = days[day][state.hour];
  const next = B.step(state, trays, demand);
  log.push([time(state.hour), labels[$('policy').value], trays * B.TRAY, demand,
    next.sold - state.sold, next.missed - state.missed, next.stock, next.margin - state.margin]);
  state = next;
  if (state.hour === B.HOURS) stop();
  choose();
}

function drawShop(count) {
  const h = state.hour;
  $('ovenClock').textContent = pad(7 + h) + ':00';
  $('sun').setAttribute('cy', [110, 98, 91, 86, 82, 81, 86, 92, 99][h]);
  $('sun').setAttribute('cx', 154 + 9 * h);
  $('sky').setAttribute('fill', ['#ffdbab', '#fbe6bd', '#c6e4dc', '#b7dede', '#acd9de',
    '#a7d5e3', '#9ecfdf', '#acd9de', '#b1d8dc'][h]);
  $('ovenRolls').style.display = trays ? '' : 'none';
  $('glow').setAttribute('opacity', trays ? 1 : 0.08);
  let bread = '';
  const columns = count > 16 ? 5 : 4;
  for (let i = 0; i < count; i++) {
    const line = Math.floor(i / columns);
    const n = Math.min(count - line * columns, columns);
    const x = 367 + (i % columns - (n - 1) / 2) * ((columns === 4 ? 68 : 56) + line * 2);
    bread += '<use href="#roll" transform="translate(' + x + ' ' + (221 + 22 * line) +
      ') scale(' + (1 + line * 0.03) + ')"/>';
  }
  $('batch').innerHTML = bread;
}

function render() {
  const h = state.hour, done = h === B.HOURS, manual = $('policy').value === 'manual';
  $('day').textContent = 'Day ' + pad(day + 1);
  $('time').textContent = time(h);
  $('hour').textContent = done ? 'Closed' : 'Hour ' + (h + 1) + ' of 8';
  $('progress').innerHTML = Array.from({ length: B.HOURS }, (_, i) =>
    '<i class="' + (i < h ? 'past' : i === h ? 'now' : '') + '"></i>').join('');
  $('policyIcon').setAttribute('href', manual ? '#store' : $('policy').value === 'agent' ? '#bot' : '#bars');
  $('decision').textContent = done ? 'Shift complete' : 'Bake decision';
  $('policy').disabled = done;
  $('order').hidden = done;
  $('summary').hidden = !done;
  if (done) $('summary').innerHTML = '<strong>' + money(state.margin) +
    ' margin</strong>' + state.sold + ' sold · ' + state.stock + ' left at close';
  $('count').textContent = trays * B.TRAY;
  $('decrease').disabled = trays === 0;
  $('increase').disabled = trays >= B.maxTrays(state);
  const cost = trays ? B.OVEN + B.COST * B.TRAY * trays : 0;
  $('cost').textContent = trays + (trays === 1 ? ' tray' : ' trays') + ' · ' +
    money(cost) + ' cost · ' + (state.stock + trays * B.TRAY) + ' available';
  $('advance').querySelector('span').textContent = done ? 'Next day' : 'Next hour';
  $('advance').disabled = Boolean(timer);
  $('run').innerHTML = done ? 'Replay day' : timer ? 'Ⅱ &nbsp; Pause' :
    manual ? 'Use agent' : '<svg width="13" height="14" viewBox="0 0 13 14" aria-hidden="true"><path d="M1 1Q1 0 2 1L12 7 2 13Q1 14 1 13Z" fill="currentColor"/></svg>Run day';
  for (const key of ['stock', 'sold', 'missed']) $(key).textContent = state[key];
  $('stockLabel').textContent = done ? 'Left at close' : 'On shelf';
  $('margin').textContent = money(state.margin);
  $('export').disabled = !log.length;
  $('empty').hidden = Boolean(log.length);
  $('log').innerHTML = log.slice().reverse().map(r => row([...r.slice(0, -1), money(r.at(-1))])).join('');
  drawShop(state.stock + trays * B.TRAY);
}

function adjust(n) {
  stop();
  $('policy').value = 'manual';
  trays += n;
  choose();
}
function tab(results) {
  stop();
  render();
  $('simTab').setAttribute('aria-pressed', !results);
  $('resultsTab').setAttribute('aria-pressed', results);
  $('simulator').hidden = results;
  $('benchmarks').hidden = !results;
}
$('simTab').onclick = () => tab(false);
$('resultsTab').onclick = () => tab(true);
$('prev').onclick = () => reset(day - 1);
$('next').onclick = () => reset(day + 1);
$('restart').onclick = () => reset(day);
$('increase').onclick = () => adjust(1);
$('decrease').onclick = () => adjust(-1);
$('policy').onchange = () => { stop(); choose(); };
$('advance').onclick = advance;
$('run').onclick = () => {
  if (state.hour === B.HOURS) return reset(day);
  if ($('policy').value === 'manual') {
    $('policy').value = 'agent';
    return choose();
  }
  if (timer) stop();
  else timer = setInterval(advance, 1100);
  render();
};
for (const id of ['guide', 'data']) {
  $(id + 'Btn').onclick = () => {
    stop();
    render();
    $('error').textContent = '';
    $(id).showModal();
  };
}
$('load').onclick = async () => {
  const file = $('file').files[0];
  if (!file || file.size > 1000000) {
    $('error').textContent = 'Choose a CSV file up to 1 MB.';
    return;
  }
  try {
    const data = B.parseCSV(await file.text());
    if (!$('data').open) return;
    prepare(data);
    $('data').close();
    $('file').value = '';
  } catch (error) {
    $('error').textContent = error.message;
  }
};
$('restore').onclick = () => { prepare(); $('data').close(); };
$('export').onclick = () => {
  const rows = ['hour,strategy,baked,demand,sold,missed,left,margin_usd',
    ...log.map(r => [...r.slice(0, -1), (r.at(-1) / 100).toFixed(2)].join(','))];
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([rows.join('\r\n')], { type: 'text/csv' }));
  link.download = 'breadshift-day-' + pad(day + 1) + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
prepare();
