'use strict';

const API_BASE = 'http://localhost:8000/api/managers';
const HOLIDAY_API = 'https://holidays-jp.github.io/api/v1';
const JS_TO_PY_DOW = [6, 0, 1, 2, 3, 4, 5];
const DOW_LABELS = ['月', '火', '水', '木', '金', '土', '日'];

const state = {
  month: '',
  holidays: {},
  calendarDays: [],
  businessHours: [],
  holidaysClosed: true,
  staffList: [],
  staffWorkingHours: {}, // { staffId: { pyDow: {is_working, start_time, end_time} } }
  staffIncluded: {},     // { staffId: bool }
  staffExpanded: {},     // { staffId: bool }
  shiftAssignments: {},  // { 'YYYY-MM-DD': [{staff_id, start_time, end_time}] }
};

// ── ユーティリティ ──────────────────────────────

function apiHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${sessionStorage.getItem('manager_token') || ''}`,
  };
}

function showPageToast(msg, isError = false) {
  const toast = document.getElementById('page-toast');
  toast.textContent = msg;
  toast.className = `page-toast ${isError ? 'is-error' : 'is-success'} show`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3000);
}

function setAlert(elId, msg, isError = false) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = msg;
  el.className = `form-alert ${isError ? 'is-error' : 'is-success'}`;
  el.hidden = false;
}

function hideAlert(elId) {
  const el = document.getElementById(elId);
  if (el) el.hidden = true;
}

function todayMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

// ── ステップ制御 ──────────────────────────────

function goStep(n) {
  document.querySelectorAll('.wizard-panel').forEach(p => p.classList.remove('active'));
  document.getElementById(`step-${n}`).classList.add('active');
  document.querySelectorAll('.wizard-step').forEach(s => {
    const sn = Number(s.dataset.step);
    s.classList.toggle('active', sn === n);
    s.classList.toggle('done', sn < n);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Step 1: 曜日別設定テーブル ──────────────────

function renderBhTable() {
  const wrap = document.getElementById('bh-table-wrap');
  if (!state.businessHours.length) {
    wrap.innerHTML = '<p class="empty-state">データなし</p>';
    return;
  }
  wrap.innerHTML = `
    <table class="bh-table">
      <thead><tr><th>曜日</th><th>営業</th><th>開始</th><th>終了</th></tr></thead>
      <tbody>
        ${state.businessHours.map(h => `
          <tr>
            <td class="bh-day">${h.day_label}</td>
            <td>
              <label class="switch">
                <input type="checkbox" data-dow="${h.day_of_week}" class="bh-open-chk" ${h.is_open ? 'checked' : ''}>
                <span class="switch-track"></span>
              </label>
            </td>
            <td><input type="time" class="bh-time" data-dow="${h.day_of_week}" data-field="open_time"
                 value="${h.open_time || ''}" ${h.is_open ? '' : 'disabled'}></td>
            <td><input type="time" class="bh-time" data-dow="${h.day_of_week}" data-field="close_time"
                 value="${h.close_time || ''}" ${h.is_open ? '' : 'disabled'}></td>
          </tr>`).join('')}
      </tbody>
    </table>
    <div class="bh-holiday-rule">
      <label class="switch">
        <input type="checkbox" id="holidays-closed-chk" ${state.holidaysClosed ? 'checked' : ''}>
        <span class="switch-track"></span>
      </label>
      <span>祝日は休業にする</span>
    </div>`;

  wrap.querySelectorAll('.bh-open-chk').forEach(chk => {
    chk.addEventListener('change', () => {
      const dow = Number(chk.dataset.dow);
      chk.closest('tr').querySelectorAll('.bh-time').forEach(t => { t.disabled = !chk.checked; });
      const entry = state.businessHours.find(h => h.day_of_week === dow);
      if (entry) entry.is_open = chk.checked;
    });
  });

  wrap.querySelectorAll('.bh-time').forEach(inp => {
    inp.addEventListener('change', () => {
      const entry = state.businessHours.find(h => h.day_of_week === Number(inp.dataset.dow));
      if (entry) entry[inp.dataset.field] = inp.value || null;
    });
  });

  document.getElementById('holidays-closed-chk').addEventListener('change', e => {
    state.holidaysClosed = e.target.checked;
  });
}

async function loadBusinessHours() {
  const res = await fetch(`${API_BASE}/business-hours/`, { headers: apiHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '曜日設定の取得に失敗しました');
  state.businessHours = data.business_hours;
  state.holidaysClosed = data.holidays_closed ?? true;
}

async function saveBusinessHours() {
  const res = await fetch(`${API_BASE}/business-hours/update/`, {
    method: 'POST',
    headers: apiHeaders(),
    body: JSON.stringify({ business_hours: state.businessHours, holidays_closed: state.holidaysClosed }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '保存に失敗しました');
  state.businessHours = data.business_hours;
  if (data.holidays_closed !== undefined) state.holidaysClosed = data.holidays_closed;
}

// ── 祝日取得 ──────────────────────────────────

async function fetchHolidays(yearMonth) {
  const year = yearMonth.slice(0, 4);
  const res = await fetch(`${HOLIDAY_API}/${year}/date.json`);
  if (!res.ok) throw new Error('祝日データの取得に失敗しました');
  const all = await res.json();
  state.holidays = Object.fromEntries(Object.entries(all).filter(([d]) => d.startsWith(yearMonth)));
}

// ── Step 2: 日別編集カレンダー ────────────────────

function buildCalendarDays() {
  const [year, month] = state.month.split('-').map(Number);
  const lastDate = new Date(year, month, 0).getDate();
  const bhByPyDow = Object.fromEntries(state.businessHours.map(h => [h.day_of_week, h]));
  const savedMap = Object.fromEntries(state.calendarDays.map(d => [d.date, d]));

  state.calendarDays = [];
  for (let d = 1; d <= lastDate; d++) {
    const dateStr = `${state.month}-${String(d).padStart(2, '0')}`;
    const jsDay = new Date(year, month - 1, d).getDay();
    const pyDow = JS_TO_PY_DOW[jsDay];
    const bh = bhByPyDow[pyDow];
    const holiday = state.holidays[dateStr];

    const base = savedMap[dateStr] ? { ...savedMap[dateStr] } : {
      date: dateStr, day_of_week: pyDow,
      is_open: holiday ? !state.holidaysClosed : (bh ? bh.is_open : false),
      open_time: bh ? bh.open_time : null,
      close_time: bh ? bh.close_time : null,
      is_holiday: false, holiday_name: '', confirmed: false, saved: false,
    };

    if (holiday) {
      base.is_holiday = true;
      base.holiday_name = holiday;
      if (!savedMap[dateStr] && state.holidaysClosed) base.is_open = false;
    }
    state.calendarDays.push(base);
  }
}

function renderStep2Calendar() {
  const [year, month] = state.month.split('-').map(Number);
  const firstDow = new Date(year, month - 1, 1).getDay();
  const DAY_JS = ['日', '月', '火', '水', '木', '金', '土'];

  let html = '<div class="edit-cal">';
  DAY_JS.forEach((d, i) => {
    html += `<div class="edit-dayname ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}">${d}</div>`;
  });
  for (let i = 0; i < firstDow; i++) html += '<div class="edit-cell other-month"></div>';

  state.calendarDays.forEach(day => {
    const jsDay = new Date(day.date + 'T00:00:00').getDay();
    const d = Number(day.date.slice(8));
    const cls = ['edit-cell',
      jsDay === 0 ? 'sun' : jsDay === 6 ? 'sat' : '',
      day.is_holiday ? 'holiday' : '',
      !day.is_open ? 'closed' : '',
    ].filter(Boolean).join(' ');

    html += `<div class="${cls}" data-date="${day.date}">
      <div class="edit-date-row">
        <span class="edit-date">${d}</span>
        ${day.is_holiday ? `<span class="edit-holiday-badge">${day.holiday_name}</span>` : ''}
      </div>
      <label class="edit-open-label">
        <input type="checkbox" class="edit-open-chk" data-date="${day.date}" ${day.is_open ? 'checked' : ''}>
        営業
      </label>
      <div class="edit-times ${day.is_open ? '' : 'hidden'}" data-date="${day.date}">
        <input type="time" class="edit-time" data-date="${day.date}" data-field="open_time" value="${day.open_time || ''}">
        <span>〜</span>
        <input type="time" class="edit-time" data-date="${day.date}" data-field="close_time" value="${day.close_time || ''}">
      </div>
    </div>`;
  });
  html += '</div>';

  const wrap = document.getElementById('step2-calendar');
  wrap.innerHTML = html;

  wrap.querySelectorAll('.edit-open-chk').forEach(chk => {
    chk.addEventListener('change', () => {
      const date = chk.dataset.date;
      const day = state.calendarDays.find(d => d.date === date);
      if (day) day.is_open = chk.checked;
      wrap.querySelector(`.edit-times[data-date="${date}"]`)?.classList.toggle('hidden', !chk.checked);
      wrap.querySelector(`.edit-cell[data-date="${date}"]`)?.classList.toggle('closed', !chk.checked);
    });
  });

  wrap.querySelectorAll('.edit-time').forEach(inp => {
    inp.addEventListener('change', () => {
      const day = state.calendarDays.find(d => d.date === inp.dataset.date);
      if (day) day[inp.dataset.field] = inp.value || null;
    });
  });
}

// ── Step 3: 確認サマリー ───────────────────────────

function renderStep3Summary() {
  const open = state.calendarDays.filter(d => d.is_open);
  const closed = state.calendarDays.filter(d => !d.is_open);
  const DAY_JS = ['日', '月', '火', '水', '木', '金', '土'];

  let html = `<div class="summary-stats">
    <div class="summary-stat"><span class="stat-num">${open.length}</span><span class="stat-label">営業日</span></div>
    <div class="summary-stat"><span class="stat-num">${closed.length}</span><span class="stat-label">休業日</span></div>
    <div class="summary-stat"><span class="stat-num">${Object.keys(state.holidays).length}</span><span class="stat-label">祝日</span></div>
  </div>
  <h3 class="bh-section-title" style="margin:16px 0 8px">営業日一覧</h3>
  <table class="summary-table"><thead><tr><th>日付</th><th>曜日</th><th>開始</th><th>終了</th><th>備考</th></tr></thead><tbody>`;
  open.forEach(day => {
    const jsDay = new Date(day.date + 'T00:00:00').getDay();
    html += `<tr><td>${day.date}</td><td>${DAY_JS[jsDay]}</td><td>${day.open_time || '—'}</td><td>${day.close_time || '—'}</td><td>${day.is_holiday ? day.holiday_name : ''}</td></tr>`;
  });
  html += '</tbody></table>';
  document.getElementById('step3-summary').innerHTML = html;
}

// ── APIから月別カレンダーを取得 ──────────────────────

async function loadCalendarFromApi() {
  const res = await fetch(`${API_BASE}/business-calendar/?month=${state.month}`, { headers: apiHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'カレンダー取得に失敗しました');
  state.calendarDays = data.days;
}

// ── Step 4: スタッフデータ読み込み ──────────────────

async function loadStaffAndWorkingHours() {
  const [staffRes, whRes] = await Promise.all([
    fetch(`${API_BASE}/dashboard/?month=${state.month}`, { headers: apiHeaders() }),
    fetch(`${API_BASE}/staff-working-hours/`, { headers: apiHeaders() }),
  ]);
  const staffData = await staffRes.json();
  if (!staffRes.ok) throw new Error(staffData.error || 'スタッフ取得に失敗しました');
  state.staffList = (staffData.staffs || []).filter(s => s.active_flag !== false);

  const whData = await whRes.json();
  if (whRes.ok) state.staffWorkingHours = whData.staff_working_hours || {};

  // 新スタッフのみ初期化（既存の選択状態は保持）
  state.staffList.forEach(s => {
    const sid = String(s.staff_id);
    if (!(sid in state.staffIncluded)) state.staffIncluded[sid] = true;
  });
}

// ── Step 4: 左パネル ──────────────────────────────

function renderStep4LeftPanel() {
  const panel = document.getElementById('step4-left-panel');

  let html = '<div class="step4-panel-header">スタッフ設定</div>';

  state.staffList.forEach(staff => {
    const staffId = String(staff.staff_id);
    const included = state.staffIncluded[staffId] !== false;
    const wh = state.staffWorkingHours[staffId] || {};

    const rowsHtml = [0, 1, 2, 3, 4, 5, 6].map(dow => {
      const h = wh[dow] || {};
      const working = h.is_working !== false;
      return `<tr data-dow="${dow}">
        <td class="step4-wh-day">${DOW_LABELS[dow]}</td>
        <td>
          <label class="switch switch-sm">
            <input type="checkbox" class="wh-working-chk" ${working ? 'checked' : ''}>
            <span class="switch-track"></span>
          </label>
        </td>
        <td><input type="time" class="step4-wh-time wh-start" value="${h.start_time || ''}" ${working ? '' : 'disabled'}></td>
        <td class="step4-wh-sep">〜</td>
        <td><input type="time" class="step4-wh-time wh-end" value="${h.end_time || ''}" ${working ? '' : 'disabled'}></td>
      </tr>`;
    }).join('');

    html += `<div class="step4-staff-card ${included ? '' : 'excluded'}" data-staff-id="${staffId}">
      <div class="step4-staff-card-head">
        <label class="switch switch-sm">
          <input type="checkbox" class="staff-include-chk" data-staff-id="${staffId}" ${included ? 'checked' : ''}>
          <span class="switch-track"></span>
        </label>
        <span class="step4-staff-card-name">${staff.name}</span>
        <button class="step4-expand-btn" data-staff-id="${staffId}" title="曜日別設定">▼</button>
      </div>
      <div class="step4-staff-card-body" ${state.staffExpanded[staffId] ? '' : 'hidden'}>
        <table class="step4-wh-table"><tbody>${rowsHtml}</tbody></table>
        <div class="step4-wh-footer">
          <span class="step4-wh-status"></span>
          <button class="btn btn-outline btn-xs step4-wh-apply-btn" data-staff-id="${staffId}">適用</button>
          <button class="btn btn-outline btn-xs step4-wh-save-btn" data-staff-id="${staffId}">保存</button>
        </div>
      </div>
    </div>`;
  });

  panel.innerHTML = html;

  // 展開ボタン
  panel.querySelectorAll('.step4-expand-btn').forEach(btn => {
    const staffId = btn.dataset.staffId;
    const card = panel.querySelector(`.step4-staff-card[data-staff-id="${staffId}"]`);
    const body = card.querySelector('.step4-staff-card-body');
    btn.textContent = state.staffExpanded[staffId] ? '▲' : '▼';
    btn.addEventListener('click', () => {
      const nowHidden = body.hidden;
      body.hidden = !nowHidden;
      btn.textContent = nowHidden ? '▲' : '▼';
      state.staffExpanded[staffId] = nowHidden;
    });
  });

  // 割り当てトグル → 右パネルへ即時反映
  panel.querySelectorAll('.staff-include-chk').forEach(chk => {
    chk.addEventListener('change', () => {
      const staffId = chk.dataset.staffId;
      const card = panel.querySelector(`.step4-staff-card[data-staff-id="${staffId}"]`);
      state.staffIncluded[staffId] = chk.checked;
      card?.classList.toggle('excluded', !chk.checked);

      if (chk.checked) {
        addStaffToAllMatchingDays(staffId);
      } else {
        removeStaffFromAllDays(staffId);
      }
    });
  });

  // 曜日別稼働チェック
  panel.querySelectorAll('.wh-working-chk').forEach(chk => {
    chk.addEventListener('change', () => {
      chk.closest('tr').querySelectorAll('.step4-wh-time').forEach(inp => { inp.disabled = !chk.checked; });
    });
  });

  // 適用ボタン（右パネルへ即時反映、DBには保存しない）
  panel.querySelectorAll('.step4-wh-apply-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const staffId = btn.dataset.staffId;
      const card = btn.closest('.step4-staff-card');
      applyStaffWorkingHoursFromDOM(staffId, card);
      const statusEl = card.querySelector('.step4-wh-status');
      if (statusEl) {
        statusEl.textContent = '✓ 反映しました';
        statusEl.className = 'step4-wh-status is-saved';
        setTimeout(() => { if (statusEl) statusEl.textContent = ''; }, 2000);
      }
    });
  });

  // 保存ボタン
  panel.querySelectorAll('.step4-wh-save-btn').forEach(btn => {
    btn.addEventListener('click', () => saveStaffWorkingHoursFromDOM(btn));
  });
}

// スタッフを稼働曜日に合わせて全営業日に追加
function addStaffToAllMatchingDays(staffId) {
  const wh = state.staffWorkingHours[staffId] || {};
  state.calendarDays.filter(d => d.is_open).forEach(day => {
    const pyDow = JS_TO_PY_DOW[new Date(day.date + 'T00:00:00').getDay()];
    const h = wh[String(pyDow)] || wh[pyDow];
    if (h && h.is_working === false) return; // この曜日は非稼働

    const list = document.getElementById(`sl-${day.date}`);
    if (!list) return;

    // 既に割り当て済みならスキップ
    const alreadyThere = [...list.querySelectorAll('.step4-staff-sel')]
      .some(sel => sel.value === String(staffId));
    if (alreadyThere) return;

    const startTime = h?.start_time || day.open_time || '';
    const endTime = h?.end_time || day.close_time || '';
    addStaffRowToDOM(day.date, startTime, endTime, staffId);
  });
  renderStaffSummary();
}

// スタッフを全日から削除
function removeStaffFromAllDays(staffId) {
  document.querySelectorAll('.step4-staff-entry').forEach(entry => {
    if (entry.querySelector('.step4-staff-sel')?.value === String(staffId)) {
      entry.remove();
    }
  });
  renderStaffSummary();
}

function applyStaffWorkingHoursFromDOM(staffId, card) {
  const newWh = {};
  card.querySelectorAll('.step4-wh-table tr[data-dow]').forEach(row => {
    const dow = row.dataset.dow;
    newWh[dow] = {
      is_working: row.querySelector('.wh-working-chk').checked,
      start_time: row.querySelector('.wh-start').value || null,
      end_time: row.querySelector('.wh-end').value || null,
    };
  });
  state.staffWorkingHours[staffId] = newWh;

  if (state.staffIncluded[staffId] !== false) {
    removeStaffFromAllDays(staffId);
    addStaffToAllMatchingDays(staffId);
  }
}

async function saveStaffWorkingHoursFromDOM(saveBtn) {
  const staffId = saveBtn.dataset.staffId;
  const card = saveBtn.closest('.step4-staff-card');
  const statusEl = card.querySelector('.step4-wh-status');

  saveBtn.disabled = true;
  saveBtn.textContent = '保存中…';

  const workingHours = {};
  card.querySelectorAll('.step4-wh-table tr[data-dow]').forEach(row => {
    const dow = row.dataset.dow;
    workingHours[dow] = {
      is_working: row.querySelector('.wh-working-chk').checked,
      start_time: row.querySelector('.wh-start').value || null,
      end_time: row.querySelector('.wh-end').value || null,
    };
  });

  try {
    const res = await fetch(`${API_BASE}/staff-working-hours/update/`, {
      method: 'POST',
      headers: apiHeaders(),
      body: JSON.stringify({ staff_id: staffId, working_hours: workingHours }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '保存に失敗しました');
    state.staffWorkingHours[staffId] = data.working_hours;
    if (statusEl) {
      statusEl.textContent = '✓ 保存しました';
      statusEl.className = 'step4-wh-status is-saved';
      setTimeout(() => { if (statusEl) statusEl.textContent = ''; }, 2000);
    }
  } catch (e) {
    if (statusEl) {
      statusEl.textContent = e.message;
      statusEl.className = 'step4-wh-status is-error';
    }
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = '保存';
  }
}

// ── Step 4: 右パネル（日別割り当て）─────────────────

function makeStaffOptions(selectedId = '') {
  // 割り当て対象のスタッフのみ表示
  const included = state.staffList.filter(s => state.staffIncluded[String(s.staff_id)] !== false);
  return `<option value="">— スタッフを選択 —</option>` +
    included.map(s =>
      `<option value="${s.staff_id}" ${String(s.staff_id) === String(selectedId) ? 'selected' : ''}>${s.name}</option>`
    ).join('');
}

function addStaffRowToDOM(date, defaultOpen = '', defaultClose = '', selectedStaffId = '') {
  const list = document.getElementById(`sl-${date}`);
  if (!list) return;

  const pyDow = JS_TO_PY_DOW[new Date(date + 'T00:00:00').getDay()];
  const row = document.createElement('div');
  row.className = 'step4-staff-entry';
  row.innerHTML = `
    <select class="step4-staff-sel">${makeStaffOptions(selectedStaffId)}</select>
    <input type="time" class="step4-time step4-start" value="${defaultOpen}">
    <span class="step4-time-sep">〜</span>
    <input type="time" class="step4-time step4-end" value="${defaultClose}">
    <button class="step4-remove-btn" title="削除">×</button>`;

  const sel = row.querySelector('.step4-staff-sel');
  const startInp = row.querySelector('.step4-start');
  const endInp = row.querySelector('.step4-end');

  // スタッフ変更時に曜日別稼働時間を反映
  sel.addEventListener('change', () => {
    const staffId = sel.value;
    if (staffId) {
      const wh = state.staffWorkingHours[staffId];
      const h = wh?.[String(pyDow)] ?? wh?.[pyDow];
      if (h && h.is_working !== false) {
        if (h.start_time) startInp.value = h.start_time;
        if (h.end_time) endInp.value = h.end_time;
      }
    }
    renderStaffSummary();
  });

  startInp.addEventListener('change', renderStaffSummary);
  endInp.addEventListener('change', renderStaffSummary);
  row.querySelector('.step4-remove-btn').addEventListener('click', () => {
    row.remove();
    renderStaffSummary();
  });

  list.appendChild(row);
}

function collectStep4State() {
  state.shiftAssignments = {};
  document.querySelectorAll('.step4-day-block').forEach(block => {
    const date = block.dataset.date;
    state.shiftAssignments[date] = [];
    block.querySelectorAll('.step4-staff-entry').forEach(entry => {
      state.shiftAssignments[date].push({
        staff_id: entry.querySelector('.step4-staff-sel').value,
        start_time: entry.querySelector('.step4-start').value,
        end_time: entry.querySelector('.step4-end').value,
      });
    });
  });
}

function renderStep4AssignArea() {
  const openDays = state.calendarDays.filter(d => d.is_open);
  const DAY_JS = ['日', '月', '火', '水', '木', '金', '土'];
  const wrap = document.getElementById('step4-shift-wrap');

  if (!openDays.length) {
    wrap.innerHTML = '<p class="empty-state">営業日がありません</p>';
    return;
  }

  // 日別ブロックを描画（スタッフ行はまだ追加しない）
  let html = '';
  openDays.forEach(day => {
    const jsDay = new Date(day.date + 'T00:00:00').getDay();
    const dayCls = ['step4-day-block',
      jsDay === 0 ? 'sun' : jsDay === 6 ? 'sat' : '',
      day.is_holiday ? 'holiday' : '',
    ].filter(Boolean).join(' ');

    html += `<div class="${dayCls}" data-date="${day.date}"
               data-open="${day.open_time || ''}" data-close="${day.close_time || ''}">
      <div class="step4-day-head">
        <span class="step4-date">${parseInt(day.date.slice(5, 7))}/${parseInt(day.date.slice(8, 10))}</span>
        <span class="step4-weekday">${DAY_JS[jsDay]}</span>
        ${day.is_holiday ? `<span class="step4-holiday-name">${day.holiday_name}</span>` : ''}
        ${day.open_time ? `<span class="step4-biz-hours">${day.open_time}〜${day.close_time || ''}</span>` : ''}
        <button class="btn btn-outline btn-xs step4-add-btn" data-date="${day.date}">＋スタッフ追加</button>
      </div>
      <div class="step4-staff-list" id="sl-${day.date}"></div>
    </div>`;
  });
  wrap.innerHTML = html;

  wrap.querySelectorAll('.step4-add-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const block = btn.closest('.step4-day-block');
      addStaffRowToDOM(btn.dataset.date, block.dataset.open, block.dataset.close);
      renderStaffSummary();
    });
  });

  // 再訪問時は保存済み状態を復元、初回は全スタッフを自動アサイン
  const hasSaved = Object.keys(state.shiftAssignments).length > 0;
  if (hasSaved) {
    openDays.forEach(day => {
      (state.shiftAssignments[day.date] || []).forEach(row => {
        if (row.staff_id) addStaffRowToDOM(day.date, row.start_time, row.end_time, row.staff_id);
      });
    });
  } else {
    // 初回：含めるスタッフを稼働曜日に合わせて自動追加
    state.staffList.forEach(staff => {
      if (state.staffIncluded[String(staff.staff_id)] !== false) {
        addStaffToAllMatchingDays(String(staff.staff_id));
      }
    });
  }
}

function renderStep4() {
  renderStep4AssignArea();   // 右パネルを先に描画（左パネルのトグルが右パネルを操作するため）
  renderStep4LeftPanel();
  renderStaffSummary();
}

function renderStaffSummary() {
  const summaryWrap = document.getElementById('step4-staff-summary');
  if (!summaryWrap) return;

  const DAY_JS = ['日', '月', '火', '水', '木', '金', '土'];
  const byStaff = {};

  document.querySelectorAll('.step4-day-block').forEach(block => {
    const date = block.dataset.date;
    const jsDay = new Date(date + 'T00:00:00').getDay();
    block.querySelectorAll('.step4-staff-entry').forEach(entry => {
      const staffId = entry.querySelector('.step4-staff-sel').value;
      const start = entry.querySelector('.step4-start').value;
      const end = entry.querySelector('.step4-end').value;
      if (!staffId) return;
      if (!byStaff[staffId]) byStaff[staffId] = [];
      byStaff[staffId].push({ date, jsDay, start, end });
    });
  });

  if (!Object.keys(byStaff).length) {
    summaryWrap.innerHTML = '<p class="empty-state" style="padding:16px 0">スタッフが割り当てられていません</p>';
    return;
  }

  let html = '<table class="staff-sum-table"><thead><tr><th>スタッフ</th><th>出勤日数</th><th>合計稼働時間</th><th>出勤予定日</th></tr></thead><tbody>';

  for (const [staffId, entries] of Object.entries(byStaff)) {
    const staff = state.staffList.find(s => String(s.staff_id) === String(staffId));
    const name = staff ? staff.name : `ID: ${staffId}`;
    let totalMins = 0;
    const dayLabels = entries.map(e => {
      const [sh = 0, sm = 0] = (e.start || '').split(':').map(Number);
      const [eh = 0, em = 0] = (e.end || '').split(':').map(Number);
      const diff = (eh * 60 + em) - (sh * 60 + sm);
      if (diff > 0) totalMins += diff;
      return `${parseInt(e.date.slice(5, 7))}/${parseInt(e.date.slice(8, 10))}(${DAY_JS[e.jsDay]})`;
    });
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    html += `<tr>
      <td class="staff-sum-name">${name}</td>
      <td class="staff-sum-count">${entries.length}日</td>
      <td class="staff-sum-hours">${totalMins > 0 ? `${h}h${m ? m + 'm' : ''}` : '—'}</td>
      <td class="staff-sum-dates">${dayLabels.join('、')}</td>
    </tr>`;
  }
  html += '</tbody></table>';
  summaryWrap.innerHTML = html;
}

async function saveShiftAssignments() {
  const assignments = [];
  document.querySelectorAll('.step4-day-block').forEach(block => {
    const date = block.dataset.date;
    block.querySelectorAll('.step4-staff-entry').forEach(entry => {
      const staffId = entry.querySelector('.step4-staff-sel').value;
      const startTime = entry.querySelector('.step4-start').value;
      const endTime = entry.querySelector('.step4-end').value;
      if (staffId && startTime && endTime) {
        assignments.push({ staff_id: staffId, shift_date: date, start_time: startTime, end_time: endTime });
      }
    });
  });

  for (const a of assignments) {
    const res = await fetch(`${API_BASE}/schedules/`, {
      method: 'POST',
      headers: apiHeaders(),
      body: JSON.stringify({ ...a, schedule_status_code: 'confirmed' }),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || '保存に失敗しました');
    }
  }
  return assignments.length;
}

// ── イベントバインド ──────────────────────────────

function bindEvents() {
  document.getElementById('manager-logout-btn').addEventListener('click', () => {
    sessionStorage.removeItem('manager_token');
    location.href = 'staff-login.html?mode=manager';
  });

  document.getElementById('save-bh-btn').addEventListener('click', async () => {
    try {
      await saveBusinessHours();
      renderBhTable();
      showPageToast('✓ 設定を保存しました');
    } catch (e) {
      showPageToast(e.message, true);
    }
  });

  document.getElementById('go-step2-btn').addEventListener('click', async () => {
    const monthVal = document.getElementById('month-picker').value;
    if (!monthVal) { showPageToast('月を選択してください', true); return; }
    state.month = monthVal;
    const btn = document.getElementById('go-step2-btn');
    btn.disabled = true;
    btn.textContent = '祝日を取得中…';
    try {
      await fetchHolidays(state.month);
      await loadCalendarFromApi();
      buildCalendarDays();
      const [year, month] = state.month.split('-').map(Number);
      document.getElementById('step2-subtitle').textContent =
        `${year}年${month}月 — 各日を確認し、必要に応じて変更してください。`;
      renderStep2Calendar();
      goStep(2);
    } catch (e) {
      showPageToast(e.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = '次へ：営業日を設定';
    }
  });

  document.getElementById('back-step1-btn').addEventListener('click', () => goStep(1));
  document.getElementById('go-step3-btn').addEventListener('click', () => { renderStep3Summary(); goStep(3); });
  document.getElementById('back-step2-btn').addEventListener('click', () => goStep(2));

  document.getElementById('confirm-btn').addEventListener('click', async () => {
    hideAlert('confirm-alert');
    const btn = document.getElementById('confirm-btn');
    btn.disabled = true;
    btn.textContent = '保存中…';
    try {
      const res = await fetch(`${API_BASE}/business-calendar/save/`, {
        method: 'POST',
        headers: apiHeaders(),
        body: JSON.stringify({ days: state.calendarDays, confirmed: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '保存に失敗しました');
      setAlert('confirm-alert', `✓ ${state.month} の営業カレンダーを確定しました（${data.saved}日）`, false);
      btn.textContent = '確定済み';
      document.getElementById('go-step4-btn').hidden = false;
    } catch (e) {
      setAlert('confirm-alert', e.message, true);
      btn.disabled = false;
      btn.textContent = 'この内容で確定する';
    }
  });

  document.getElementById('go-step4-btn').addEventListener('click', async () => {
    const btn = document.getElementById('go-step4-btn');
    btn.disabled = true;
    btn.textContent = '読み込み中…';
    try {
      await loadStaffAndWorkingHours();
      const [year, month] = state.month.split('-').map(Number);
      document.getElementById('step4-subtitle').textContent =
        `${year}年${month}月 — 各営業日にスタッフを割り当ててください。`;
      renderStep4();
      goStep(4);
    } catch (e) {
      showPageToast(e.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = '次へ：シフトを割り当て';
    }
  });

  document.getElementById('back-step3-btn').addEventListener('click', () => {
    collectStep4State();
    goStep(3);
  });

  document.getElementById('skip-step4-btn').addEventListener('click', () => {
    showPageToast('✓ カレンダーを確定しました');
  });

  document.getElementById('save-shifts-btn').addEventListener('click', async () => {
    hideAlert('step4-alert');
    const btn = document.getElementById('save-shifts-btn');
    btn.disabled = true;
    btn.textContent = '保存中…';
    try {
      const count = await saveShiftAssignments();
      if (count === 0) {
        setAlert('step4-alert', 'スタッフが選択されているシフトがありません', true);
        btn.disabled = false;
        btn.textContent = '保存して完了';
        return;
      }
      setAlert('step4-alert', `✓ ${count}件のシフトを保存しました`, false);
      btn.textContent = '保存済み';
      showPageToast(`✓ ${count}件のシフトを保存しました`);
      setTimeout(() => {
        btn.disabled = false;
        btn.textContent = '保存して完了';
      }, 2000);
    } catch (e) {
      setAlert('step4-alert', e.message, true);
      btn.disabled = false;
      btn.textContent = '保存して完了';
    }
  });
}

// ── 初期化 ──────────────────────────────────────

async function validateManager() {
  const token = sessionStorage.getItem('manager_token');
  if (!token) { location.replace('staff-login.html?mode=manager'); return false; }
  try {
    const res = await fetch(`${API_BASE}/me/`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    if (!res.ok) throw new Error();
    document.getElementById('manager-name-badge').textContent =
      `${data.store_id || ''} / ${data.user_id || data.login_id || ''}`;
    return true;
  } catch {
    sessionStorage.removeItem('manager_token');
    location.replace('staff-login.html?mode=manager');
    return false;
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!(await validateManager())) return;
  bindEvents();
  document.getElementById('month-picker').value = todayMonth();
  try { await loadBusinessHours(); } catch { state.businessHours = []; }
  renderBhTable();
});
