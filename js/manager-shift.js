'use strict';

const API_BASE = 'http://localhost:8000/api';

const state = {
  view: 'day',
  selectedDate: new Date(),
  currentMonth: new Date(),
  dashboard: { staffs: [], requests: [], schedules: [] },
  selectedRequestId: null,
};

const STAFF_COLORS = ['#c4a882', '#6b9e6b', '#7b8fc4', '#c86a7a', '#a68cc9'];

function toLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateString(dateString) {
  return new Date(`${dateString}T00:00:00`);
}

function timeToMinutes(timeString) {
  const [hour, minute] = timeString.split(':').map(Number);
  return hour * 60 + minute;
}

function minutesToTop(minutes) {
  return minutes / 60 * 56;
}

function formatJapaneseDate(date) {
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function getWeekStart(date) {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

function groupByDate(items, key) {
  return items.reduce((acc, item) => {
    const dateKey = item[key];
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(item);
    return acc;
  }, {});
}

function getSelectedStaffOptions() {
  const select = document.getElementById('schedule-staff');
  select.innerHTML = '';
  state.dashboard.staffs.forEach((staff, index) => {
    const option = document.createElement('option');
    option.value = staff.staff_id;
    option.textContent = staff.name;
    option.dataset.color = STAFF_COLORS[index % STAFF_COLORS.length];
    select.appendChild(option);
  });
}

function apiHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${sessionStorage.getItem('manager_token') || ''}`,
  };
}

async function validateManager() {
  const token = sessionStorage.getItem('manager_token');
  if (!token) {
    location.replace('staff-login.html?mode=manager');
    return false;
  }

  try {
    const res = await fetch(`${API_BASE}/managers/me/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'auth failed');
    document.getElementById('manager-name-badge').textContent = `${data.store_id || ''} / ${data.user_id || data.login_id || ''}`;
    sessionStorage.setItem('manager_name', data.display_name || '');
    sessionStorage.setItem('manager_store_id', data.store_id || '');
    sessionStorage.setItem('manager_user_id', data.user_id || data.login_id || '');
    return true;
  } catch {
    sessionStorage.removeItem('manager_token');
    sessionStorage.removeItem('manager_name');
    sessionStorage.removeItem('manager_store_id');
    sessionStorage.removeItem('manager_user_id');
    location.replace('staff-login.html?mode=manager');
    return false;
  }
}

async function loadDashboard() {
  const month = `${state.currentMonth.getFullYear()}-${String(state.currentMonth.getMonth() + 1).padStart(2, '0')}`;
  const res = await fetch(`${API_BASE}/managers/dashboard/?month=${month}`, {
    headers: { Authorization: `Bearer ${sessionStorage.getItem('manager_token') || ''}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'dashboard load failed');

  state.dashboard = data;
  state.currentMonth = new Date(`${data.month}-01T00:00:00`);
  if (!document.getElementById('schedule-staff').options.length) {
    getSelectedStaffOptions();
  }
  renderAll();
}

function renderAll() {
  document.getElementById('request-month-picker').value = `${state.currentMonth.getFullYear()}-${String(state.currentMonth.getMonth() + 1).padStart(2, '0')}`;
  renderRequestList();
  renderShiftView();
}

function renderRequestList() {
  const list = document.getElementById('request-list');
  const count = document.getElementById('request-count');
  const grouped = groupByDate(state.dashboard.requests, 'requested_date');
  const dates = Object.keys(grouped).sort();
  count.textContent = `${state.dashboard.requests.length}件`;
  list.innerHTML = '';

  if (!dates.length) {
    list.innerHTML = '<p class="empty-state">申請シフトがありません</p>';
    return;
  }

  dates.forEach(dateKey => {
    const group = document.createElement('div');
    group.className = 'request-group';
    group.innerHTML = `<div class="request-date-head"><strong>${dateKey}</strong><span class="manager-pill">${grouped[dateKey].length}件</span></div>`;

    grouped[dateKey].forEach(req => {
      const schedule = state.dashboard.schedules.find(s => s.staff_id === req.staff_id && s.shift_date === req.requested_date);
      const card = document.createElement('div');
      card.className = `request-card${state.selectedRequestId === req.request_id ? ' active' : ''}`;
      card.innerHTML = `
        <div class="request-card__head">
          <div>
            <div class="request-name">${req.staff_name}</div>
            <div class="request-meta">${req.start_time} 〜 ${req.end_time} / ${req.request_status_label}</div>
          </div>
          <span class="shift-badge ${schedule ? 'shift-badge--open' : 'shift-badge--off'}">${schedule ? '確定済み' : '未確定'}</span>
        </div>
        <div class="request-note">${req.note || '申請メモなし'}</div>
      `;
      card.addEventListener('click', () => selectRequest(req));
      group.appendChild(card);
    });

    list.appendChild(group);
  });
}

function selectRequest(request) {
  state.selectedRequestId = request.request_id;
  state.selectedDate = parseDateString(request.requested_date);
  state.currentMonth = new Date(state.selectedDate.getFullYear(), state.selectedDate.getMonth(), 1);
  state.view = 'day';
  fillScheduleForm({
    request_id: request.request_id,
    staff_id: request.staff_id,
    shift_date: request.requested_date,
    start_time: request.start_time,
    end_time: request.end_time,
    break_start_time: '',
    break_end_time: '',
    schedule_status_code: 'confirmed',
    note: request.note,
  });
  renderAll();
}

function fillScheduleForm(data) {
  document.getElementById('schedule-request-id').value = data.request_id || '';
  document.getElementById('schedule-staff').value = String(data.staff_id || '');
  document.getElementById('schedule-date').value = data.shift_date || toLocalDateString(new Date());
  document.getElementById('schedule-start').value = data.start_time || '09:00';
  document.getElementById('schedule-end').value = data.end_time || '18:00';
  document.getElementById('schedule-break-start').value = data.break_start_time || '';
  document.getElementById('schedule-break-end').value = data.break_end_time || '';
  document.getElementById('schedule-status').value = data.schedule_status_code || 'confirmed';
  document.getElementById('schedule-note').value = data.note || '';
  document.getElementById('schedule-form-hint').textContent = data.request_id ? '申請から自動入力済みです。必要に応じて編集できます' : '新規入力モードです';
}

function findSchedule(staffId, dateString) {
  return state.dashboard.schedules.find(schedule => String(schedule.staff_id) === String(staffId) && schedule.shift_date === dateString);
}

function renderShiftView() {
  document.querySelectorAll('.shift-view-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === state.view);
  });
  document.querySelectorAll('.shift-view').forEach(view => view.classList.remove('active'));
  document.getElementById(`shift-view-${state.view}`).classList.add('active');

  if (state.view === 'day') renderDayView();
  if (state.view === 'week') renderWeekView();
  if (state.view === 'month') renderMonthView();
  renderDateLabel();
}

function renderDateLabel() {
  const label = document.getElementById('shift-date-label');
  if (state.view === 'day') {
    label.textContent = `${state.selectedDate.getFullYear()}年${state.selectedDate.getMonth() + 1}月${state.selectedDate.getDate()}日`;
  } else if (state.view === 'week') {
    const start = getWeekStart(state.selectedDate);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    label.textContent = `${start.getMonth() + 1}/${start.getDate()} 〜 ${end.getMonth() + 1}/${end.getDate()}`;
  } else {
    label.textContent = `${state.currentMonth.getFullYear()}年${state.currentMonth.getMonth() + 1}月`;
  }
}

function renderDayView() {
  const targetDate = toLocalDateString(state.selectedDate);
  const wrap = document.getElementById('tt-wrap');
  const dayStaffs = state.dashboard.staffs.map((staff, index) => ({ ...staff, color: STAFF_COLORS[index % STAFF_COLORS.length] }));

  let html = '<div class="tt-outer"><div class="tt-grid">';
  html += '<div class="tt-corner"></div>';
  html += '<div class="tt-header-row">';
  dayStaffs.forEach(staff => {
    html += `<div class="tt-col-header"><span class="tt-name-dot" style="background:${staff.color}"></span>${staff.name}</div>`;
  });
  html += '</div>';
  html += '<div class="tt-time-axis">';
  for (let hour = 0; hour < 24; hour += 1) {
    html += `<div class="tt-hour-slot"><span class="tt-hour-label">${String(hour).padStart(2, '0')}:00</span></div>`;
  }
  html += '</div>';
  html += '<div class="tt-cols-area">';

  dayStaffs.forEach((staff, index) => {
    const schedule = findSchedule(staff.staff_id, targetDate);
    html += '<div class="tt-col">';
    for (let hour = 0; hour < 24; hour += 1) {
      html += `<div class="tt-hour-line" style="top:${hour * 56}px"></div>`;
      html += `<div class="tt-half-line" style="top:${hour * 56 + 28}px"></div>`;
    }
    if (schedule) {
      const top = minutesToTop(timeToMinutes(schedule.start_time));
      const height = minutesToTop(timeToMinutes(schedule.end_time) - timeToMinutes(schedule.start_time));
      html += `<div class="tt-block" style="top:${top}px;height:${height}px;background:${staff.color}18;border-left-color:${staff.color}">
        <span class="tt-block-time" style="color:${staff.color}">${schedule.start_time}–${schedule.end_time}</span>
        <span class="tt-block-type">${schedule.schedule_status_label}</span>
      </div>`;
    } else {
      html += '<div class="tt-off-bg"><span>休日 / 未設定</span></div>';
    }
    html += '</div>';
  });

  html += '</div></div></div>';
  wrap.innerHTML = html;
}

function renderWeekView() {
  const thead = document.getElementById('shift-week-thead');
  const tbody = document.getElementById('shift-week-tbody');
  const start = getWeekStart(state.selectedDate);
  const dates = Array.from({ length: 7 }, (_, index) => {
    const d = new Date(start);
    d.setDate(d.getDate() + index);
    return d;
  });
  const dayNames = ['日', '月', '火', '水', '木', '金', '土'];
  const today = toLocalDateString(new Date());

  thead.innerHTML = `<tr><th style="min-width:120px">社員</th>${dates.map(date => {
    const ds = toLocalDateString(date);
    const cls = ds === today ? 'today-col' : '';
    return `<th class="${cls}">${date.getMonth() + 1}/${date.getDate()}<br><small>（${dayNames[date.getDay()]}）</small></th>`;
  }).join('')}</tr>`;

  tbody.innerHTML = state.dashboard.staffs.map((staff, index) => {
    const color = STAFF_COLORS[index % STAFF_COLORS.length];
    return `<tr>
      <td class="staff-name"><span class="tt-name-dot" style="background:${color}"></span>${staff.name}</td>
      ${dates.map(date => {
        const ds = toLocalDateString(date);
        const schedule = findSchedule(staff.staff_id, ds);
        if (!schedule) return '<td><span class="shift-badge shift-badge--off">休日</span></td>';
        return `<td><span class="shift-time-range" style="color:${color}">${schedule.start_time}–${schedule.end_time}</span><span class="shift-badge ${schedule.schedule_status_code === 'draft' ? 'shift-badge--off' : 'shift-badge--open'}">${schedule.schedule_status_label}</span></td>`;
      }).join('')}
    </tr>`;
  }).join('');
}

function renderMonthView() {
  const wrap = document.getElementById('shift-month-wrap');
  const year = state.currentMonth.getFullYear();
  const month = state.currentMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const lastDate = new Date(year, month + 1, 0).getDate();
  const prevLast = new Date(year, month, 0).getDate();
  const totalCells = Math.ceil((firstDay + lastDate) / 7) * 7;
  const dayNames = ['日', '月', '火', '水', '木', '金', '土'];
  const today = toLocalDateString(new Date());

  let html = '<div class="shift-month-cal">';
  dayNames.forEach((dayName, index) => {
    html += `<div class="shift-month-dayname ${index === 0 ? 'sun' : index === 6 ? 'sat' : ''}">${dayName}</div>`;
  });

  for (let cellIndex = 0; cellIndex < totalCells; cellIndex += 1) {
    let date;
    let otherMonth = false;
    if (cellIndex < firstDay) {
      date = new Date(year, month - 1, prevLast - firstDay + cellIndex + 1);
      otherMonth = true;
    } else if (cellIndex >= firstDay + lastDate) {
      date = new Date(year, month + 1, cellIndex - firstDay - lastDate + 1);
      otherMonth = true;
    } else {
      date = new Date(year, month, cellIndex - firstDay + 1);
    }

    const ds = toLocalDateString(date);
    const cls = ['shift-month-cell'];
    if (otherMonth) cls.push('other-month');
    if (ds === today) cls.push('today');
    if (date.getDay() === 0) cls.push('sun');
    if (date.getDay() === 6) cls.push('sat');

    html += `<div class="${cls.join(' ')}">`;
    html += `<div class="shift-month-date">${date.getDate()}</div>`;
    html += '<div class="shift-month-dots">';
    state.dashboard.staffs.forEach((staff, index) => {
      const color = STAFF_COLORS[index % STAFF_COLORS.length];
      const schedule = findSchedule(staff.staff_id, ds);
      if (schedule) {
        html += `<span class="shift-month-dot" style="background:${color}" title="${staff.name}：${schedule.start_time}–${schedule.end_time}"></span>`;
      } else {
        html += `<span class="shift-month-dot shift-month-dot--off" title="${staff.name}：休日"></span>`;
      }
    });
    html += '</div></div>';
  }

  html += '</div>';
  wrap.innerHTML = html;
}

function bindEvents() {
  document.querySelectorAll('.shift-view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      renderShiftView();
    });
  });

  document.getElementById('shift-prev').addEventListener('click', () => {
    if (state.view === 'day') state.selectedDate.setDate(state.selectedDate.getDate() - 1);
    if (state.view === 'week') state.selectedDate.setDate(state.selectedDate.getDate() - 7);
    if (state.view === 'month') state.currentMonth.setMonth(state.currentMonth.getMonth() - 1);
    syncMonthAndLoad();
  });

  document.getElementById('shift-next').addEventListener('click', () => {
    if (state.view === 'day') state.selectedDate.setDate(state.selectedDate.getDate() + 1);
    if (state.view === 'week') state.selectedDate.setDate(state.selectedDate.getDate() + 7);
    if (state.view === 'month') state.currentMonth.setMonth(state.currentMonth.getMonth() + 1);
    syncMonthAndLoad();
  });

  document.getElementById('shift-today-btn').addEventListener('click', () => {
    state.selectedDate = new Date();
    state.currentMonth = new Date(state.selectedDate.getFullYear(), state.selectedDate.getMonth(), 1);
    syncMonthAndLoad();
  });

  document.getElementById('request-month-picker').addEventListener('change', (e) => {
    const value = e.target.value;
    if (!value) return;
    state.currentMonth = new Date(`${value}-01T00:00:00`);
    state.selectedDate = new Date(state.currentMonth);
    syncMonthAndLoad();
  });

  document.getElementById('schedule-clear-btn').addEventListener('click', () => {
    state.selectedRequestId = null;
    fillScheduleForm({
      request_id: '',
      staff_id: state.dashboard.staffs[0]?.staff_id || '',
      shift_date: toLocalDateString(new Date()),
      start_time: '09:00',
      end_time: '18:00',
      break_start_time: '',
      break_end_time: '',
      schedule_status_code: 'confirmed',
      note: '',
    });
    renderRequestList();
  });

  document.getElementById('schedule-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('schedule-alert');
    const payload = {
      request_id: document.getElementById('schedule-request-id').value || null,
      staff_id: document.getElementById('schedule-staff').value,
      shift_date: document.getElementById('schedule-date').value,
      start_time: document.getElementById('schedule-start').value,
      end_time: document.getElementById('schedule-end').value,
      break_start_time: document.getElementById('schedule-break-start').value,
      break_end_time: document.getElementById('schedule-break-end').value,
      schedule_status_code: document.getElementById('schedule-status').value,
      note: document.getElementById('schedule-note').value,
    };

    try {
      const res = await fetch(`${API_BASE}/managers/schedules/`, {
        method: 'POST',
        headers: apiHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '保存に失敗しました');

      alertEl.textContent = '✓ シフトを保存しました。確定後も編集できます。';
      alertEl.className = 'form-alert is-success';
      alertEl.hidden = false;
      state.currentMonth = new Date(`${data.schedule.shift_date.slice(0, 7)}-01T00:00:00`);
      state.selectedDate = parseDateString(data.schedule.shift_date);
      state.selectedRequestId = data.schedule.requested_id || null;
      await loadDashboard();
      setTimeout(() => { alertEl.hidden = true; }, 2500);
    } catch (error) {
      alertEl.textContent = error.message;
      alertEl.className = 'form-alert is-error';
      alertEl.hidden = false;
    }
  });

  document.getElementById('manager-logout-btn').addEventListener('click', () => {
    sessionStorage.removeItem('manager_token');
    sessionStorage.removeItem('manager_name');
    sessionStorage.removeItem('manager_store_id');
    sessionStorage.removeItem('manager_user_id');
    location.href = 'staff-login.html?mode=manager';
  });
}

function syncMonthAndLoad() {
  state.currentMonth = new Date(state.selectedDate.getFullYear(), state.selectedDate.getMonth(), 1);
  loadDashboard().catch(error => {
    const alertEl = document.getElementById('schedule-alert');
    alertEl.textContent = error.message;
    alertEl.className = 'form-alert is-error';
    alertEl.hidden = false;
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!(await validateManager())) return;
  bindEvents();
  fillScheduleForm({
    request_id: '',
    staff_id: '',
    shift_date: toLocalDateString(new Date()),
    start_time: '09:00',
    end_time: '18:00',
    break_start_time: '',
    break_end_time: '',
    schedule_status_code: 'confirmed',
    note: '',
  });
  await loadDashboard();
});
