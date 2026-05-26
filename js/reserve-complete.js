"use strict";

const STORAGE_KEY = "reservation_complete_payload";

const messageEl = document.getElementById("complete-message");
const idEl = document.getElementById("complete-id");
const menuEl = document.getElementById("complete-menu");
const nominationEl = document.getElementById("complete-nomination");
const slotEl = document.getElementById("complete-slot");
const googleLinkEl = document.getElementById("complete-google-link");
const icsLinkEl = document.getElementById("complete-ics-link");
const calendarGuideEl = document.getElementById("calendar-guide");

let icsBlobUrl = "";

function loadPayload() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

function applyPayload(payload) {
  if (!payload) {
    messageEl.textContent = "予約情報が見つかりませんでした。マイページから予約状況をご確認ください。";
    if (calendarGuideEl) calendarGuideEl.hidden = true;
    return;
  }

  messageEl.textContent = payload.message || "確認メールを送信しました。";
  idEl.textContent = payload.reservationId || "-";
  menuEl.textContent = payload.menu || "-";
  nominationEl.textContent = payload.nomination || "指名なし";
  slotEl.textContent = payload.slot || "-";

  let hasCalendarAction = false;

  if (payload.googleCalendarUrl) {
    googleLinkEl.href = payload.googleCalendarUrl;
    googleLinkEl.hidden = false;
    hasCalendarAction = true;
  }

  if (payload.icsText) {
    const blob = new Blob([payload.icsText], { type: "text/calendar;charset=utf-8" });
    icsBlobUrl = URL.createObjectURL(blob);
    icsLinkEl.href = icsBlobUrl;
    icsLinkEl.download = `abc-salon-reservation-${payload.reservationId || "event"}.ics`;
    icsLinkEl.hidden = false;
    hasCalendarAction = true;
  }

  if (calendarGuideEl) {
    calendarGuideEl.hidden = !hasCalendarAction;
  }
}

window.addEventListener("beforeunload", () => {
  if (icsBlobUrl) URL.revokeObjectURL(icsBlobUrl);
});

applyPayload(loadPayload());
