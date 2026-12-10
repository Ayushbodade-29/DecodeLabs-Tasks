'use strict';

/* ---------- Demo / mock data (not live weather) ---------- */
const TEHSILS = ['Nagpur', 'Katol', 'Ramtek', 'Umred', 'Hingna', 'Savner', 'Kamptee'];
const SOILS = ['Deep Black', 'Shallow Black', 'Alluvial/Laterite'];
const WATER = ['Low', 'Medium', 'High'];

const MOCK = {
  temp: 33, humidity: 62,
  max:  [34, 35, 33, 32, 31, 32, 33, 34, 33, 31, 30, 31, 32, 33],
  min:  [24, 25, 24, 23, 23, 24, 24, 25, 24, 23, 22, 23, 23, 24],
  rain: [0, 6, 18, 24, 14, 0, 2, 0, 4, 12, 8, 0, 0, 5],
  months: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
  normal: [190, 260, 250, 170, 60],
  season: [150, 300, 220, 190, 45]
};

const CROPS = [
  { name: 'Cotton', season: 'Kharif', sow: 'Jun – Jul', days: 180, water: 'Medium', temp: '21–30°C', base: 76, soils: ['Deep Black'], why: 'Deep black soil holds moisture through the long boll-filling period.' },
  { name: 'Soybean', season: 'Kharif', sow: 'mid Jun – early Jul', days: 100, water: 'Medium', temp: '20–30°C', base: 78, soils: ['Deep Black', 'Shallow Black'], why: 'Short duration and well suited to monsoon sowing on black soils.' },
  { name: 'Rice', season: 'Kharif', sow: 'Jun – Jul', days: 130, water: 'High', temp: '22–32°C', base: 62, soils: ['Alluvial/Laterite'], why: 'Needs standing water, so it fits only farms with high water availability.' },
  { name: 'Wheat', season: 'Rabi', sow: 'Nov – Dec', days: 120, water: 'Medium', temp: '12–25°C', base: 68, soils: ['Deep Black', 'Alluvial/Laterite'], why: 'Cool winter season with a few irrigations suits Rabi wheat.' },
  { name: 'Gram/Chana', season: 'Rabi', sow: 'Oct – Nov', days: 105, water: 'Low', temp: '15–30°C', base: 80, soils: ['Deep Black', 'Shallow Black'], why: 'Grows on residual soil moisture and needs little irrigation.' },
  { name: 'Tur/Pigeon Pea', season: 'Kharif', sow: 'Jun – Jul', days: 165, water: 'Low', temp: '20–35°C', base: 74, soils: ['Shallow Black', 'Deep Black'], why: 'Deep-rooted and drought tolerant, good for low-water farms.' },
  { name: 'Nagpur Orange', season: 'Perennial', sow: 'Jul – Aug (new planting)', days: 270, water: 'High', temp: '15–35°C', base: 60, soils: ['Deep Black', 'Alluvial/Laterite'], why: 'Regional specialty crop, but needs reliable irrigation and well-drained soil.' },
  { name: 'Jowar', season: 'Kharif / Rabi', sow: 'Jun – Jul (Kharif)', days: 110, water: 'Low', temp: '25–32°C', base: 72, soils: ['Shallow Black', 'Deep Black'], why: 'Hardy millet that copes with heat and low rainfall.' }
];

/* ---------- Chart theme (visual only) ---------- */
if (window.Chart) {
  Chart.defaults.font.family = "'Figtree', system-ui, sans-serif";
  Chart.defaults.color = '#667A6F';
  Chart.defaults.borderColor = '#E6EEE8';
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.boxWidth = 8;
  Chart.defaults.plugins.tooltip.backgroundColor = '#123524';
  Chart.defaults.elements.bar.borderRadius = 6;
  Chart.defaults.elements.line.borderWidth = 2.5;
  Chart.defaults.elements.point.radius = 2;
}

/* ---------- Helpers ---------- */
const $ = (id) => document.getElementById(id);
const charts = {};
const KEYS = { profile: 'farmer_profile', id: 'farmer_id' };

function storeGet(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function storeSet(key, value) {
  try { localStorage.setItem(key, value); return true; } catch (e) { return false; }
}
function getProfile() {
  try { return JSON.parse(storeGet(KEYS.profile)); } catch (e) { return null; }
}
function fillSelect(id, items) {
  items.forEach((v) => {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = v;
    $(id).appendChild(o);
  });
}

/* ---------- Tabs ---------- */
function showTab(id) {
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === id));
  document.querySelectorAll('.nav-btn').forEach((b) => {
    const on = b.dataset.tab === id;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (id === 'weather') { updateSimulation(); renderHistory(); }
  if (id === 'crops') renderCrops();
  if (id === 'compare') renderCompare();
}

/* ---------- Tab 1: profile ---------- */
function readForm() {
  return { name: $('name').value.trim(), tehsil: $('tehsil').value, soil: $('soil').value, water: $('water').value, area: $('area').value };
}
function validate(v) {
  const e = {};
  if (v.name.length < 2) e.name = 'Enter the farmer name (at least 2 characters).';
  if (!TEHSILS.includes(v.tehsil)) e.tehsil = 'Select a tehsil.';
  if (!SOILS.includes(v.soil)) e.soil = 'Select a soil type.';
  if (!WATER.includes(v.water)) e.water = 'Select water availability.';
  const a = parseFloat(v.area);
  if (!(a >= 0.1 && a <= 1000)) e.area = 'Enter land area between 0.1 and 1000 acres.';
  return e;
}
function showErrors(errors) {
  ['name', 'tehsil', 'soil', 'water', 'area'].forEach((f) => {
    $('err-' + f).textContent = errors[f] || '';
    $(f).closest('.field').classList.toggle('invalid', Boolean(errors[f]));
  });
}
function saveProfile(evt) {
  evt.preventDefault();
  const v = readForm();
  const errors = validate(v);
  showErrors(errors);
  if (Object.keys(errors).length) { $('profile-status').textContent = ''; return; }
  const id = storeGet(KEYS.id) || 'FARM-' + Date.now().toString(36).toUpperCase();
  v.area = parseFloat(v.area);
  const ok = storeSet(KEYS.profile, JSON.stringify(v)) && storeSet(KEYS.id, id);
  $('profile-status').textContent = ok ? 'Profile saved. Farmer ID: ' + id : 'Could not save: browser storage is unavailable.';
}
function loadProfile() {
  const p = getProfile();
  if (!p) return;
  ['name', 'tehsil', 'soil', 'water', 'area'].forEach((f) => { $(f).value = p[f]; });
  $('profile-status').textContent = 'Saved profile loaded. Farmer ID: ' + storeGet(KEYS.id);
}

/* ---------- Tab 2: weather, risk, simulation ---------- */
function rain7(dr) {
  return MOCK.rain.slice(0, 7).reduce((a, b) => a + b, 0) * (1 + dr / 100);
}
function setRisk(id, level) {
  const el = $(id);
  el.classList.remove('low', 'mod', 'high');
  el.classList.add(level);
  el.querySelector('strong').textContent = { low: 'Low', mod: 'Moderate', high: 'High' }[level];
}
function updateRisks(dt, dr) {
  const t = MOCK.temp + dt, r = rain7(dr);
  setRisk('risk-drought', r < 35 ? 'high' : r < 50 ? 'mod' : 'low');
  setRisk('risk-heat', t >= 38 ? 'high' : t >= 35 ? 'mod' : 'low');
  setRisk('risk-rain', r > 90 ? 'high' : r > 75 ? 'mod' : 'low');
}
function updateSimulation() {
  const dt = +$('temp-slider').value, dr = +$('rain-slider').value;
  $('temp-val').textContent = (dt > 0 ? '+' : '') + dt + '°C';
  $('rain-val').textContent = (dr > 0 ? '+' : '') + dr + '%';
  $('m-temp').textContent = (MOCK.temp + dt) + '°C (sample)';
  $('m-rain').textContent = Math.round(rain7(dr)) + ' mm (sample)';
  $('m-hum').textContent = MOCK.humidity + '% (sample)';
  updateRisks(dt, dr);
  renderForecast(dt, dr);
}
function renderForecast(dt, dr) {
  if (!window.Chart || !$('weather').classList.contains('active')) return;
  const max = MOCK.max.map((v) => v + dt);
  const min = MOCK.min.map((v) => v + dt);
  const rain = MOCK.rain.map((v) => +(v * (1 + dr / 100)).toFixed(1));
  if (charts.forecast) {
    const d = charts.forecast.data.datasets;
    d[0].data = max; d[1].data = min; d[2].data = rain;
    charts.forecast.update();
    return;
  }
  charts.forecast = new Chart($('forecast-chart'), {
    type: 'bar',
    data: {
      labels: MOCK.max.map((_, i) => 'Day ' + (i + 1)),
      datasets: [
        { type: 'line', label: 'Max °C', data: max, borderColor: '#B5532A', backgroundColor: '#B5532A', tension: 0.3, yAxisID: 'y' },
        { type: 'line', label: 'Min °C', data: min, borderColor: '#123524', backgroundColor: '#123524', tension: 0.3, yAxisID: 'y' },
        { type: 'bar', label: 'Rain (mm)', data: rain, backgroundColor: 'rgba(172,214,76,0.85)', yAxisID: 'y1' }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: {
        y: { title: { display: true, text: '°C' } },
        y1: { position: 'right', beginAtZero: true, grid: { drawOnChartArea: false }, title: { display: true, text: 'mm' } }
      }
    }
  });
}
function renderHistory() {
  if (!window.Chart || charts.history) return;
  charts.history = new Chart($('history-chart'), {
    type: 'bar',
    data: {
      labels: MOCK.months,
      datasets: [
        { label: 'Long-term average rainfall (mm)', data: MOCK.normal, backgroundColor: '#C9E86A' },
        { label: 'This season, sample (mm)', data: MOCK.season, backgroundColor: '#123524' }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, title: { display: true, text: 'mm' } } } }
  });
}

/* ---------- Tab 3: crop suitability ---------- */
function suitability(crop, p) {
  const water = p ? p.water : 'Medium';
  let s = crop.base - Math.abs(WATER.indexOf(crop.water) - WATER.indexOf(water)) * 10;
  if (p) s += crop.soils.includes(p.soil) ? 8 : -6;
  return Math.max(20, Math.min(98, Math.round(s)));
}
function fitTier(s) {
  return s >= 80 ? ['excellent', 'Excellent'] : s >= 65 ? ['good', 'Good'] : ['fair', 'Fair'];
}
function renderCrops() {
  const p = getProfile();
  $('crops-note').textContent = p
    ? 'Sample scores adjusted for your saved soil type and water availability.'
    : 'Sample scores assuming medium water availability. Save a profile to adjust them.';
  const ranked = CROPS.map((c) => ({ c, s: suitability(c, p) })).sort((a, b) => b.s - a.s);
  $('crop-list').innerHTML = ranked.map(({ c, s }, i) => `
    <article class="card">
      <div class="crop-head"><span class="tile"><svg class="ico" aria-hidden="true"><use href="#i-sprout"/></svg></span><h3>${c.name}</h3><span class="rank">Rank ${i + 1}</span></div>
      <div class="pct-row"><span class="pct">${s}% match</span><span class="fit fit-${fitTier(s)[0]}">${fitTier(s)[1]}</span></div>
      <div class="bar" role="progressbar" aria-label="${c.name} suitability" aria-valuenow="${s}" aria-valuemin="0" aria-valuemax="100"><div class="fill" style="width:${s}%"></div></div>
      <dl>
        <dt>Water requirement</dt><dd>${c.water}</dd>
        <dt>Growing season</dt><dd>${c.season}</dd>
        <dt>Farm water availability</dt><dd>${p ? p.water : 'Not set (Medium assumed)'}</dd>
      </dl>
      <p class="reason">${c.why}</p>
    </article>`).join('');
}

/* ---------- Tab 4: compare crops ---------- */
function buildChecks() {
  $('crop-checks').innerHTML = CROPS.map((c, i) =>
    `<label><input type="checkbox" value="${i}"> ${c.name}</label>`).join('');
  $('crop-checks').addEventListener('change', onCompareChange);
}
function selectedCrops() {
  return [...document.querySelectorAll('#crop-checks input:checked')].map((el) => CROPS[+el.value]);
}
function onCompareChange(evt) {
  if (selectedCrops().length > 3) {
    evt.target.checked = false;
    $('compare-msg').textContent = 'You can compare at most 3 crops. Untick one first.';
    return;
  }
  renderCompare();
}
function renderCompare() {
  const sel = selectedCrops();
  const ready = sel.length >= 2;
  $('compare-result').hidden = !ready;
  $('compare-msg').textContent = ready ? '' : 'Select at least 2 crops (up to 3) to compare.';
  if (!ready) return;
  $('compare-body').innerHTML = sel.map((c) =>
    `<tr><td>${c.name}</td><td>${c.sow}</td><td>${c.days} days</td><td>${c.water}</td><td>${c.temp}</td></tr>`).join('');
  if (!window.Chart) return;
  const labels = sel.map((c) => c.name), data = sel.map((c) => c.days);
  if (charts.compare) {
    charts.compare.data.labels = labels;
    charts.compare.data.datasets[0].data = data;
    charts.compare.update();
    return;
  }
  charts.compare = new Chart($('compare-chart'), {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Growing duration (days)', data, backgroundColor: ['#123524', '#1F9D63', '#C9E86A'] }] },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } }
  });
}

/* ---------- Init ---------- */
function init() {
  fillSelect('tehsil', TEHSILS);
  fillSelect('soil', SOILS);
  fillSelect('water', WATER);
  loadProfile();
  buildChecks();
  document.querySelectorAll('.nav-btn').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  $('profile-form').addEventListener('submit', saveProfile);
  $('temp-slider').addEventListener('input', updateSimulation);
  $('rain-slider').addEventListener('input', updateSimulation);
  updateSimulation();
}
init();
