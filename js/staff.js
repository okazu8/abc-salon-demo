'use strict';

/* ─────────────────────────────────────────
   ダミーデータ
───────────────────────────────────────── */
const DUMMY_RESERVATIONS = [
  // 今月のダミー予約（日 → 予約配列）
  { date: offset(0), time: '10:00', name: '山田 花子', course: 'アロマ（全身）90分', staff: '田村 さくら', status: 'confirmed', id: 'R001', phone: '090-1234-5678', note: '肩甲骨周りが特に張り気味' },
  { date: offset(0), time: '12:30', name: '田中 美咲', course: 'ヘッドスパ 45分', staff: '中島 あかね', status: 'confirmed', id: 'R002', phone: '080-9876-5432', note: '' },
  { date: offset(0), time: '15:00', name: '佐藤 綾子', course: 'アロマ（脱衣）120分', staff: '松本 ゆり', status: 'pending', id: 'R003', phone: '090-5555-1111', note: '初回のため丁寧に説明' },
  { date: offset(1), time: '11:00', name: '鈴木 由美', course: 'アロマ（全身）60分', staff: '田村 さくら', status: 'confirmed', id: 'R004', phone: '070-2222-3333', note: '' },
  { date: offset(1), time: '14:00', name: '高橋 恵子', course: 'フット＋ヘッド 60分', staff: '中島 あかね', status: 'confirmed', id: 'R005', phone: '080-4444-6666', note: '足の浮腫みが気になるとのこと' },
  { date: offset(2), time: '10:30', name: '伊藤 麻衣', course: 'アロマ（全身）90分', staff: '松本 ゆり', status: 'confirmed', id: 'R006', phone: '090-7777-8888', note: '' },
  { date: offset(3), time: '13:00', name: '渡辺 奈々', course: 'アロマ（脱衣）90分', staff: '田村 さくら', status: 'pending', id: 'R007', phone: '080-1111-2222', note: '' },
  { date: offset(3), time: '16:00', name: '山田 花子', course: 'アロマ（全身）60分', staff: '中島 あかね', status: 'confirmed', id: 'R008', phone: '090-1234-5678', note: 'リピーター' },
  { date: offset(-1), time: '11:00', name: '木村 沙織', course: 'ヘッドスパ 45分', staff: '田村 さくら', status: 'done', id: 'R009', phone: '070-9999-0000', note: '' },
  { date: offset(-1), time: '14:30', name: '斉藤 裕子', course: 'アロマ（全身）90分', staff: '松本 ゆり', status: 'done', id: 'R010', phone: '080-3333-4444', note: '次回はヘッドスパ希望' },
  { date: offset(-2), time: '10:00', name: '加藤 みき', course: 'アロマ（全身）120分', staff: '中島 あかね', status: 'cancelled', id: 'R011', phone: '090-6666-7777', note: '当日キャンセル' },
  { date: offset(7), time: '10:00', name: '中村 ひとみ', course: 'アロマ（脱衣）90分', staff: '田村 さくら', status: 'confirmed', id: 'R012', phone: '080-5555-6666', note: '' },
];

const STAFF_LIST = [
  { name: '田村 さくら', color: '#c4a882', light: '#faf0e4' },
  { name: '中島 あかね',  color: '#6b9e6b', light: '#e8f4e8' },
  { name: '松本 ゆり',    color: '#7b8fc4', light: '#e6eaf8' },
];

// 曜日（0=日）ごとのシフトパターン → null（休日）| { start, end, type }
const SHIFT_PATTERNS = [
  // 田村 さくら: Mon-Wed,Fri 10-19, Sat 10-15(半日), 日/木 休
  dow => [0, 4].includes(dow) ? null
       : dow === 6 ? { start: '10:00', end: '15:00', type: 'half' }
       : { start: '10:00', end: '19:00', type: 'open' },
  // 中島 あかね: Tue-Sun 11-20, 月 休
  dow => dow === 1 ? null : { start: '11:00', end: '20:00', type: 'open' },
  // 松本 ゆり: Mon-Sat 10-18 (木のみ 10-14 半日), 日 休
  dow => dow === 0 ? null
       : dow === 4 ? { start: '10:00', end: '14:00', type: 'half' }
       : { start: '10:00', end: '18:00', type: 'open' },
];

// 前月〜翌々月の範囲でシフトデータを生成
const SHIFT_DATA = (() => {
  const data = {};
  const s = new Date(); s.setMonth(s.getMonth() - 1); s.setDate(1);
  const e = new Date(); e.setMonth(e.getMonth() + 2); e.setDate(0);
  const d = new Date(s);
  while (d <= e) {
    const ds = d.toISOString().slice(0, 10);
    SHIFT_PATTERNS.forEach((pat, i) => { data[`${i}-${ds}`] = pat(d.getDay()); });
    d.setDate(d.getDate() + 1);
  }
  return data;
})();

function getShift(staffIdx, dateStr) { return SHIFT_DATA[`${staffIdx}-${dateStr}`] ?? null; }

const HOUR_H = 56; // px per hour
let shiftView = 'day';
let shiftDate = new Date();

function offset(d) {
  const dt = new Date();
  dt.setDate(dt.getDate() + d);
  return dt.toISOString().slice(0, 10);
}

/* ─────────────────────────────────────────
   初期化
───────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {

  // ストアバッジ
  const store = sessionStorage.getItem('staff_store') || '';
  const badge = document.getElementById('store-badge');
  if (badge && store) badge.textContent = store;

  // ログアウト
  document.getElementById('logout-btn')?.addEventListener('click', () => {
    sessionStorage.removeItem('staff_token');
    sessionStorage.removeItem('staff_store');
    location.href = 'staff-login.html';
  });

  // タブ切り替え
  document.querySelectorAll('.staff-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.staff-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.staff-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    });
  });

  initCalendar();
  initTreatmentForm();
  initShift();
  initModal();
});

/* ─────────────────────────────────────────
   カレンダー
───────────────────────────────────────── */
let calYear, calMonth, selectedDate = null;

function initCalendar() {
  const now = new Date();
  calYear  = now.getFullYear();
  calMonth = now.getMonth();
  renderCalendar();

  document.getElementById('cal-prev').addEventListener('click', () => {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
  });
  document.getElementById('cal-next').addEventListener('click', () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
  });
  document.getElementById('cal-today-btn').addEventListener('click', () => {
    const now = new Date();
    calYear  = now.getFullYear();
    calMonth = now.getMonth();
    selectedDate = now.toISOString().slice(0, 10);
    renderCalendar();
    renderResvList(selectedDate);
  });
}

function renderCalendar() {
  const title = document.getElementById('cal-month-title');
  const grid  = document.getElementById('cal-grid');
  title.textContent = `${calYear}年${calMonth + 1}月`;
  grid.innerHTML = '';

  const dayNames = ['日','月','火','水','木','金','土'];
  const classes  = ['sun','','','','','','sat'];
  dayNames.forEach((d, i) => {
    const el = document.createElement('div');
    el.className = `cal-day-name ${classes[i]}`;
    el.textContent = d;
    grid.appendChild(el);
  });

  const firstDay  = new Date(calYear, calMonth, 1).getDay();
  const lastDate  = new Date(calYear, calMonth + 1, 0).getDate();
  const prevLast  = new Date(calYear, calMonth, 0).getDate();
  const today     = new Date().toISOString().slice(0, 10);
  const totalCells = Math.ceil((firstDay + lastDate) / 7) * 7;

  for (let i = 0; i < totalCells; i++) {
    const cell = document.createElement('div');
    cell.className = 'cal-cell';

    let date, isOther = false;
    if (i < firstDay) {
      date = new Date(calYear, calMonth - 1, prevLast - firstDay + i + 1);
      isOther = true;
    } else if (i >= firstDay + lastDate) {
      date = new Date(calYear, calMonth + 1, i - firstDay - lastDate + 1);
      isOther = true;
    } else {
      date = new Date(calYear, calMonth, i - firstDay + 1);
    }

    const dateStr = date.toISOString().slice(0, 10);
    const dow = date.getDay();
    if (dow === 0) cell.classList.add('sun');
    if (dow === 6) cell.classList.add('sat');
    if (isOther)  cell.classList.add('other-month');
    if (dateStr === today)        cell.classList.add('today');
    if (dateStr === selectedDate) cell.classList.add('selected');

    const dateEl = document.createElement('div');
    dateEl.className = 'cal-date';
    dateEl.textContent = date.getDate();
    cell.appendChild(dateEl);

    // ダミー予約ドット
    const dayResvs = DUMMY_RESERVATIONS.filter(r => r.date === dateStr && r.status !== 'cancelled');
    if (dayResvs.length > 0) {
      const wrap = document.createElement('div');
      wrap.className = 'cal-badge-wrap';
      const maxDots = Math.min(dayResvs.length, 4);
      for (let d = 0; d < maxDots; d++) {
        const dot = document.createElement('div');
        dot.className = 'cal-badge' + (dayResvs.length >= 4 ? ' full' : dayResvs.length >= 2 ? ' few' : '');
        wrap.appendChild(dot);
      }
      cell.appendChild(wrap);
    }

    cell.addEventListener('click', () => {
      selectedDate = dateStr;
      renderCalendar();
      renderResvList(dateStr);
    });

    grid.appendChild(cell);
  }
}

/* ─────────────────────────────────────────
   予約リスト
───────────────────────────────────────── */
const STATUS_LABEL = {
  confirmed: '予約確定',
  pending:   '仮予約',
  done:      '施術済み',
  cancelled: 'キャンセル',
};
const STATUS_CLASS = {
  confirmed: 'status--confirmed',
  pending:   'status--pending',
  done:      'status--done',
  cancelled: 'status--cancelled',
};

function renderResvList(dateStr) {
  const list      = document.getElementById('resv-list');
  const titleEl   = document.getElementById('resv-date-title');
  const countEl   = document.getElementById('resv-count');
  const dt        = new Date(dateStr + 'T00:00:00');
  const dayNames  = ['日','月','火','水','木','金','土'];
  titleEl.textContent = `${dt.getMonth()+1}月${dt.getDate()}日（${dayNames[dt.getDay()]}）の予約`;

  const resvs = DUMMY_RESERVATIONS
    .filter(r => r.date === dateStr)
    .sort((a, b) => a.time.localeCompare(b.time));

  countEl.textContent = resvs.filter(r => r.status !== 'cancelled').length + '件';
  list.innerHTML = '';

  if (resvs.length === 0) {
    list.innerHTML = '<p class="staff-empty">予約はありません</p>';
    return;
  }

  resvs.forEach(r => {
    const item = document.createElement('div');
    item.className = 'staff-resv-item';
    item.innerHTML = `
      <div class="resv-time">${r.time}</div>
      <div class="resv-info">
        <div class="resv-info__name">${r.name}</div>
        <div class="resv-info__course">${r.course} ／ ${r.staff}</div>
      </div>
      <span class="resv-status-badge ${STATUS_CLASS[r.status]}">${STATUS_LABEL[r.status]}</span>
    `;
    item.addEventListener('click', () => openModal(r));
    list.appendChild(item);
  });
}

/* ─────────────────────────────────────────
   モーダル
───────────────────────────────────────── */
let currentResv = null;

function initModal() {
  const overlay = document.getElementById('modal-overlay');
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });

  document.getElementById('modal-to-record').addEventListener('click', () => {
    closeModal();
    if (currentResv) openTreatmentModal(currentResv);
  });
}

function openModal(resv) {
  currentResv = resv;
  const body = document.getElementById('modal-body');
  body.innerHTML = `
    <div class="modal-status-row">
      <span class="modal-time-big">${resv.time}</span>
      <span class="resv-status-badge ${STATUS_CLASS[resv.status]}">${STATUS_LABEL[resv.status]}</span>
    </div>
    <div class="modal-detail-grid">
      <span class="modal-detail-label">お客様名</span><span>${resv.name}</span>
      <span class="modal-detail-label">電話番号</span><span>${resv.phone || '—'}</span>
      <span class="modal-detail-label">コース</span><span>${resv.course}</span>
      <span class="modal-detail-label">担当スタッフ</span><span>${resv.staff}</span>
      <span class="modal-detail-label">予約ID</span><span>#${resv.id}</span>
      <span class="modal-detail-label">備考</span><span>${resv.note || '—'}</span>
    </div>
  `;
  document.getElementById('modal-title').textContent = `予約詳細 — ${resv.name} 様`;
  document.getElementById('modal-overlay').hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal-overlay').hidden = true;
  document.body.style.overflow = '';
}

/* ─────────────────────────────────────────
   施術記録モーダル
───────────────────────────────────────── */
function initTreatmentForm() {
  const overlay = document.getElementById('treatment-modal-overlay');

  // 閉じるボタン・背景クリック
  document.getElementById('treatment-modal-close').addEventListener('click', closeTreatmentModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeTreatmentModal(); });

  // リセットボタン（フォームのreset + スター初期化）
  document.getElementById('treatment-modal-reset').addEventListener('click', () => {
    document.getElementById('treatment-form').reset();
    document.getElementById('tr-rating').value = '0';
    document.querySelectorAll('.star').forEach(s => s.classList.remove('active'));
    document.getElementById('tr-alert').hidden = true;
  });

  // スター評価
  const stars    = document.querySelectorAll('.star');
  const ratingEl = document.getElementById('tr-rating');
  stars.forEach(star => {
    star.addEventListener('click', () => {
      const val = Number(star.dataset.val);
      ratingEl.value = val;
      stars.forEach(s => s.classList.toggle('active', Number(s.dataset.val) <= val));
    });
    star.addEventListener('mouseover', () => {
      const val = Number(star.dataset.val);
      stars.forEach(s => s.classList.toggle('active', Number(s.dataset.val) <= val));
    });
  });
  document.getElementById('star-rating').addEventListener('mouseleave', () => {
    const val = Number(ratingEl.value);
    stars.forEach(s => s.classList.toggle('active', Number(s.dataset.val) <= val));
  });

  // 送信
  document.getElementById('treatment-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('tr-alert');
    alertEl.textContent = '✓ 施術記録を保存しました（ダミー）';
    alertEl.className = 'form-alert is-success';
    alertEl.hidden = false;
    setTimeout(() => {
      alertEl.hidden = true;
      closeTreatmentModal();
    }, 2000);
  });
}

function openTreatmentModal(resv) {
  // 予約情報をオートフィル
  document.getElementById('tr-customer-name').value = resv.name;
  document.getElementById('tr-date').value           = resv.date;
  document.getElementById('tr-start').value          = resv.time;
  document.getElementById('tr-course').value         = resv.course;
  document.getElementById('tr-staff').value          = resv.staff;
  document.getElementById('treatment-modal-sub').textContent = `予約 #${resv.id} ／ ${resv.name} 様`;

  // その他フィールドをリセット
  document.getElementById('tr-memo').value    = '';
  document.getElementById('tr-advice').value  = '';
  document.getElementById('tr-rating').value  = '0';
  document.querySelectorAll('.star').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.chip-check input').forEach(cb => cb.checked = false);
  document.getElementById('tr-alert').hidden  = true;

  document.getElementById('treatment-modal-overlay').hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeTreatmentModal() {
  document.getElementById('treatment-modal-overlay').hidden = true;
  document.body.style.overflow = '';
}

/* ─────────────────────────────────────────
   シフト（タイムテーブル）
───────────────────────────────────────── */
function getWeekStart(d) {
  const dt = new Date(d);
  dt.setDate(dt.getDate() - dt.getDay());
  return dt;
}

function initShift() {
  document.querySelectorAll('.shift-view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.shift-view-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      shiftView = btn.dataset.view;
      renderShiftView();
    });
  });
  document.getElementById('shift-prev').addEventListener('click', () => navigateShift(-1));
  document.getElementById('shift-next').addEventListener('click', () => navigateShift(1));
  document.getElementById('shift-today-btn').addEventListener('click', () => {
    shiftDate = new Date();
    renderShiftView();
  });
  renderShiftView();
}

function navigateShift(dir) {
  if (shiftView === 'day')       shiftDate.setDate(shiftDate.getDate() + dir);
  else if (shiftView === 'week') shiftDate.setDate(shiftDate.getDate() + dir * 7);
  else                           shiftDate.setMonth(shiftDate.getMonth() + dir);
  renderShiftView();
}

function renderShiftView() {
  const DAY = ['日','月','火','水','木','金','土'];
  const d   = shiftDate;
  const label = document.getElementById('shift-date-label');

  document.querySelectorAll('.shift-view').forEach(v => v.classList.remove('active'));
  document.getElementById(`shift-view-${shiftView}`).classList.add('active');

  if (shiftView === 'day') {
    label.textContent = `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日（${DAY[d.getDay()]}）`;
    renderDayView();
  } else if (shiftView === 'week') {
    const ws = getWeekStart(d);
    const we = new Date(ws); we.setDate(we.getDate() + 6);
    label.textContent = `${ws.getMonth()+1}/${ws.getDate()} 〜 ${we.getMonth()+1}/${we.getDate()}`;
    renderWeekView();
  } else {
    label.textContent = `${d.getFullYear()}年${d.getMonth()+1}月`;
    renderMonthView();
  }
}

/* ── 日別タイムテーブル ── */
function renderDayView() {
  const dateStr = shiftDate.toISOString().slice(0, 10);
  const wrap = document.getElementById('tt-wrap');

  let h = `<div class="tt-outer"><div class="tt-grid">`;
  h += `<div class="tt-corner"></div>`;
  h += `<div class="tt-header-row">`;
  STAFF_LIST.forEach(s => {
    h += `<div class="tt-col-header"><span class="tt-name-dot" style="background:${s.color}"></span>${s.name}</div>`;
  });
  h += `</div>`;
  h += `<div class="tt-time-axis">`;
  for (let hr = 0; hr < 24; hr++) {
    h += `<div class="tt-hour-slot"><span class="tt-hour-label">${String(hr).padStart(2,'0')}:00</span></div>`;
  }
  h += `</div>`;
  h += `<div class="tt-cols-area">`;
  STAFF_LIST.forEach((s, i) => {
    const shift = getShift(i, dateStr);
    h += `<div class="tt-col">`;
    for (let hr = 0; hr < 24; hr++) {
      h += `<div class="tt-hour-line" style="top:${hr * HOUR_H}px"></div>`;
      h += `<div class="tt-half-line" style="top:${hr * HOUR_H + HOUR_H / 2}px"></div>`;
    }
    if (shift) {
      const top    = timeToMinutes(shift.start) / 60 * HOUR_H;
      const height = (timeToMinutes(shift.end) - timeToMinutes(shift.start)) / 60 * HOUR_H;
      h += `<div class="tt-block" style="top:${top}px;height:${height}px;background:${s.light};border-left-color:${s.color}">
              <span class="tt-block-time" style="color:${s.color}">${shift.start}–${shift.end}</span>
              <span class="tt-block-type">${shift.type === 'half' ? '半日' : '出勤'}</span>
            </div>`;
    } else {
      h += `<div class="tt-off-bg"><span>休日</span></div>`;
    }
    h += `</div>`;
  });
  h += `</div></div></div>`;

  wrap.innerHTML = h;

  // 現在時刻 or 9:00 にスクロール
  const now = new Date();
  const scrollHour = now.toISOString().slice(0, 10) === dateStr ? Math.max(0, now.getHours() - 1) : 8;
  const outer = wrap.querySelector('.tt-outer');
  if (outer) outer.scrollTop = scrollHour * HOUR_H;
}

function timeToMinutes(t) {
  const [hr, m] = t.split(':').map(Number);
  return hr * 60 + m;
}

/* ── 週別テーブル ── */
function renderWeekView() {
  const ws     = getWeekStart(shiftDate);
  const dates  = Array.from({ length: 7 }, (_, i) => { const d = new Date(ws); d.setDate(d.getDate() + i); return d; });
  const today  = new Date().toISOString().slice(0, 10);
  const DAY    = ['日','月','火','水','木','金','土'];
  const dayCls = ['sun','','','','','','sat'];
  const thead  = document.getElementById('shift-week-thead');
  const tbody  = document.getElementById('shift-week-tbody');

  thead.innerHTML = `<tr>
    <th style="min-width:110px">スタッフ</th>
    ${dates.map((d, i) => {
      const ds  = d.toISOString().slice(0, 10);
      const cls = [dayCls[i], ds === today ? 'today-col' : ''].filter(Boolean).join(' ');
      return `<th class="${cls}">${d.getMonth()+1}/${d.getDate()}<br><small>（${DAY[i]}）</small></th>`;
    }).join('')}
  </tr>`;

  tbody.innerHTML = STAFF_LIST.map((s, i) => `
    <tr>
      <td class="staff-name">
        <span class="tt-name-dot" style="background:${s.color}"></span>${s.name}
      </td>
      ${dates.map(d => {
        const ds    = d.toISOString().slice(0, 10);
        const shift = getShift(i, ds);
        if (!shift) return `<td><span class="shift-badge shift-badge--off">休日</span></td>`;
        return `<td style="background:${s.light}">
          <span class="shift-time-range" style="color:${s.color}">${shift.start}–${shift.end}</span>
          <span class="shift-badge shift-badge--${shift.type === 'half' ? 'half' : 'open'}">${shift.type === 'half' ? '半日' : '出勤'}</span>
        </td>`;
      }).join('')}
    </tr>
  `).join('');
}

/* ── 月別カレンダー ── */
function renderMonthView() {
  const year  = shiftDate.getFullYear();
  const month = shiftDate.getMonth();
  const today = new Date().toISOString().slice(0, 10);
  const DAY   = ['日','月','火','水','木','金','土'];
  const dayCls = ['sun','','','','','','sat'];
  const firstDay   = new Date(year, month, 1).getDay();
  const lastDate   = new Date(year, month + 1, 0).getDate();
  const prevLast   = new Date(year, month, 0).getDate();
  const totalCells = Math.ceil((firstDay + lastDate) / 7) * 7;

  let h = `<div class="shift-month-cal">`;
  DAY.forEach((d, i) => { h += `<div class="shift-month-dayname ${dayCls[i]}">${d}</div>`; });

  for (let c = 0; c < totalCells; c++) {
    let date, isOther = false;
    if (c < firstDay)                  { date = new Date(year, month - 1, prevLast - firstDay + c + 1); isOther = true; }
    else if (c >= firstDay + lastDate) { date = new Date(year, month + 1, c - firstDay - lastDate + 1); isOther = true; }
    else                               { date = new Date(year, month, c - firstDay + 1); }

    const ds  = date.toISOString().slice(0, 10);
    const dow = date.getDay();
    const cls = ['shift-month-cell', dayCls[dow], isOther ? 'other-month' : '', ds === today ? 'today' : ''].filter(Boolean).join(' ');

    h += `<div class="${cls}">`;
    h += `<div class="shift-month-date">${date.getDate()}</div>`;
    h += `<div class="shift-month-dots">`;
    STAFF_LIST.forEach((s, i) => {
      const shift = getShift(i, ds);
      if (shift) {
        const bg = shift.type === 'half' ? s.color + '99' : s.color;
        h += `<span class="shift-month-dot" style="background:${bg}" title="${s.name}：${shift.start}–${shift.end}"></span>`;
      } else {
        h += `<span class="shift-month-dot shift-month-dot--off" title="${s.name}：休日"></span>`;
      }
    });
    h += `</div></div>`;
  }
  h += `</div>`;

  document.getElementById('shift-month-wrap').innerHTML = h;
}
