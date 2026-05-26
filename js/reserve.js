"use strict";

const API_BASE = "http://localhost:8000/api";
const COMPLETE_STORAGE_KEY = "reservation_complete_payload";

const availabilityCalendar = document.getElementById("availability-calendar");
const calendarMonthLabel = document.getElementById("calendar-month-label");
const calendarPrevMonthBtn = document.getElementById("calendar-prev-month");
const calendarNextMonthBtn = document.getElementById("calendar-next-month");
const selectedDateLabel = document.getElementById("selected-date-label");
const selectedDateMeta = document.getElementById("selected-date-meta");
const slotsWrap = document.getElementById("slots-wrap");
const menuOptions = document.getElementById("menu-options");
const menuNote = document.getElementById("menu-note");
const staffNote = document.getElementById("staff-note");
const nominationOptions = document.getElementById("nomination-options");
const form = document.getElementById("reserve-form");
const successModal = document.getElementById("success-modal");
const closeSuccess = document.getElementById("close-success");
const successText = document.getElementById("success-text");
const googleCalendarLink = document.getElementById("google-calendar-link");
const icsDownloadLink = document.getElementById("ics-download-link");

const summaryMenu = document.getElementById("summary-menu");
const summaryNomination = document.getElementById("summary-nomination");
const summarySlot = document.getElementById("summary-slot");
const bonusNote = document.getElementById("bonus-note");
let icsBlobUrl = "";
let activeStaffs = [];
let availabilityDays = [];
let selectedAvailabilityDateKey = "";
let visibleAvailabilityMonthKeys = [];
let currentCalendarMonthKey = "";

function goToCompletePage(payload) {
  sessionStorage.setItem(COMPLETE_STORAGE_KEY, JSON.stringify(payload));
  location.href = "reserve-complete.html";
}

const SLOT_TEMPLATES = {
  none: ["11:00", "13:00", "15:30", "18:00"],
  staffA: ["13:30", "15:30", "17:00", "19:00"],
  staffB: ["12:30", "14:30", "16:30", "19:00"],
  defaultStaff: ["12:00", "14:00", "16:00", "18:30"],
};

function getSelectedNominationInput() {
  return document.querySelector('input[name="nomination"]:checked');
}

function getSelectedValue(name) {
  const checked = document.querySelector(`input[name="${name}"]:checked`);
  return checked ? checked.value : "";
}

function getSelectedNominatedStaffId() {
  const checked = getSelectedNominationInput();
  if (!checked) return "";
  return checked.dataset.staffId || "";
}

function getSelectedSlotValue() {
  const checked = document.querySelector('input[name="slotTime"]:checked');
  return checked ? checked.value : "";
}

function getSelectedSlotLabel() {
  const checked = document.querySelector('input[name="slotTime"]:checked');
  if (!checked) return "";
  return checked.dataset.label || checked.value;
}

function getSelectedAvailabilityDay() {
  return availabilityDays.find((day) => day.key === selectedAvailabilityDateKey) || null;
}

function addDays(baseDate, offset) {
  const next = new Date(baseDate);
  next.setDate(baseDate.getDate() + offset);
  return next;
}

function getWeekdayJa(date) {
  return ["日", "月", "火", "水", "木", "金", "土"][date.getDay()];
}

function getWeekdayJaMondayStart(index) {
  return ["月", "火", "水", "木", "金", "土", "日"][index];
}

function formatCalendarKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatMonthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function parseMonthKey(monthKey) {
  const [year, month] = String(monthKey).split("-").map(Number);
  return { year, month };
}

function formatMonthLabel(monthKey) {
  const { year, month } = parseMonthKey(monthKey);
  return `${year}年${month}月`;
}

function formatReservationDate(date) {
  return `${date.getMonth() + 1}/${date.getDate()}（${getWeekdayJa(date)}）`;
}

function getAvailabilityConfig() {
  const selectedStaffId = getSelectedNominatedStaffId();
  if (!selectedStaffId || !activeStaffs.length) {
    return { key: "none", staffIndex: -1 };
  }

  const staffIndex = activeStaffs.findIndex((staff) => String(staff.staff_id) === String(selectedStaffId));
  if (staffIndex === 0) return { key: "staffA", staffIndex };
  if (staffIndex === 1) return { key: "staffB", staffIndex };
  return { key: "defaultStaff", staffIndex };
}

function getAvailabilityStatus(availableCount) {
  if (availableCount <= 0) return "closed";
  if (availableCount <= 2) return "few";
  return "open";
}

function getAvailabilityMeta(status, availableCount) {
  if (status === "closed") return "この日は空きがありません";
  if (status === "few") return `残り ${availableCount} 枠`;
  return `${availableCount} 枠から選べます`;
}

function buildAvailabilityDays() {
  const baseDate = new Date();
  baseDate.setHours(0, 0, 0, 0);

  const { key, staffIndex } = getAvailabilityConfig();
  const template = SLOT_TEMPLATES[key] || SLOT_TEMPLATES.defaultStaff;
  const offsetSeed = staffIndex >= 0 ? staffIndex + 1 : 0;

  return Array.from({ length: 30 }, (_, offset) => {
    const date = addDays(baseDate, offset);
    const weekday = date.getDay();
    const closedBase = key === "none"
      ? ((offset + 2) % 6 === 0)
      : ((offset + offsetSeed) % 5 === 2 || (weekday === 1 && (offset + offsetSeed) % 2 === 0));

    const slots = template.map((time, index) => {
      const isAvailable = !closedBase && ((offset + index + offsetSeed + weekday) % 4 !== 1);
      return { time, available: isAvailable };
    });

    const availableCount = slots.filter((slot) => slot.available).length;
    const status = getAvailabilityStatus(availableCount);

    return {
      key: formatCalendarKey(date),
      monthKey: formatMonthKey(date),
      date,
      label: formatReservationDate(date),
      slots,
      availableCount,
      status,
      meta: getAvailabilityMeta(status, availableCount),
    };
  });
}

function getStatusMark(status) {
  if (status === "open") return "○";
  if (status === "few") return "△";
  return "×";
}

function getOpenSelectableDay(monthKey = currentCalendarMonthKey) {
  return availabilityDays.find((day) => day.monthKey === monthKey && day.status !== "closed")
    || availabilityDays.find((day) => day.status !== "closed")
    || null;
}

function renderAvailabilityCalendarMonth() {
  if (!availabilityCalendar) return;
  if (!visibleAvailabilityMonthKeys.length) {
    availabilityCalendar.innerHTML = "";
    return;
  }

  if (!currentCalendarMonthKey || !visibleAvailabilityMonthKeys.includes(currentCalendarMonthKey)) {
    currentCalendarMonthKey = visibleAvailabilityMonthKeys[0];
  }

  const { year, month } = parseMonthKey(currentCalendarMonthKey);
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const mondayOffset = (firstDay.getDay() + 6) % 7;

  if (calendarMonthLabel) {
    calendarMonthLabel.textContent = formatMonthLabel(currentCalendarMonthKey);
  }

  if (calendarPrevMonthBtn) {
    calendarPrevMonthBtn.disabled = visibleAvailabilityMonthKeys.indexOf(currentCalendarMonthKey) <= 0;
  }
  if (calendarNextMonthBtn) {
    calendarNextMonthBtn.disabled = visibleAvailabilityMonthKeys.indexOf(currentCalendarMonthKey) >= visibleAvailabilityMonthKeys.length - 1;
  }

  const cells = [];
  for (let i = 0; i < mondayOffset; i += 1) {
    cells.push('<div class="calendar-day-cell is-empty" aria-hidden="true"></div>');
  }

  for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
    const date = new Date(year, month - 1, dayNum);
    const dateKey = formatCalendarKey(date);
    const dayData = availabilityDays.find((day) => day.key === dateKey);
    const isToday = formatCalendarKey(new Date()) === dateKey;
    const weekday = date.getDay();
    const weekdayClass = weekday === 0 ? "is-sun" : weekday === 6 ? "is-sat" : "";

    if (!dayData) {
      cells.push(`
        <div class="calendar-day-cell">
          <div class="calendar-day-card is-out-of-range ${weekdayClass} ${isToday ? "is-today" : ""}" aria-disabled="true">
            <div class="calendar-day-card__top">
              <div class="calendar-day-card__date">
                <span class="calendar-day-card__month">${month}月</span>
                <span class="calendar-day-card__num">${dayNum}</span>
                <span class="calendar-day-card__weekday">${getWeekdayJa(date)}</span>
              </div>
            </div>
            <div class="calendar-day-card__meta">対象外</div>
          </div>
        </div>
      `);
      continue;
    }

    const mark = getStatusMark(dayData.status);
    const isDisabled = dayData.status === "closed";
    const selectedClass = dayData.key === selectedAvailabilityDateKey ? "is-selected" : "";

    cells.push(`
      <div class="calendar-day-cell">
        <button
          type="button"
          class="calendar-day-card ${selectedClass} ${isDisabled ? "is-closed" : ""} ${weekdayClass} ${isToday ? "is-today" : ""}"
          data-date-key="${dayData.key}"
          ${isDisabled ? "disabled" : ""}
        >
          <div class="calendar-day-card__top">
            <div class="calendar-day-card__date">
              <span class="calendar-day-card__month">${month}月</span>
              <span class="calendar-day-card__num">${dayNum}</span>
              <span class="calendar-day-card__weekday">${getWeekdayJa(date)}</span>
            </div>
            <span class="calendar-day-card__mark is-${dayData.status}">${mark}</span>
          </div>
          <div class="calendar-day-card__meta">${dayData.meta}</div>
        </button>
      </div>
    `);
  }

  availabilityCalendar.innerHTML = cells.join("");

  availabilityCalendar.querySelectorAll(".calendar-day-card[data-date-key]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedAvailabilityDateKey = button.dataset.dateKey || "";
      renderAvailabilityCalendarMonth();
      renderSlotsForSelectedDay();
      updateSummary();
    });
  });
}

function renderSlotsForSelectedDay() {
  if (!slotsWrap) return;

  const selectedDay = getSelectedAvailabilityDay();
  if (!selectedDay) {
    slotsWrap.innerHTML = '<div class="slots-empty">日付を選ぶと、その日の予約可能時間がここに表示されます。</div>';
    if (selectedDateLabel) selectedDateLabel.textContent = "日付を選択してください";
    if (selectedDateMeta) selectedDateMeta.textContent = "直近30日間の空き状況を表示しています";
    return;
  }

  if (selectedDateLabel) selectedDateLabel.textContent = `${selectedDay.label}`;
  if (selectedDateMeta) {
    selectedDateMeta.textContent = selectedDay.status === "closed"
      ? "この日は予約可能な枠がありません"
      : "希望の時間帯を選択してください";
  }

  const slotsHtml = selectedDay.slots.map((slot, slotIndex) => {
    const id = `slot-${selectedDay.key}-${slotIndex}`;
    const value = `${selectedDay.key} ${slot.time}`;
    const label = `${selectedDay.label} ${slot.time}`;

    if (!slot.available) {
      return `
        <div class="slot-card is-disabled">
          <input type="radio" name="slotTime" id="${id}" disabled />
          <label for="${id}">
            <span class="slot-time">${slot.time}</span>
            <span class="slot-state">受付終了</span>
          </label>
        </div>
      `;
    }

    return `
      <div class="slot-card">
        <input type="radio" name="slotTime" id="${id}" value="${value}" data-label="${label}" />
        <label for="${id}">
          <span class="slot-time">${slot.time}</span>
          <span class="slot-state">予約可能</span>
        </label>
      </div>
    `;
  }).join("");

  slotsWrap.innerHTML = `
    <div class="slots-day">
      <div class="slots-day__head">
        <div class="slots-day__date">${selectedDay.label}</div>
        <div class="slots-day__meta">${selectedDay.meta}</div>
      </div>
      <div class="slots-grid">${slotsHtml}</div>
    </div>
  `;

  document.querySelectorAll('input[name="slotTime"]').forEach((input) => {
    input.addEventListener("change", updateSummary);
  });
}

function renderNominationOptions(staffs) {
  if (!nominationOptions) return;

  const cards = [
    `
      <div class="choice-card">
        <input type="radio" name="nomination" id="nomi-none" value="指名なし" data-staff-id="" checked />
        <label for="nomi-none">
          <span class="choice-title">指名なし</span>
          <span class="choice-desc">担当を広く選べるため、予約枠を見つけやすいです</span>
        </label>
      </div>
    `
  ];

  staffs.forEach((staff) => {
    const id = `nomi-staff-${staff.staff_id}`;
    const fee = Number(staff.nomination_fee || 0);
    const feeLabel = fee > 0 ? `指名料 ¥${fee.toLocaleString()}` : "指名料なし";
    const desc = [feeLabel, staff.employment_type_label].filter(Boolean).join(" / ");
    cards.push(`
      <div class="choice-card">
        <input
          type="radio"
          name="nomination"
          id="${id}"
          value="${staff.name}（指名）"
          data-staff-id="${staff.staff_id}"
        />
        <label for="${id}">
          <span class="choice-title">${staff.name}</span>
          <span class="choice-desc">${desc}</span>
        </label>
      </div>
    `);
  });

  nominationOptions.innerHTML = cards.join("");
}

function renderMenuOptions(groups) {
  if (!menuOptions) return;

  let cardIndex = 0;
  const sections = [];

  groups.forEach((group, groupIndex) => {
    const typeLabel = group.treatment_type_label || group.treatment_type_code || "プラン";
    const isOpen = groupIndex === 0;
    const cards = (group.plans || []).map((plan) => {
      const id = `menu-plan-${plan.plan_id}`;
      const value = `${plan.plan_name} ${plan.duration_minute}分 / ¥${Number(plan.normal_price || 0).toLocaleString()}`;
      const isFirst = cardIndex === 0;
      cardIndex += 1;
      return `
        <div class="choice-card">
          <input type="radio" name="menuCourse" id="${id}" value="${value}" ${isFirst ? "checked" : ""} />
          <label for="${id}">
            <span class="choice-title">${plan.plan_name}</span>
            <span class="choice-desc">${plan.duration_minute}分 / 通常 ¥${Number(plan.normal_price || 0).toLocaleString()}</span>
          </label>
        </div>`;
    }).join("");

    sections.push(`
      <div class="menu-accordion ${isOpen ? "is-open" : ""}">
        <button type="button" class="menu-accordion__head">
          <span class="menu-accordion__label">${typeLabel}</span>
          <span class="menu-accordion__arrow"></span>
        </button>
        <div class="menu-accordion__body">
          <div class="choice-grid choice-grid--2">${cards}</div>
        </div>
      </div>`);
  });

  menuOptions.innerHTML = sections.join("");

  // accordion toggle
  menuOptions.querySelectorAll(".menu-accordion__head").forEach((btn) => {
    btn.addEventListener("click", () => {
      const acc = btn.closest(".menu-accordion");
      const isOpen = acc.classList.toggle("is-open");
      // close siblings
      acc.parentElement.querySelectorAll(".menu-accordion").forEach((sibling) => {
        if (sibling !== acc) sibling.classList.remove("is-open");
      });
    });
  });
}

async function loadMenuOptions() {
  if (!menuOptions) return;

  try {
    const res = await fetch(`${API_BASE}/masters/plans/`);
    if (!res.ok) throw new Error("menu fetch failed");

    const data = await res.json();
    const groups = Array.isArray(data.groups) ? data.groups : [];
    renderMenuOptions(groups);

    if (menuNote) {
      menuNote.textContent = groups.length
        ? "メニューはプランマスタの実データから表示しています。"
        : "現在表示できるメニューがありません。";
    }
  } catch {
    menuOptions.innerHTML = "";
    if (menuNote) {
      menuNote.textContent = "メニュー情報の取得に失敗しました。時間をおいて再度お試しください。";
    }
  }
}

async function loadStaffOptions() {
  if (!nominationOptions) return;

  try {
    const res = await fetch(`${API_BASE}/masters/staffs/`);
    if (!res.ok) throw new Error("staff fetch failed");

    const data = await res.json();
    activeStaffs = Array.isArray(data.staffs) ? data.staffs : [];
    renderNominationOptions(activeStaffs);

    if (staffNote) {
      staffNote.textContent = activeStaffs.length
        ? "ご希望のセラピストを実際の在籍スタッフから選択できます。"
        : "現在選択可能なセラピスト情報がありません。";
    }
  } catch {
    activeStaffs = [];
    renderNominationOptions([]);
    if (staffNote) {
      staffNote.textContent = "セラピスト情報の取得に失敗しました。指名なしでご利用ください。";
    }
  }
}

async function prefillCustomerFromSession() {
  const token = localStorage.getItem("auth_token") || "";
  if (!token) {
    alert("この予約フローはログインが必要です。マイページログイン後にご利用ください。");
    location.href = "login.html";
  }
}

function renderSlots() {
  const nomination = getSelectedValue("nomination");
  availabilityDays = buildAvailabilityDays();
  visibleAvailabilityMonthKeys = [...new Set(availabilityDays.map((day) => day.monthKey))];

  if (!currentCalendarMonthKey || !visibleAvailabilityMonthKeys.includes(currentCalendarMonthKey)) {
    currentCalendarMonthKey = visibleAvailabilityMonthKeys[0] || "";
  }

  const hasSelectedDay = availabilityDays.some((day) => day.key === selectedAvailabilityDateKey);
  if (!hasSelectedDay || !(getSelectedAvailabilityDay() && getSelectedAvailabilityDay().status !== "closed")) {
    const firstOpenDay = getOpenSelectableDay(currentCalendarMonthKey);
    selectedAvailabilityDateKey = firstOpenDay ? firstOpenDay.key : (availabilityDays[0]?.key || "");
  }

  renderAvailabilityCalendarMonth();
  renderSlotsForSelectedDay();

  if (nomination === "指名なし") {
    staffNote.textContent = "指名なしの場合、直近30日で比較的広く空き枠をご案内できます。";
  } else {
    staffNote.textContent = `${nomination}を選択中です。指名枠の空き状況を直近30日で表示しています。`;
  }
}

if (calendarPrevMonthBtn) {
  calendarPrevMonthBtn.addEventListener("click", () => {
    const currentIndex = visibleAvailabilityMonthKeys.indexOf(currentCalendarMonthKey);
    if (currentIndex > 0) {
      currentCalendarMonthKey = visibleAvailabilityMonthKeys[currentIndex - 1];
      const firstOpenDay = getOpenSelectableDay(currentCalendarMonthKey);
      if (firstOpenDay) selectedAvailabilityDateKey = firstOpenDay.key;
      renderAvailabilityCalendarMonth();
      renderSlotsForSelectedDay();
      updateSummary();
    }
  });
}

if (calendarNextMonthBtn) {
  calendarNextMonthBtn.addEventListener("click", () => {
    const currentIndex = visibleAvailabilityMonthKeys.indexOf(currentCalendarMonthKey);
    if (currentIndex >= 0 && currentIndex < visibleAvailabilityMonthKeys.length - 1) {
      currentCalendarMonthKey = visibleAvailabilityMonthKeys[currentIndex + 1];
      const firstOpenDay = getOpenSelectableDay(currentCalendarMonthKey);
      if (firstOpenDay) selectedAvailabilityDateKey = firstOpenDay.key;
      renderAvailabilityCalendarMonth();
      renderSlotsForSelectedDay();
      updateSummary();
    }
  });
}

function updateSummary() {
  const menu = getSelectedValue("menuCourse");
  const nomination = getSelectedValue("nomination");
  const slotLabel = getSelectedSlotLabel();

  summaryMenu.textContent = menu || "未選択";
  summaryNomination.textContent = nomination || "未選択";
  summarySlot.textContent = slotLabel || "未選択";

  const hasInterview =
    document.querySelector('input[name="trouble1"]:checked') ||
    document.querySelector('input[name="trouble2"]:checked') ||
    document.querySelector('input[name="trouble3"]:checked') ||
    document.querySelector('input[name="pressure"]:checked') ||
    document.querySelector('input[name="conversation"]:checked') ||
    document.querySelector('input[name="rush"]:checked') ||
    document.getElementById("occupation").value ||
    document.getElementById("rush-note").value.trim();

  if (hasInterview) {
    bonusNote.textContent = "問診票の事前入力あり。実運用では『施術5分プラス』や『当日案内を短縮』などの特典表示に使えます。";
  } else {
    bonusNote.textContent = "問診票は任意入力です。事前にご記入いただくことで、当日のご案内をよりスムーズに進められる想定です。";
  }
}

function bindSummaryInputs() {
  document.querySelectorAll('input[name="menuCourse"], input[name="nomination"]').forEach((input) => {
    input.addEventListener("change", () => {
      selectedAvailabilityDateKey = "";
      renderSlots();
      updateSummary();
    });
  });

  document.querySelectorAll("input, select, textarea").forEach((el) => {
    el.addEventListener("input", updateSummary);
    el.addEventListener("change", updateSummary);
  });
}

function openSuccessModal(text, options = {}) {
  successText.textContent = text;

  if (googleCalendarLink) {
    if (options.googleCalendarUrl) {
      googleCalendarLink.href = options.googleCalendarUrl;
      googleCalendarLink.hidden = false;
    } else {
      googleCalendarLink.hidden = true;
    }
  }

  if (icsDownloadLink) {
    if (icsBlobUrl) {
      URL.revokeObjectURL(icsBlobUrl);
      icsBlobUrl = "";
    }

    if (options.icsText) {
      const blob = new Blob([options.icsText], { type: "text/calendar;charset=utf-8" });
      icsBlobUrl = URL.createObjectURL(blob);
      icsDownloadLink.href = icsBlobUrl;
      icsDownloadLink.download = "abc-salon-reservation.ics";
      icsDownloadLink.hidden = false;
    } else {
      icsDownloadLink.hidden = true;
    }
  }

  successModal.classList.add("is-open");
  successModal.setAttribute("aria-hidden", "false");
}

function closeSuccessModal() {
  successModal.classList.remove("is-open");
  successModal.setAttribute("aria-hidden", "true");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const menu = getSelectedValue("menuCourse");
  const nomination = getSelectedValue("nomination");
  const slot = getSelectedSlotValue();
  const slotLabel = getSelectedSlotLabel();

  if (!menu) {
    alert("施術メニューを選択してください。");
    return;
  }

  if (!slot) {
    alert("予約する空き枠を選択してください。");
    return;
  }

  const token = localStorage.getItem("auth_token") || "";
  if (!token) {
    alert("予約にはログインが必要です。マイページログイン後に再度お試しください。");
    location.href = "login.html";
    return;
  }

  const hasInterview =
    document.querySelector('input[name="trouble1"]:checked') ||
    document.querySelector('input[name="trouble2"]:checked') ||
    document.querySelector('input[name="trouble3"]:checked') ||
    document.querySelector('input[name="pressure"]:checked') ||
    document.querySelector('input[name="conversation"]:checked') ||
    document.querySelector('input[name="rush"]:checked') ||
    document.getElementById("occupation").value ||
    document.getElementById("rush-note").value.trim();

  const submitButton = document.querySelector(".reserve-submit");
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "送信中...";
  }

  try {
    const res = await fetch(`${API_BASE}/reservations/customer/book/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify({
        menu,
        nomination,
        nominated_staff_id: getSelectedNominatedStaffId(),
        slot,
        interview_filled: !!hasInterview,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "予約の送信に失敗しました。");
      return;
    }

    const message = data.message || "ご予約内容を受け付けました。確認メールを送信しました。";
    goToCompletePage({
      reservationId: data.reservation_id,
      message,
      menu,
      nomination: nomination || "指名なし",
      slot: slotLabel || slot,
      googleCalendarUrl: data.google_calendar_url || "",
      icsText: data.calendar_ics || "",
    });
  } catch {
    alert("サーバーに接続できませんでした。時間をおいて再度お試しください。");
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "この内容で予約する";
    }
  }
});

closeSuccess.addEventListener("click", closeSuccessModal);
successModal.addEventListener("click", (e) => {
  if (e.target === successModal) closeSuccessModal();
});

renderSlots();
Promise.all([loadStaffOptions(), loadMenuOptions()]).finally(() => {
  renderSlots();
  bindSummaryInputs();
  updateSummary();
  prefillCustomerFromSession();
});