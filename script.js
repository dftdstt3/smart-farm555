/* ========== 0. ตั้งค่า Tailwind ========== */
if (window.tailwind) tailwind.config = { theme: { extend: {
  fontFamily: { sans: ['Inter', '"Noto Sans Thai"', 'system-ui', 'sans-serif'] },
  colors: { primary: '#00A76F', ink: '#111827', sub: '#6B7280', faint: '#9CA3AF', line: '#E5E7EB' },
} } };

/* ========== 1. ตั้งค่า Blynk ========== */
const BLYNK = {
  server: 'https://sgp1.blynk.cloud/external/api',
  token: 'i6vEuaJtjc4oQSggQ0uDtg1uijvrz0Pq', // ห้ามเผยแพร่ไฟล์นี้สู่สาธารณะ
  readPin: 'V6',
  writePin: 'V0',
};

/* ========== 2. ข้อความ ไทย / อังกฤษ ========== */
const TEXT = {
  th: {
    hello: 'สวัสดี, Ana 👋', overview: 'ภาพรวมระบบ IoT ของคุณวันนี้', plan: 'แพ็กเกจ Free',
    tipsTitle: 'Tips / ข้อแนะนำ', search: 'ค้นหาอุปกรณ์...', sendV0: 'ส่งค่าไป V0:', mock: 'ข้อมูลจำลอง',
    connecting: 'กำลังเชื่อมต่อ...', connected: 'อ่านค่าจาก Blynk ได้', failed: 'เชื่อมต่อ Blynk ไม่ได้',
    online: 'ออนไลน์', offline: 'ออฟไลน์', warning: 'เตือน', fresh: 'ใหม่', sent: 'ส่งแล้ว', sendFail: 'ส่งไม่สำเร็จ',
    noResult: 'ไม่พบอุปกรณ์', askMsg: 'ปุ่มตัวอย่าง ยังไม่ได้เชื่อมต่อ AI', mapFail: 'โหลดแผนที่ไม่ได้',
    tips: ['ตรวจแบตเตอรี่ของเซนเซอร์ที่ออฟไลน์ก่อน', 'ตั้งเกณฑ์แจ้งเตือนอุณหภูมิให้เหมาะกับพื้นที่', 'อย่าแชร์ Auth Token ในที่สาธารณะ'],
  },
  en: {
    hello: 'Hello, Ana 👋', overview: 'Your IoT system overview for today', plan: 'Free plan',
    tipsTitle: 'Tips', search: 'Search devices...', sendV0: 'Send to V0:', mock: 'Mock data',
    connecting: 'Connecting...', connected: 'Reading from Blynk', failed: 'Cannot reach Blynk',
    online: 'Online', offline: 'Offline', warning: 'Warning', fresh: 'New', sent: 'Sent', sendFail: 'Send failed',
    noResult: 'No devices found', askMsg: 'Demo button, no AI connected', mapFail: 'Map could not load',
    tips: ['Check batteries of offline sensors first', 'Set temperature alert limits per site', 'Never share your Auth Token publicly'],
  },
};
let lang = 'th', tip = 0, blynkState = 'connecting', hwOnline = null;
const $ = id => document.getElementById(id);
const t = key => TEXT[lang][key];
const num = n => n.toLocaleString('en-US');

/* ========== 3. ข้อมูลจำลอง ========== */
const KPIS = [
  { name: 'Total Devices',  value: '5,312', trend: '+2.29%', color: 'text-primary',   bg: 'bg-[#7C3E00]', icon: '▦' },
  { name: 'Online Devices', value: '4,980', trend: '+2.19%', color: 'text-[#F59E0B]', bg: 'bg-[#065F46]', icon: '✓' },
  { name: 'Active Alerts',  value: '3.5%',  trend: '-3.10%', color: 'text-[#FF5630]', bg: 'bg-[#0C2D6B]', icon: '!' },
];
const TYPES = [
  { name: 'Temperature Sensor', count: 2125, color: '#00A76F' },
  { name: 'Motion Sensor',      count: 1328, color: '#F59E0B' },
  { name: 'Smart Meter',        count: 1062, color: '#06B6D4' },
  { name: 'Camera',             count: 797,  color: '#FF5630' },
];
const TOTAL = TYPES.reduce((s, x) => s + x.count, 0);
const EVENTS = [
  { id: 'TMP-0142', value: '28.6 °C', protocol: 'MQTT', seen: '10:04', status: 'online' },
  { id: 'HUM-0087', value: '71 %',    protocol: 'HTTP', seen: '10:02', status: 'warning' },
  { id: 'PWR-0310', value: '4.2 kWh', protocol: 'LoRa', seen: '09:58', status: 'online' },
  { id: 'MOT-0025', value: '--',      protocol: 'MQTT', seen: '08:41', status: 'offline' },
  { id: 'CAM-0009', value: '1080p',   protocol: 'HTTP', seen: '10:05', status: 'fresh' },
];
const LOCATIONS = [ // id = รหัสประเทศในข้อมูลแผนที่ (ISO 3166)
  { name: 'Thailand', id: '764', count: 2480, color: '#00A76F', shade: '#374151' },
  { name: 'Japan',    id: '392', count: 1620, color: '#06B6D4', shade: '#4B5563' },
  { name: 'Germany',  id: '276', count: 1212, color: '#F59E0B', shade: '#6B7280' },
];
const STATUS = [
  { key: 'online',  count: 4980, color: '#10B981' },
  { key: 'warning', count: 186,  color: '#F59E0B' },
  { key: 'offline', count: 146,  color: '#FF5630' },
];
const TOP = [
  { name: 'TMP-0142', count: 1840, color: '#00A76F' },
  { name: 'PWR-0310', count: 1525, color: '#06B6D4' },
  { name: 'HUM-0087', count: 1190, color: '#F59E0B' },
  { name: 'MOT-0025', count: 760,  color: '#FF5630' },
];
const BADGE = {
  online: 'bg-emerald-100 text-emerald-800', warning: 'bg-amber-100 text-amber-800',
  offline: 'bg-red-100 text-red-800', fresh: 'bg-cyan-100 text-cyan-800',
};

/* ========== 4. วาดส่วนต่าง ๆ ========== */
const bar = (label, right, percent, color) => `
  <li>
    <div class="mb-1 flex justify-between gap-2"><span>${label}</span><span class="font-semibold">${right}</span></div>
    <div class="h-1.5 rounded-full bg-gray-100"><div class="h-full rounded-full" style="width:${percent}%;background:${color}"></div></div>
  </li>`;

function renderMenu() {
  const items = ['Dashboard', 'Devices', 'Sensors', 'Alerts', 'Automation', 'Reports', 'Settings'];
  $('nav').innerHTML = items.map((name, i) => `
    ${name === 'Automation' ? '<p class="px-3 pt-3 text-[9px] font-semibold uppercase text-faint">PAGES</p>' : ''}
    <button class="menu ${i === 0 ? 'active' : ''}">${name}${name === 'Alerts' ? '<span class="badge ml-auto bg-cyan-100 text-cyan-800">New</span>' : ''}</button>`).join('');
  $('nav').addEventListener('click', e => {
    const btn = e.target.closest('.menu');
    if (!btn) return;
    $('nav').querySelector('.active').classList.remove('active');
    btn.classList.add('active');
  });
}

function renderEvents() {
  const q = $('search').value.trim().toLowerCase();
  const rows = EVENTS.filter(e => `${e.id} ${e.protocol}`.toLowerCase().includes(q));
  $('events').innerHTML = rows.map(e => `
    <tr class="border-b border-dashed border-line transition duration-150 hover:bg-gray-50">
      <td class="p-2 font-semibold">${e.id}</td><td class="p-2">${e.value}</td><td class="p-2">${e.protocol}</td>
      <td class="p-2 text-sub">${e.seen}</td>
      <td class="p-2"><span class="badge ${BADGE[e.status]}">${t(e.status)}</span></td>
      <td class="p-2"><button class="rounded-md border border-line px-2 py-1 hover:bg-gray-100" data-id="${e.id}">View</button></td>
    </tr>`).join('') || `<tr><td colspan="6" class="p-3 text-center text-faint">${t('noResult')}</td></tr>`;
}

function renderLists() {
  $('kpis').innerHTML = KPIS.map(k => `
    <article class="card flex items-center gap-4">
      <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[16px] font-bold text-white ${k.bg}">${k.icon}</span>
      <div><p class="text-sub">${k.name}</p><p class="text-[22px] font-bold">${k.value}</p></div>
      <div class="ml-auto text-right"><p class="font-semibold ${k.color}">${k.trend}</p><p class="text-[10px] text-faint">${t('mock')}</p></div>
    </article>`).join('');
  $('typeLegend').innerHTML = TYPES.map(x => `
    <li class="flex items-center gap-2"><span style="color:${x.color}">●</span><span>${x.name}</span>
      <span class="ml-auto text-sub">${num(x.count)}</span><span class="w-9 text-right font-semibold">${Math.round(x.count / TOTAL * 100)}%</span></li>`).join('');
  $('locations').innerHTML = LOCATIONS.map(x => bar(x.name, num(x.count), x.count / TOTAL * 100, x.color)).join('');
  $('statusList').innerHTML = STATUS.map(x => bar(t(x.key), num(x.count), x.count / TOTAL * 100, x.color)).join('');
  $('topList').innerHTML = TOP.map(x => bar(x.name, `${num(x.count)} msg`, x.count / TOP[0].count * 100, x.color)).join('');
}

function renderBlynkStatus() {
  $('blynkStatus').textContent = t(blynkState);
  const key = hwOnline === null ? null : hwOnline ? 'online' : 'offline';
  $('hwBadge').className = `badge ${key ? BADGE[key] : 'bg-gray-100 text-sub'}`;
  $('hwBadge').textContent = key ? t(key) : '--';
}

function applyLanguage() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
  $('search').placeholder = t('search');
  $('langBtn').textContent = lang === 'th' ? 'EN' : 'TH';
  $('tipText').textContent = t('tips')[tip];
  $('detail').textContent = $('sendStatus').textContent = '';
  renderLists(); renderEvents(); renderBlynkStatus();
}

/* ========== 5. กราฟ Chart.js ========== */
function drawCharts() {
  if (!window.Chart) return;
  Chart.defaults.font.family = 'Inter, "Noto Sans Thai", system-ui, sans-serif';
  Chart.defaults.font.size = 11;
  Chart.defaults.color = '#9CA3AF';

  new Chart($('trendChart'), {
    type: 'line',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      datasets: [{
        label: 'Temperature (°C)',
        data: [25.1, 26.8, 29.4, 31.2, 30.1, 29.3, 28.9, 28.6, 28.2, 28.0, 27.1, 26.2],
        borderColor: '#00A76F', pointBackgroundColor: '#00A76F', pointRadius: 3, tension: 0.4, fill: true,
        backgroundColor: ({ chart }) => { // ไล่เฉดโปร่งใสลงล่าง
          const g = chart.ctx.createLinearGradient(0, 0, 0, chart.height);
          g.addColorStop(0, 'rgba(0,167,111,.3)');
          g.addColorStop(1, 'rgba(0,167,111,0)');
          return g;
        },
      }],
    },
    options: {
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: 'index' },
      plugins: { legend: { display: false } },
      scales: { x: { grid: { display: false } }, y: { border: { dash: [3, 3] }, grid: { color: '#E5E7EB' } } },
    },
  });

  // ปลั๊กอินเขียนเปอร์เซ็นต์สีขาวบนวงแหวน
  const percentLabels = {
    id: 'percentLabels',
    afterDatasetsDraw({ ctx, ...chart }) {
      const meta = chart._metasets[0];
      ctx.save();
      ctx.fillStyle = '#fff'; ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      meta.data.forEach((arc, i) => {
        const { x, y } = arc.tooltipPosition();
        ctx.fillText(Math.round(TYPES[i].count / TOTAL * 100) + '%', x, y);
      });
      ctx.restore();
    },
  };
  new Chart($('typeChart'), {
    type: 'doughnut',
    data: { labels: TYPES.map(x => x.name), datasets: [{ data: TYPES.map(x => x.count), backgroundColor: TYPES.map(x => x.color) }] },
    options: { maintainAspectRatio: false, cutout: '55%', plugins: { legend: { display: false } } },
    plugins: [percentLabels],
  });
}

/* ========== 6. แผนที่โลก ========== */
async function drawMap() {
  try {
    const res = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json');
    if (!res.ok) throw new Error(res.status);
    const world = await res.json();
    const countries = topojson.feature(world, world.objects.countries);
    const path = d3.geoPath(d3.geoNaturalEarth1().fitSize([320, 170], countries));
    d3.select('#map').selectAll('path').data(countries.features).join('path')
      .attr('d', path).attr('stroke', '#fff').attr('stroke-width', 0.4)
      .attr('fill', f => LOCATIONS.find(l => l.id === f.id)?.shade ?? '#E5E7EB')
      .append('title').text(f => f.properties.name);
  } catch {
    $('map').innerHTML = `<text x="160" y="85" text-anchor="middle" font-size="11" fill="#9CA3AF">${t('mapFail')}</text>`;
  }
}

/* ========== 7. Blynk: อ่านและส่งค่า ========== */
async function blynk(path) {
  const res = await fetch(`${BLYNK.server}/${path}`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
  if (!res.ok) throw new Error(res.status);
  return (await res.text()).trim();
}

async function pollBlynk() {
  try {
    const [value, hw] = await Promise.all([
      blynk(`get?token=${BLYNK.token}&${BLYNK.readPin}`),
      blynk(`isHardwareConnected?token=${BLYNK.token}`),
    ]);
    $('liveValue').textContent = value || '--';
    hwOnline = hw === 'true';
    blynkState = 'connected';
  } catch {
    $('liveValue').textContent = '--';
    hwOnline = null;
    blynkState = 'failed';
  }
  renderBlynkStatus();
  setTimeout(pollBlynk, 3000);
}

// ส่งค่าเฉพาะเมื่อผู้ใช้กดปุ่มเท่านั้น
document.querySelectorAll('[data-v0]').forEach(btn => btn.addEventListener('click', async () => {
  try {
    await blynk(`update?token=${BLYNK.token}&${BLYNK.writePin}=${btn.dataset.v0}`);
    $('sendStatus').textContent = `${t('sent')}: ${btn.dataset.v0}`;
  } catch {
    $('sendStatus').textContent = t('sendFail');
  }
}));

/* ========== 8. เหตุการณ์บนหน้าเว็บ ========== */
function closeDrawer() {
  $('sidebar').classList.add('-translate-x-full');
  $('overlay').classList.add('hidden');
}
$('toggleBtn').addEventListener('click', () => {
  if (window.matchMedia('(min-width: 1024px)').matches) { // จอใหญ่: พับ/กาง
    $('sidebar').classList.toggle('lg:translate-x-0');
    $('main').classList.toggle('lg:pl-40');
  } else { // มือถือ: เปิด drawer
    $('sidebar').classList.remove('-translate-x-full');
    $('overlay').classList.remove('hidden');
  }
});
$('overlay').addEventListener('click', closeDrawer);
$('search').addEventListener('input', renderEvents);
$('langBtn').addEventListener('click', () => { lang = lang === 'th' ? 'en' : 'th'; applyLanguage(); });
$('askBtn').addEventListener('click', () => alert(t('askMsg')));
const moveTip = step => {
  tip = (tip + step + t('tips').length) % t('tips').length;
  $('tipText').textContent = t('tips')[tip];
};
$('tipPrev').addEventListener('click', () => moveTip(-1));
$('tipNext').addEventListener('click', () => moveTip(1));
$('events').addEventListener('click', e => {
  const row = EVENTS.find(x => x.id === e.target.dataset.id);
  if (row) $('detail').textContent = `${row.id} · ${row.value} · ${row.protocol} · ${row.seen} · ${t(row.status)}`;
});

/* ========== 9. เริ่มทำงาน ========== */
renderMenu();
applyLanguage();
drawCharts();
drawMap();
pollBlynk();
