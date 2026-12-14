// Код оригинального сайта shester666.netlify.app. Логика не менялась:
// каждый блок запускается только на той странице, где есть его разметка.

// Gear outlines: trapezoid teeth around a circle, with a centre hole
document.querySelectorAll('.gear-path').forEach(p => {
  const n = +p.dataset.teeth, R = +p.dataset.r, Ri = +p.dataset.ri, h = +p.dataset.hole;
  const cx = +(p.dataset.cx || 50), cy = +(p.dataset.cy || 50);
  const step = Math.PI * 2 / n, pts = [];
  for (let i = 0; i < n; i++) {
    const a = i * step;
    [[a, Ri], [a + step * .12, R], [a + step * .42, R], [a + step * .54, Ri]]
      .forEach(([t, r]) => pts.push((cx + r * Math.cos(t)).toFixed(2) + ' ' + (cy + r * Math.sin(t)).toFixed(2)));
  }
  p.setAttribute('d', 'M' + pts.join(' L') + ' Z M' + (cx + h) + ' ' + cy +
    ' a' + h + ' ' + h + ' 0 1 0 ' + (-2 * h) + ' 0 a' + h + ' ' + h + ' 0 1 0 ' + (2 * h) + ' 0 Z');
});

// Подсветить текущий раздел в меню
const navKey = document.body.dataset.nav;
document.querySelectorAll('.top nav a').forEach(a => {
  if (a.getAttribute('href') === navKey) a.setAttribute('aria-current', 'page');
});

// Прайс «Шестерёнки», позиции 1–11
const services = [
  { id: 1, name: 'Замена масла двигателя', price: 2000 },
  { id: 2, name: 'Замена масляного фильтра', price: 600 },
  { id: 3, name: 'Замена воздушного фильтра', price: 500 },
  { id: 4, name: 'Замена свечей зажигания', price: 1800 },
  { id: 5, name: 'Замена передних тормозных колодок', price: 3500 },
  { id: 6, name: 'Замена тормозных дисков', price: 6500 },
  { id: 7, name: 'Замена ремня ГРМ', price: 12000 },
  { id: 8, name: 'Компьютерная диагностика', price: 1500, diag: true },
  { id: 9, name: 'Диагностика подвески', price: 1000, diag: true },
  { id: 10, name: 'Заправка кондиционера', price: 3200, note: 'хладагент отдельно' },
  { id: 11, name: 'Шиномонтаж', price: 2400, note: '4 колеса' },
];
const byId = Object.fromEntries(services.map(s => [s.id, s]));
const FREE_DIAG_FROM = 25000, URGENT = 0.2; // прайс, п. 14 и п. 13
const fmt = n => Math.round(n).toLocaleString('ru-RU') + ' ₽';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Сумма за работу по правилам прайса: диагностика бесплатна при ремонте > 25 000 ₽, срочность +20%
function calc(ids, urgent) {
  const picked = ids.map(id => byId[id]);
  const repair = picked.filter(s => !s.diag).reduce((a, s) => a + s.price, 0);
  const freeDiag = repair > FREE_DIAG_FROM;
  const diag = freeDiag ? 0 : picked.filter(s => s.diag).reduce((a, s) => a + s.price, 0);
  const extra = urgent ? (repair + diag) * URGENT : 0;
  return { picked, repair, diag, freeDiag, extra, total: repair + diag + extra };
}

// Таблицы услуг по группам: <div class="ptable" data-ids="1,2,3,4">
document.querySelectorAll('.ptable[data-ids]').forEach(t => {
  const rows = t.dataset.ids.split(',').map(Number).map(id => byId[id]).map(s =>
    `<div class="prow"><span class="pos num">п. ${s.id}</span><span class="name">${esc(s.name)}${s.note ? `<small>${esc(s.note)}</small>` : ''}</span><span class="price num">${fmt(s.price)}</span></div>`);
  t.innerHTML = '<div class="prow head label"><span>Пункт</span><span>Работа</span><span>Цена</span></div>' + rows.join('');
});
// Цена «от» на карточках групп: <span data-from="1,2,3,4">
document.querySelectorAll('[data-from]').forEach(el => {
  el.textContent = 'от ' + fmt(Math.min(...el.dataset.from.split(',').map(id => byId[+id].price)));
});

// Заказ-наряд
const selected = new Set([1, 2, 3]); // пример: плановое ТО
const rowsEl = document.getElementById('rows');

function render() {
  const r = calc([...selected], document.getElementById('urgent').checked);

  services.filter(s => s.diag).forEach(s => {
    const row = rowsEl.querySelector(`[data-id="${s.id}"]`);
    row.classList.toggle('free', r.freeDiag);
    row.querySelector('.price').innerHTML = r.freeDiag ? `<s>${fmt(s.price)}</s>0 ₽` : fmt(s.price);
  });

  const lines = [['Работ выбрано', r.picked.length], ['Ремонт и обслуживание', fmt(r.repair)]];
  if (r.picked.some(s => s.diag)) lines.push(['Диагностика', r.freeDiag ? 'бесплатно' : fmt(r.diag)]);
  if (r.extra) lines.push(['Срочность +20%', fmt(r.extra)]);
  lines.push(['Запчасти', 'по факту']);
  document.getElementById('lines').innerHTML =
    lines.map(([k, v]) => `<div><span>${k}</span><span class="num">${v}</span></div>`).join('');
  document.getElementById('sum').textContent = fmt(r.total);

  document.getElementById('diagNote').innerHTML = !r.picked.some(s => s.diag) ? ''
    : r.freeDiag
    ? '<span class="badge ok">Диагностика бесплатно</span>'
    : `<span class="badge">До бесплатной диагностики ещё ${fmt(FREE_DIAG_FROM - r.repair + 1)}</span>`;
}

if (rowsEl) {
  services.forEach(s => {
    const row = document.createElement('label');
    row.className = 'row';
    row.dataset.id = s.id;
    row.innerHTML = `<input type="checkbox" id="svc-${s.id}" ${selected.has(s.id) ? 'checked' : ''}>
      <span class="pos num">${s.id}</span>
      <span class="name">${s.name}${s.note ? `<small>${s.note}</small>` : ''}</span>
      <span class="price num">${fmt(s.price)}</span>`;
    row.querySelector('input').addEventListener('change', e => {
      e.target.checked ? selected.add(s.id) : selected.delete(s.id);
      render();
    });
    rowsEl.appendChild(row);
  });
  document.getElementById('urgent').addEventListener('change', render);
  render();
}

// Этапы ТО: позиции прайса + работы, которых в прайсе нет
const stages = [
  { name: 'ТО-1', limit: 15000, ids: [1, 2, 8], ask: [] },
  { name: 'ТО-2', limit: 30000, ids: [1, 2, 3, 8], ask: ['Замена салонного фильтра'] },
  { name: 'ТО-3', limit: 45000, ids: [1, 2, 3, 4, 8], ask: ['Замена салонного фильтра', 'Проверка тормозной жидкости'] },
  { name: 'ТО-4', limit: 60000, ids: [1, 2, 3, 5, 8], ask: ['Замена салонного фильтра', 'Замена топливного фильтра'] },
  { name: 'ТО-5', limit: 100000, ids: [1, 2, 3, 4, 7, 8], ask: ['Замена салонного фильтра', 'Замена жидкости АКПП'] },
];
function stageFor(km) {
  const s = stages.find(s => km <= s.limit);
  if (s) return s;
  const cycle = stages.slice(1);
  return cycle[Math.floor((km - 100000) / 17500) % cycle.length];
}

const mileageEl = document.getElementById('mileage');
if (mileageEl) {
  const toUrgentEl = document.getElementById('toUrgent');
  const chipsEl = document.getElementById('chips');
  let currentStage = stageFor(+mileageEl.value);

  const renderTO = () => {
    const km = Math.max(0, +mileageEl.value || 0);
    const s = currentStage = stageFor(km);
    const r = calc(s.ids, toUrgentEl.checked);
    chipsEl.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.textContent === s.name));
    document.getElementById('toStage').innerHTML =
      `${s.name}<small>при пробеге ${km.toLocaleString('ru-RU')} км</small>`;
    const items = r.picked.map(x => {
      const free = x.diag && r.freeDiag;
      return `<li class="${free ? 'free' : ''}"><span class="pos num">№${x.id}</span><span class="name">${x.name}</span><span class="price num">${free ? 'бесплатно' : fmt(x.price)}</span></li>`;
    });
    s.ask.forEach(a => items.push(`<li class="ask"><span class="pos num">—</span><span class="name">${a}</span><span class="price">по осмотру</span></li>`));
    if (r.extra) items.push(`<li><span class="pos num">—</span><span class="name">Срочность +20%</span><span class="price num">${fmt(r.extra)}</span></li>`);
    document.getElementById('toList').innerHTML = items.join('');
    document.getElementById('toSum').textContent = fmt(r.total);
  };

  stages.forEach(s => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = s.name;
    b.addEventListener('click', () => { mileageEl.value = s.limit; renderTO(); });
    chipsEl.appendChild(b);
  });
  mileageEl.addEventListener('input', renderTO);
  toUrgentEl.addEventListener('change', renderTO);

  document.getElementById('toApply').addEventListener('click', () => {
    selected.clear();
    currentStage.ids.forEach(id => selected.add(id));
    document.getElementById('urgent').checked = toUrgentEl.checked;
    services.forEach(s => { document.getElementById('svc-' + s.id).checked = selected.has(s.id); });
    render();
    const sheet = document.getElementById('sheet');
    document.getElementById('price').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    sheet.classList.remove('flash'); void sheet.offsetWidth; sheet.classList.add('flash');
  });
  renderTO();
}

// Подсветить сегодняшний день в часах работы
const d = new Date().getDay();
document.querySelectorAll('#hoursTable tr').forEach(tr => {
  if (tr.dataset.days.split(',').map(Number).includes(d)) tr.classList.add('today');
});

// Запись на сервис
const form = document.getElementById('bookForm');
if (form) {
  const HOURS = { 0: null, 6: [10, 17] }; // остальные дни 09–19, регламент п. 1
  const pad = n => String(n).padStart(2, '0');
  const isoDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = isoDay(new Date());
  const dayLabel = s => new Date(s + 'T00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', weekday: 'short' });

  const bDate = document.getElementById('bDate'), bTime = document.getElementById('bTime');
  const bMsg = document.getElementById('bMsg'), bSubmit = document.getElementById('bSubmit');
  const say = (text, kind = '') => { bMsg.textContent = text; bMsg.className = 'form-msg ' + kind; };

  const bService = document.getElementById('bService');
  bService.innerHTML =
    services.map(s => `<option>${esc(s.name)}</option>`).join('') + '<option>Другое, по осмотру</option>';
  // Ссылка «Записаться» со страницы услуги передаёт её номер: kontakty.html?service=7#booking
  const preset = byId[+new URLSearchParams(location.search).get('service')];
  if (preset) bService.value = preset.name;

  function fillTimes() {
    const v = bDate.value;
    if (!v) { bTime.innerHTML = '<option value="">Сначала дата</option>'; bTime.disabled = true; return; }
    const wd = new Date(v + 'T00:00').getDay();
    const h = wd in HOURS ? HOURS[wd] : [9, 19];
    if (!h) { bTime.innerHTML = '<option value="">Воскресенье — выходной</option>'; bTime.disabled = true; return; }
    const opts = [];
    for (let x = h[0]; x < h[1]; x++) opts.push(`<option>${pad(x)}:00</option>`);
    bTime.innerHTML = opts.join(''); bTime.disabled = false;
  }
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + (tomorrow.getDay() === 6 ? 2 : 1));
  bDate.min = today; bDate.value = isoDay(tomorrow);
  bDate.addEventListener('change', fillTimes);
  fillTimes();

  // Заявка уходит в n8n (воркфлоу «Шестерёнка — запись с сайта»), оттуда — в Google Таблицу и в Telegram администратору.
  // Адрес — постоянный туннель Microsoft Dev Tunnels (туннель shesterenka.euw), порт 5679.
  // Порт 5679 ведёт не напрямую в n8n, а в прокси .claude/webhook-proxy.cjs: прокси пропускает
  // только пути /webhook/*, поэтому редактор n8n остаётся закрытым снаружи, а заявки доходят.
  // Прокси должен быть запущен на этом компьютере — `node .claude/webhook-proxy.cjs`,
  // иначе заявки с сайта не дойдут. Поднять туннель заново: `devtunnel host shesterenka.euw`.
  const BOOKING_URL = 'https://hq6h6q6h-5679.euw.devtunnels.ms/webhook/shesterenka-booking';
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const val = id => document.getElementById(id).value.trim();
    const name = val('bName'), phone = val('bPhone');
    if (!name) return say('Укажите имя.', 'err');
    if (phone.replace(/\D/g, '').length < 10) return say('Укажите телефон, минимум 10 цифр.', 'err');
    if (!bDate.value || bDate.value < today) return say('Выберите дату не раньше сегодняшней.', 'err');
    if (bTime.disabled || !bTime.value) return say('В воскресенье сервис не работает. Выберите другой день.', 'err');
    if (!document.getElementById('bConsent').checked) return say('Отметьте согласие на обработку персональных данных.', 'err');
    const body = new URLSearchParams({
      name, phone, car: val('bCar'), service: val('bService'), note: val('bNote'),
      date: bDate.value, time: bTime.value, website: val('bWebsite'),
    });
    bSubmit.disabled = true; say('Отправляем…');
    try {
      const res = await fetch(BOOKING_URL, { method: 'POST', body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || '');
      say(`Заявка принята: ${dayLabel(bDate.value)}, ${bTime.value}. Администратор перезвонит и подтвердит время.`, 'ok');
      form.reset(); bDate.value = isoDay(tomorrow); fillTimes();
      if (preset) bService.value = preset.name;
    } catch (err) {
      say((err.name === 'Error' && err.message) || 'Не удалось отправить заявку. Проверьте интернет и попробуйте ещё раз.', 'err');
    } finally { bSubmit.disabled = false; }
  });
}
