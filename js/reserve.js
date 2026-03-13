"use strict";

const slotsWrap = document.getElementById("slots-wrap");
const staffNote = document.getElementById("staff-note");
const form = document.getElementById("reserve-form");
const successModal = document.getElementById("success-modal");
const closeSuccess = document.getElementById("close-success");
const successText = document.getElementById("success-text");

const summaryMenu = document.getElementById("summary-menu");
const summaryNomination = document.getElementById("summary-nomination");
const summarySlot = document.getElementById("summary-slot");
const summaryName = document.getElementById("summary-name");
const summaryPhone = document.getElementById("summary-phone");
const summaryEmail = document.getElementById("summary-email");
const bonusNote = document.getElementById("bonus-note");

const postalCodeInput = document.getElementById("postal-code");
const prefectureInput = document.getElementById("prefecture");
const cityInput = document.getElementById("city");
const addressLine1Input = document.getElementById("address-line1");
const addressLine2Input = document.getElementById("address-line2");
const addressLookupBtn = document.getElementById("address-lookup-btn");
const postalCodeError = document.getElementById("postal-code-error");

const todaySlots = {
  none: [
    {
      date: "4/18（金）",
      meta: "最短でご案内しやすい日",
      slots: [
        { time: "12:00", available: true },
        { time: "13:30", available: true },
        { time: "15:00", available: false },
        { time: "16:30", available: true }
      ]
    },
    {
      date: "4/19（土）",
      meta: "午後に空きあり",
      slots: [
        { time: "11:00", available: false },
        { time: "13:00", available: true },
        { time: "15:30", available: true },
        { time: "18:00", available: true }
      ]
    }
  ],
  staffA: [
    {
      date: "4/18（金）",
      meta: "指名枠はやや少なめ",
      slots: [
        { time: "13:30", available: true },
        { time: "15:30", available: false },
        { time: "17:00", available: true },
        { time: "19:00", available: true }
      ]
    },
    {
      date: "4/20（日）",
      meta: "夕方に空きあり",
      slots: [
        { time: "12:00", available: false },
        { time: "14:00", available: true },
        { time: "16:00", available: true },
        { time: "18:30", available: false }
      ]
    }
  ],
  staffB: [
    {
      date: "4/19（土）",
      meta: "午後中心に空きあり",
      slots: [
        { time: "12:30", available: true },
        { time: "14:30", available: true },
        { time: "16:30", available: false },
        { time: "19:00", available: true }
      ]
    },
    {
      date: "4/21（月）",
      meta: "比較的ゆとりあり",
      slots: [
        { time: "11:30", available: true },
        { time: "13:30", available: true },
        { time: "15:30", available: true },
        { time: "17:30", available: false }
      ]
    }
  ]
};

function getSelectedValue(name) {
  const checked = document.querySelector(`input[name="${name}"]:checked`);
  return checked ? checked.value : "";
}

function getSelectedSlotValue() {
  const checked = document.querySelector('input[name="slotTime"]:checked');
  return checked ? checked.value : "";
}

function normalizePostalCode(value) {
  return value.replace(/[^\d]/g, "").slice(0, 7);
}

function formatPostalCode(value) {
  const digits = normalizePostalCode(value);
  if (digits.length <= 3) return digits;
  return `${digits.slice(0, 3)}-${digits.slice(3)}`;
}

function setPostalError(message = "") {
  postalCodeError.textContent = message;
}

function getFullAddress() {
  return [
    prefectureInput.value.trim(),
    cityInput.value.trim(),
    addressLine1Input.value.trim(),
    addressLine2Input.value.trim()
  ].filter(Boolean).join(" ");
}

async function lookupAddressByPostalCode() {
  const zipcode = normalizePostalCode(postalCodeInput.value);

  if (zipcode.length !== 7) {
    setPostalError("郵便番号は7桁で入力してください。");
    postalCodeInput.focus();
    return;
  }

  setPostalError("");
  addressLookupBtn.disabled = true;
  addressLookupBtn.textContent = "検索中...";

  try {
    const response = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${zipcode}`);
    const data = await response.json();

    if (!response.ok || data.status !== 200) {
      throw new Error(data.message || "住所検索に失敗しました。");
    }

    if (!data.results || !data.results.length) {
      setPostalError("該当する住所が見つかりませんでした。");
      return;
    }

    const result = data.results[0];
    prefectureInput.value = result.address1 || "";
    cityInput.value = `${result.address2 || ""}${result.address3 || ""}`;
    postalCodeInput.value = formatPostalCode(zipcode);

    if (!addressLine1Input.value.trim()) {
      addressLine1Input.focus();
    }

    updateSummary();
  } catch (error) {
    setPostalError("住所の自動取得に失敗しました。時間をおいて再度お試しください。");
    console.error(error);
  } finally {
    addressLookupBtn.disabled = false;
    addressLookupBtn.textContent = "住所検索";
  }
}

function renderSlots() {
  const nomination = getSelectedValue("nomination");
  let key = "none";

  if (nomination.includes("A")) key = "staffA";
  if (nomination.includes("B")) key = "staffB";

  const list = todaySlots[key];
  slotsWrap.innerHTML = "";

  list.forEach((day, dayIndex) => {
    const dayEl = document.createElement("div");
    dayEl.className = "slots-day";

    const slotsHtml = day.slots.map((slot, slotIndex) => {
      const id = `slot-${key}-${dayIndex}-${slotIndex}`;
      const value = `${day.date} ${slot.time}`;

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
          <input type="radio" name="slotTime" id="${id}" value="${value}" />
          <label for="${id}">
            <span class="slot-time">${slot.time}</span>
            <span class="slot-state">予約可能</span>
          </label>
        </div>
      `;
    }).join("");

    dayEl.innerHTML = `
      <div class="slots-day__head">
        <div class="slots-day__date">${day.date}</div>
        <div class="slots-day__meta">${day.meta}</div>
      </div>
      <div class="slots-grid">${slotsHtml}</div>
    `;

    slotsWrap.appendChild(dayEl);
  });

  document.querySelectorAll('input[name="slotTime"]').forEach((input) => {
    input.addEventListener("change", updateSummary);
  });

  if (nomination === "指名なし") {
    staffNote.textContent = "指名なしの場合、予約可能枠を広く表示する想定です。";
  } else {
    staffNote.textContent = `${nomination}を選択中です。スタッフごとの指名枠を表示する想定です。`;
  }
}

function updateSummary() {
  const menu = getSelectedValue("menuCourse");
  const nomination = getSelectedValue("nomination");
  const slot = getSelectedSlotValue();

  const name = document.getElementById("customer-name").value.trim();
  const phone = document.getElementById("customer-phone").value.trim();
  const email = document.getElementById("customer-email").value.trim();

  summaryMenu.textContent = menu || "未選択";
  summaryNomination.textContent = nomination || "未選択";
  summarySlot.textContent = slot || "未選択";
  summaryName.textContent = name || "未入力";
  summaryPhone.textContent = phone || "未入力";
  summaryEmail.textContent = email || "未入力";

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
      renderSlots();
      updateSummary();
    });
  });

  document.querySelectorAll("input, select, textarea").forEach((el) => {
    el.addEventListener("input", updateSummary);
    el.addEventListener("change", updateSummary);
  });

  postalCodeInput.addEventListener("input", () => {
    postalCodeInput.value = formatPostalCode(postalCodeInput.value);
    setPostalError("");
    updateSummary();
  });

  postalCodeInput.addEventListener("blur", () => {
    postalCodeInput.value = formatPostalCode(postalCodeInput.value);
  });

  postalCodeInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      lookupAddressByPostalCode();
    }
  });

  addressLookupBtn.addEventListener("click", lookupAddressByPostalCode);
}

function openSuccessModal(text) {
  successText.textContent = text;
  successModal.classList.add("is-open");
  successModal.setAttribute("aria-hidden", "false");
}

function closeSuccessModal() {
  successModal.classList.remove("is-open");
  successModal.setAttribute("aria-hidden", "true");
}

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const menu = getSelectedValue("menuCourse");
  const nomination = getSelectedValue("nomination");
  const slot = getSelectedSlotValue();
  const name = document.getElementById("customer-name").value.trim();
  const gender = document.getElementById("customer-gender").value;
  const birth = document.getElementById("customer-birth").value;
  const phone = document.getElementById("customer-phone").value.trim();
  const email = document.getElementById("customer-email").value.trim();

  const postalCode = postalCodeInput.value.trim();
  const prefecture = prefectureInput.value.trim();
  const city = cityInput.value.trim();
  const addressLine1 = addressLine1Input.value.trim();
  const fullAddress = getFullAddress();

  if (!menu) {
    alert("施術メニューを選択してください。");
    return;
  }

  if (!slot) {
    alert("予約する空き枠を選択してください。");
    return;
  }

  if (!name || !gender || !birth || !phone || !email || !postalCode || !prefecture || !city || !addressLine1) {
    alert("お客様情報の必須項目を入力してください。");
    return;
  }

  if (normalizePostalCode(postalCode).length !== 7) {
    alert("郵便番号は7桁で入力してください。");
    postalCodeInput.focus();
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

  const message = hasInterview
    ? `${name}様のご予約を受け付けました。${slot} / ${menu} / ${nomination} で仮登録完了です。住所：${fullAddress}。問診票入力ありのため、特典表示を付けるUIにもつなげられます。`
    : `${name}様のご予約を受け付けました。${slot} / ${menu} / ${nomination} で仮登録完了です。住所：${fullAddress}。実運用では、この後に確認メール送信やマイページ反映へつなげます。`;

  openSuccessModal(message);
});

closeSuccess.addEventListener("click", closeSuccessModal);
successModal.addEventListener("click", (e) => {
  if (e.target === successModal) closeSuccessModal();
});

renderSlots();
bindSummaryInputs();
updateSummary();