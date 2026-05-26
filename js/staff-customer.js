'use strict';

const API_BASE = 'http://localhost:8000/api';
const token = sessionStorage.getItem('staff_token') || '';

const customerListEl = document.getElementById('customer-list');
const customerSummaryEl = document.getElementById('customer-summary');
const reservationListEl = document.getElementById('reservation-list');
const editorWrap = document.getElementById('editor-wrap');
const editorAlert = document.getElementById('editor-alert');

const editReservationId = document.getElementById('edit-reservation-id');
const editStartAt = document.getElementById('edit-start-at');
const editPlan = document.getElementById('edit-plan');
const editAssignedStaff = document.getElementById('edit-assigned-staff');
const editNominatedStaff = document.getElementById('edit-nominated-staff');
const editVisitType = document.getElementById('edit-visit-type');
const editorHome = editorWrap?.parentElement || null;

let selectedCustomerId = null;
let currentOverview = null;
let activeEditButton = null;

function setEditButtonActive(btn, active) {
  if (!btn) return;
  btn.textContent = active ? 'とじる' : 'この予約を編集';
}

function closeInlineEditor() {
  if (!editorWrap) return;
  editorWrap.hidden = true;
  if (activeEditButton) {
    setEditButtonActive(activeEditButton, false);
    activeEditButton = null;
  }
  if (editorHome) {
    editorHome.appendChild(editorWrap);
  }
}

function openInlineEditor(target, cardEl) {
  if (!editorWrap || !cardEl) return;
  cardEl.appendChild(editorWrap);
  editorWrap.hidden = false;

  editReservationId.value = String(target.reservation_id);
  editStartAt.value = toLocalInputValue(target.start_at);
  editPlan.value = String(target.plan_id);
  editAssignedStaff.value = target.assigned_staff_id ? String(target.assigned_staff_id) : '';
  editNominatedStaff.value = target.nominated_staff_id ? String(target.nominated_staff_id) : '';
  editVisitType.value = target.visit_type_code || 'normal';
  showAlert('編集対象を読み込みました。', 'success');
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

function showAlert(message, type = 'success') {
  editorAlert.textContent = message;
  editorAlert.className = `editor-alert ${type}`;
}

function formatDateTime(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}/${m}/${day} ${hh}:${mm}`;
}

function toLocalInputValue(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

function setSelectOptions(selectEl, items, valueKey = 'value', labelKey = 'label', includeEmpty = false) {
  const options = [];
  if (includeEmpty) options.push('<option value="">未設定</option>');
  items.forEach((item) => {
    options.push(`<option value="${item[valueKey]}">${item[labelKey]}</option>`);
  });
  selectEl.innerHTML = options.join('');
}

async function loadCustomers(q = '') {
  const url = new URL(`${API_BASE}/reservations/staff/customers/`);
  if (q) url.searchParams.set('q', q);

  const res = await fetch(url, { headers: authHeaders() });
  const data = await res.json();
  const items = Array.isArray(data.items) ? data.items : [];

  customerListEl.innerHTML = items.map((c) => `
    <button class="customer-item ${selectedCustomerId === c.customer_id ? 'active' : ''}" data-id="${c.customer_id}">
      <strong>${c.name}</strong>
      <small>${c.email || 'メール未登録'}</small>
      <small>来店回数: ${c.visit_count ?? 0}</small>
    </button>
  `).join('');

  customerListEl.querySelectorAll('.customer-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCustomerId = Number(btn.dataset.id);
      loadCustomers(q);
      loadOverview(selectedCustomerId);
    });
  });
}

function renderOverview(data) {
  currentOverview = data;
  closeInlineEditor();
  const c = data.customer;
  customerSummaryEl.textContent = `${c.name} / ${c.email || 'メール未登録'} / ${c.phone_number || '電話未登録'} / 来店回数: ${c.visit_count}`;

  reservationListEl.innerHTML = data.reservations.map((r) => `
    <div class="reservation-item">
      <div class="reservation-item__head">
        <strong>#${r.reservation_id} ${formatDateTime(r.start_at)} - ${r.plan_name}</strong>
        <span class="status-badge">${r.status}</span>
      </div>
      <div>担当: ${r.assigned_staff_name || '未設定'} / 指名: ${r.nominated_staff_name || 'なし'} / 区分: ${r.visit_type_code}</div>
      <div>施術: ${r.treatment.treatment_status_code || '-'} / 支払: ${r.payment.payment_status_code || '-'}</div>
      <div style="margin-top:8px;"><button class="btn btn-outline btn-sm" data-edit-id="${r.reservation_id}">この予約を編集</button></div>
    </div>
  `).join('') || '<p>履歴がありません。</p>';

  setSelectOptions(editPlan, data.masters.plans.map((p) => ({ value: p.plan_id, label: `${p.name} (${p.duration_minute}分)` })));
  setSelectOptions(editAssignedStaff, data.masters.staffs.map((s) => ({ value: s.staff_id, label: s.name })), 'value', 'label', true);
  setSelectOptions(editNominatedStaff, data.masters.staffs.map((s) => ({ value: s.staff_id, label: s.name })), 'value', 'label', true);

  reservationListEl.querySelectorAll('[data-edit-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.editId);
      const target = data.reservations.find((r) => r.reservation_id === id);
      if (!target) return;

      // 同じ予約の編集ボタンを再押下したら閉じる
      if (activeEditButton === btn && !editorWrap.hidden) {
        closeInlineEditor();
        return;
      }

      // ほかの予約を編集する場合は前の状態を解除
      if (activeEditButton && activeEditButton !== btn) {
        setEditButtonActive(activeEditButton, false);
      }

      const cardEl = btn.closest('.reservation-item');
      openInlineEditor(target, cardEl);
      activeEditButton = btn;
      setEditButtonActive(btn, true);
    });
  });
}

async function loadOverview(customerId) {
  const res = await fetch(`${API_BASE}/reservations/staff/customers/${customerId}/overview/`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) {
    customerSummaryEl.textContent = data.error || '取得に失敗しました';
    return;
  }
  renderOverview(data);
}

async function saveReservation() {
  const reservationId = Number(editReservationId.value);
  if (!reservationId) return;

  const body = {
    reservation_datetime_start: new Date(editStartAt.value).toISOString(),
    plan_id: Number(editPlan.value),
    assigned_staff_id: editAssignedStaff.value ? Number(editAssignedStaff.value) : '',
    nominated_staff_id: editNominatedStaff.value ? Number(editNominatedStaff.value) : '',
    visit_type_code: editVisitType.value,
  };

  const res = await fetch(`${API_BASE}/reservations/staff/reservations/${reservationId}/`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    showAlert(data.error || '変更に失敗しました', 'error');
    return;
  }

  showAlert('予約内容を更新しました。', 'success');
  if (selectedCustomerId) loadOverview(selectedCustomerId);
}

async function cancelReservation() {
  const reservationId = Number(editReservationId.value);
  if (!reservationId) return;

  const ok = window.confirm('この予約をキャンセルしますか？');
  if (!ok) return;

  const res = await fetch(`${API_BASE}/reservations/staff/reservations/${reservationId}/cancel/`, {
    method: 'POST',
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) {
    showAlert(data.error || 'キャンセルに失敗しました', 'error');
    return;
  }

  showAlert('予約をキャンセルしました。', 'success');
  if (selectedCustomerId) loadOverview(selectedCustomerId);
}

document.getElementById('customer-search-btn')?.addEventListener('click', () => {
  const q = document.getElementById('customer-search').value.trim();
  loadCustomers(q);
});

document.getElementById('save-reservation-btn')?.addEventListener('click', saveReservation);
document.getElementById('cancel-reservation-btn')?.addEventListener('click', cancelReservation);

// タブが初めてアクティブになったときに顧客一覧を読み込む
let customersLoaded = false;
function initCustomersTab() {
  if (!customersLoaded) {
    customersLoaded = true;
    loadCustomers();
  }
}
window._initCustomersTab = initCustomersTab;
