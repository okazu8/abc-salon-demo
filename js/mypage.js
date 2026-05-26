"use strict";

const visitDetails = {
  "visit-20260413": {
    badge: "VISIT DETAIL",
    title: "2026/04/13（月） 19:00 来店",
    lead: "アロマ（脱衣）90分 / 指名なし",
    sections: [
      {
        title: "その日のお悩み",
        body: "肩こり、眼精疲労、睡眠の浅さ。デスクワーク由来の首肩〜肩甲帯の緊張が強めだった想定です。"
      },
      {
        title: "当日の体の状態",
        body: "首肩の力が抜けにくく、呼吸も浅くなりやすい印象。腰よりも上半身優位の疲労が目立った想定です。"
      },
      {
        title: "施術後コメント",
        body: "強さよりも、緊張がほどける感覚を優先。夜の過ごし方と睡眠導線を整えることを提案する想定です。"
      },
      {
        title: "次回目安",
        body: "1〜2週間以内に90分前後で再度整えると、状態を維持しやすい想定です。"
      }
    ]
  },
  "visit-20260328": {
    badge: "VISIT DETAIL",
    title: "2026/03/28（土） 14:00 来店",
    lead: "アロマ以外（着衣）60分 / 指名なし",
    sections: [
      {
        title: "その日のお悩み",
        body: "腰の重さ、全身のだるさ。立ち仕事と移動疲れの蓄積がある想定です。"
      },
      {
        title: "当日の体の状態",
        body: "下半身からのだるさが上がってきており、全身的な疲労感として自覚されている印象。"
      },
      {
        title: "施術後コメント",
        body: "短時間でもリズムを整えることを優先。寝る前の過ごし方も合わせて案内する想定です。"
      },
      {
        title: "次回目安",
        body: "疲れが溜まりやすい時期は、2週間以内に再調整すると重さが戻りにくい想定です。"
      }
    ]
  },
  "visit-20260310": {
    badge: "VISIT DETAIL",
    title: "2026/03/10（火） 18:30 来店",
    lead: "アロマ（脱衣）120分 / 指名なし",
    sections: [
      {
        title: "その日のお悩み",
        body: "全身のだるさ、気分の切り替えにくさ、睡眠不足傾向。自律神経系の乱れを意識した想定です。"
      },
      {
        title: "当日の体の状態",
        body: "局所の痛みよりも、全身が休まり切っていない感覚が強い印象。"
      },
      {
        title: "施術後コメント",
        body: "深く休む時間そのものを目的化し、強い刺激よりも落ち着きと回復を優先する想定です。"
      },
      {
        title: "次回目安",
        body: "最初の数回は間隔を詰め、回復のリズムを作る提案が自然です。"
      }
    ]
  },
  "visit-20260218": {
    badge: "VISIT DETAIL",
    title: "2026/02/18（水） 12:00 来店",
    lead: "アロマ以外（着衣）30分 / 指名なし",
    sections: [
      {
        title: "その日のお悩み",
        body: "首肩の重さ、眼精疲労。仕事の合間のクイックケア需要を想定。"
      },
      {
        title: "当日の体の状態",
        body: "施術時間は短いが、首肩の緊張の傾向ははっきり出ていた想定です。"
      },
      {
        title: "施術後コメント",
        body: "短時間でも一度リセットすることに意味がある、というメッセージ設計を想定。"
      },
      {
        title: "次回目安",
        body: "短時間ケアをつなぎにしつつ、余裕がある日に長め施術へ案内する構成が自然です。"
      }
    ]
  }
};

const followDetails = {
  "follow-1": {
    badge: "FOLLOW MESSAGE",
    title: "04/14 来店翌日",
    lead: "昨日の状態の振り返り",
    sections: [
      {
        title: "メッセージ本文",
        body: "昨日は首肩〜肩甲帯の緊張がやや強く、眠りの浅さにつながりそうな疲労感が見られた想定です。今日は頑張って整えるより、まずは『力が抜ける感覚』を思い出すことを優先してみてください。"
      },
      {
        title: "今日のおすすめ",
        body: "寝る前に肩を軽くすくめて落とす動きを5回。呼吸を止めずに行うイメージです。"
      }
    ]
  },
  "follow-2": {
    badge: "FOLLOW MESSAGE",
    title: "04/15 2日目",
    lead: "寝る前3分の呼吸",
    sections: [
      {
        title: "メッセージ本文",
        body: "眠ろうと頑張るほど体に力が入りやすいので、深い呼吸より『浅くてもゆっくり』を意識する想定です。"
      },
      {
        title: "今日のおすすめ",
        body: "布団に入る前に3分だけ、肩の力を抜きながら呼吸の長さを少しだけ整えてみてください。"
      }
    ]
  },
  "follow-3": {
    badge: "FOLLOW MESSAGE",
    title: "04/16 3日目",
    lead: "首肩の5分ケア",
    sections: [
      {
        title: "メッセージ本文",
        body: "今日は『やった感』よりも『少しほぐれた感覚』を大切にする日という想定です。"
      },
      {
        title: "今日のおすすめ",
        body: "首前側をゆるめる動きと、肩をすくめて落とす動きを合計5分。動画リンク設置も将来可能です。"
      }
    ]
  },
  "follow-4": {
    badge: "FOLLOW MESSAGE",
    title: "04/17 4日目",
    lead: "夜のスマホ時間の見直し",
    sections: [
      {
        title: "メッセージ本文",
        body: "完璧に減らすのではなく、寝る直前だけ少し離れることで、眠りへの入り方が変わる可能性があります。"
      },
      {
        title: "今日のおすすめ",
        body: "就寝前30分だけ、明るい画面を見る時間を少し短くしてみる想定です。"
      }
    ]
  },
  "follow-5": {
    badge: "FOLLOW MESSAGE",
    title: "04/18 5日目",
    lead: "今週のまとめ",
    sections: [
      {
        title: "メッセージ本文",
        body: "1日全部できなくても、少し意識できた日があれば十分です。続けやすいものだけ残すことが次につながります。"
      },
      {
        title: "今日のおすすめ",
        body: "今週の中で一番やりやすかった行動を1つだけ、次週にも残す想定です。"
      }
    ]
  },
  "follow-6": {
    badge: "FOLLOW MESSAGE",
    title: "04/21 2週目",
    lead: "先週どうだったかの確認",
    sections: [
      {
        title: "メッセージ本文",
        body: "続けやすかったものだけでもOKです。今週は無理なく少しだけ強度を上げる選択肢を提示する想定です。"
      },
      {
        title: "今日のおすすめ",
        body: "先週の5分ケアを継続しつつ、呼吸を整える時間を1〜2分だけ増やしてみる想定です。"
      }
    ]
  },
  "follow-7": {
    badge: "FOLLOW MESSAGE",
    title: "04/28 3週目",
    lead: "睡眠と疲れの再確認",
    sections: [
      {
        title: "メッセージ本文",
        body: "疲れの戻り方や眠りの質が少し気になってきたら、整えるタイミングを早めに意識してもよい時期です。"
      },
      {
        title: "今日のおすすめ",
        body: "睡眠の自己評価と日中の重さを振り返り、次回予約を検討する導線を自然に出す想定です。"
      }
    ]
  },
  "follow-8": {
    badge: "FOLLOW MESSAGE",
    title: "05/05 4週目",
    lead: "次回の整えるタイミング",
    sections: [
      {
        title: "メッセージ本文",
        body: "整える時間を取ることは、負担ではなく自分への投資として扱ってよい、という見せ方を想定しています。"
      },
      {
        title: "今日のおすすめ",
        body: "前回と同じメニュー、または少し長めコースでの再来店を提案する想定です。"
      }
    ]
  }
};

const API_BASE = "http://localhost:8000/api";

let calendarVisits = {};
let calendarYear = new Date().getFullYear();
let calendarMonth = new Date().getMonth() + 1;
let allVisitItems = [];
let allUpcomingReservationItems = [];
const reservationDetails = {};
let currentModalReservationId = null;

const calendarGrid = document.getElementById("calendar-grid");
const calendarMonthLabel = document.getElementById("calendar-month-label");
const visitHistoryList = document.getElementById("visit-history-list");
const calPrevBtn = document.getElementById("cal-prev-month");
const calNextBtn = document.getElementById("cal-next-month");
const modal = document.getElementById("detail-modal");
const modalBadge = document.getElementById("modal-badge");
const modalTitle = document.getElementById("modal-title");
const modalLead = document.getElementById("modal-lead");
const modalInfo = document.getElementById("modal-info");
const modalReserveLink = document.getElementById("modal-reserve-link");
const modalCancelReservationBtn = document.getElementById("modal-cancel-reservation");
const closeModal = document.getElementById("close-modal");
const checkNote = document.getElementById("check-note");
const summarySubscription = document.getElementById("summary-subscription");
const subscriptionStatusLine = document.getElementById("subscription-status-line");
const subscriptionRemainingLine = document.getElementById("subscription-remaining-line");
const subscriptionExpireLine = document.getElementById("subscription-expire-line");
const nextStepMain = document.getElementById("next-step-main");
const nextStepSub = document.getElementById("next-step-sub");

function formatDateOnly(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}/${m}/${day}`;
}

function renderCalendar() {
  const firstDayOffset = new Date(calendarYear, calendarMonth - 1, 1).getDay();
  const totalDays = new Date(calendarYear, calendarMonth, 0).getDate();

  if (calendarMonthLabel) {
    calendarMonthLabel.textContent = `${calendarYear}年${calendarMonth}月`;
  }

  while (calendarGrid.children.length > 7) {
    calendarGrid.removeChild(calendarGrid.lastChild);
  }

  for (let i = 0; i < firstDayOffset; i++) {
    const empty = document.createElement("div");
    empty.className = "calendar-day is-empty";
    calendarGrid.appendChild(empty);
  }

  for (let day = 1; day <= totalDays; day++) {
    const visit = calendarVisits[day];
    const el = document.createElement("button");
    el.type = "button";
    const dayClass = visit ? (visit.type === "reservation" ? " has-reservation" : " has-visit") : "";
    el.className = "calendar-day" + dayClass;
    if (!visit) el.disabled = true;

    el.innerHTML = `
      <div class="calendar-num">${day}</div>
      ${visit ? `<span class="visit-dot${visit.type === "reservation" ? " is-reservation" : ""}">${visit.label}</span>` : ""}
      ${visit ? `<span class="visit-tag">${visit.tag}</span>` : ""}
    `;

    if (visit) {
      el.addEventListener("click", () => openDetail(visit.id, visit.type));
    }

    calendarGrid.appendChild(el);
  }
}

function formatVisitDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { full: "-", date: "-", time: "--:--", y: 0, m: 0, day: 0 };
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return {
    full: `${y}/${String(m).padStart(2, "0")}/${String(day).padStart(2, "0")}（${weekdays[d.getDay()]}） ${hh}:${mm}`,
    date: `${y}/${String(m).padStart(2, "0")}/${String(day).padStart(2, "0")}（${weekdays[d.getDay()]}）`,
    time: `${hh}:${mm} 来店`,
    y,
    m,
    day,
  };
}

function upsertVisitDetailFromApi(item) {
  const visitId = `visit-db-${item.reservation_id}`;
  const dt = formatVisitDate(item.visited_at);
  const lead = `${item.plan_name} ${item.duration_minute ? `${item.duration_minute}分` : ""}`.trim();

  visitDetails[visitId] = {
    badge: "VISIT DETAIL",
    title: `${dt.full} 来店`,
    lead,
    sections: [
      {
        title: "来店情報",
        body: `予約ID: ${item.reservation_id}`,
      },
      {
        title: "担当スタッフ",
        body: item.staff_name || "未設定",
      },
      {
        title: "来店区分",
        body: item.visit_type_code || "normal",
      },
      {
        title: "メモ",
        body: "実データ連携中。詳細コメントは今後拡張可能です。",
      },
    ],
  };

  return { visitId, dt, lead };
}

function upsertUpcomingReservationDetailFromApi(item) {
  const reservationId = `reservation-db-${item.reservation_id}`;
  const dt = formatVisitDate(item.start_at);
  const statusLabel = item.status_code === "confirmed" ? "確定済み" : "仮予約";

  reservationDetails[reservationId] = {
    badge: "UPCOMING RESERVATION",
    title: `${dt.full} ご予約`,
    lead: `${item.plan_name} ${item.duration_minute ? `${item.duration_minute}分` : ""}`.trim(),
    canCancel: item.status_code === "confirmed" || item.status_code === "pending",
    reservationId: item.reservation_id,
    sections: [
      {
        title: "予約情報",
        body: `予約ID: ${item.reservation_id}`,
      },
      {
        title: "日時",
        body: `${dt.full}`,
      },
      {
        title: "担当スタッフ",
        body: item.staff_name || "未定",
      },
      {
        title: "予約状態",
        body: statusLabel,
      },
    ],
  };

  return { reservationId, dt, statusLabel };
}

function bindVisitDetailButtons() {
  document.querySelectorAll(".visit-detail-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      openDetail(btn.dataset.visitId, "visit");
    });
  });
}

function renderVisitHistory(items) {
  if (!visitHistoryList) return;
  if (!items.length) {
    visitHistoryList.innerHTML = `
      <div class="history-item">
        <div class="history-main">
          <strong>来店履歴はまだありません</strong>
          <p>来店完了後にここへ表示されます。</p>
        </div>
      </div>
    `;
    return;
  }

  visitHistoryList.innerHTML = items.map((item) => {
    const { visitId, dt, lead } = upsertVisitDetailFromApi(item);
    return `
      <div class="history-item">
        <div class="history-date">
          <strong>${dt.date}</strong>
          <span>${dt.time}</span>
        </div>
        <div class="history-main">
          <strong>${lead}</strong>
          <p>担当: ${item.staff_name || "未設定"} / 来店区分: ${item.visit_type_code || "normal"}</p>
        </div>
        <button class="btn btn-outline visit-detail-btn" data-visit-id="${visitId}">詳細を見る</button>
      </div>
    `;
  }).join("");

  bindVisitDetailButtons();
}

function rebuildCalendarVisitsForMonth() {
  calendarVisits = {};

  allVisitItems.forEach((item) => {
    const dt = formatVisitDate(item.visited_at);
    if (dt.y === calendarYear && dt.m === calendarMonth) {
      const visitId = `visit-db-${item.reservation_id}`;
      upsertVisitDetailFromApi(item);
      calendarVisits[dt.day] = {
        label: "来店",
        tag: `${item.duration_minute || ""}分 / ${item.plan_name}`,
        id: visitId,
        type: "visit",
      };
    }
  });

  allUpcomingReservationItems.forEach((item) => {
    const dt = formatVisitDate(item.start_at);
    if (dt.y === calendarYear && dt.m === calendarMonth) {
      const { reservationId } = upsertUpcomingReservationDetailFromApi(item);
      calendarVisits[dt.day] = {
        label: "予定",
        tag: `${item.duration_minute || ""}分 / ${item.plan_name}`,
        id: reservationId,
        type: "reservation",
      };
    }
  });
}

async function loadVisitHistory() {
  const token = localStorage.getItem("auth_token");
  if (!token) {
    calendarVisits = {};
    allUpcomingReservationItems = [];
    renderVisitHistory([]);
    renderCalendar();
    return;
  }

  let visitItems = [];
  let upcomingItems = [];

  try {
    const [visitRes, upcomingRes] = await Promise.all([
      fetch(`${API_BASE}/auth/visit-history/`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`${API_BASE}/auth/reservations/upcoming/`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);

    if (visitRes.ok) {
      const data = await visitRes.json();
      visitItems = Array.isArray(data.items) ? data.items : [];
    }
    if (upcomingRes.ok) {
      const data = await upcomingRes.json();
      upcomingItems = Array.isArray(data.items) ? data.items : [];
    }
  } catch {
    visitItems = [];
    upcomingItems = [];
  }

  allVisitItems = visitItems;
  allUpcomingReservationItems = upcomingItems;

  if (upcomingItems.length) {
    const nearest = formatVisitDate(upcomingItems[0].start_at);
    calendarYear = nearest.y;
    calendarMonth = nearest.m;
  } else if (visitItems.length) {
    const latest = formatVisitDate(visitItems[0].visited_at);
    calendarYear = latest.y;
    calendarMonth = latest.m;
  } else {
    const now = new Date();
    calendarYear = now.getFullYear();
    calendarMonth = now.getMonth() + 1;
  }

  rebuildCalendarVisitsForMonth();
  renderVisitHistory(visitItems);
  renderCalendar();
}

async function loadUpcomingReservation() {
  const token = localStorage.getItem("auth_token");
  const summaryEl = document.getElementById("summary-next-reservation");
  const infoEl = document.getElementById("next-reservation-info");

  if (!token) {
    if (summaryEl) summaryEl.textContent = "未ログイン";
    if (nextStepMain) nextStepMain.textContent = "ログインしてください";
    if (nextStepSub) nextStepSub.textContent = "次回予約の表示にはログインが必要です";
    if (infoEl) infoEl.innerHTML = `<p>予約状況を確認するにはログインが必要です。</p><a href="reserve.html" class="btn btn-primary">予約する</a>`;
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/auth/upcoming-reservation/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error();
    const data = await res.json();

    if (!data.has_upcoming) {
      if (summaryEl) summaryEl.textContent = "予約なし";
      if (nextStepMain) nextStepMain.textContent = "次回予約を入れる";
      if (nextStepSub) nextStepSub.textContent = "現在、予約は入っていません";
      if (infoEl) infoEl.innerHTML = `<p>現在確定済みの予約はありません。</p><a href="reserve.html" class="btn btn-primary">予約する</a>`;
      return;
    }

    const r = data.reservation;
    const dt = formatVisitDate(r.start_at);
    const statusLabel = r.status_code === 'confirmed' ? '確定済み' : '仮予約';
    if (summaryEl) summaryEl.textContent = `${dt.date} ${dt.time.replace(' 来店', '')}`;
    if (nextStepMain) nextStepMain.textContent = `${dt.date} ${dt.time.replace(' 来店', '')}`;
    if (nextStepSub) nextStepSub.textContent = `${r.plan_name}（${r.duration_minute}分） / ${statusLabel}`;
    if (infoEl) infoEl.innerHTML = `
      <dl class="next-resv-dl">
        <div class="next-resv-row"><dt>日時</dt><dd>${dt.full}</dd></div>
        <div class="next-resv-row"><dt>メニュー</dt><dd>${r.plan_name}（${r.duration_minute}分）</dd></div>
        <div class="next-resv-row"><dt>担当</dt><dd>${r.staff_name || '未定'}</dd></div>
        <div class="next-resv-row"><dt>状態</dt><dd>${statusLabel}</dd></div>
      </dl>
      <a href="reserve.html" class="btn btn-outline" style="margin-top:12px;">別の予約を入れる</a>
    `;
  } catch {
    if (summaryEl) summaryEl.textContent = "取得失敗";
    if (nextStepMain) nextStepMain.textContent = "予約情報を取得できません";
    if (nextStepSub) nextStepSub.textContent = "時間をおいて再度お試しください";
    if (infoEl) infoEl.innerHTML = `<p>予約情報を取得できませんでした。</p>`;
  }
}

async function loadCurrentSubscription() {
  const token = localStorage.getItem("auth_token");
  if (!token) return;

  try {
    const res = await fetch(`${API_BASE}/auth/subscription/current/`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (!data.has_subscription) {
      if (summarySubscription) summarySubscription.textContent = "未登録";
      if (subscriptionStatusLine) subscriptionStatusLine.textContent = "現在契約中のサブスクはありません。";
      if (subscriptionRemainingLine) subscriptionRemainingLine.textContent = "残り利用分: -";
      if (subscriptionExpireLine) subscriptionExpireLine.textContent = "有効期限: -";
      return;
    }

    const sub = data.subscription;
    if (summarySubscription) summarySubscription.textContent = `${sub.subscription_plan_name} / 残り${sub.remaining_minutes}分`;
    if (subscriptionStatusLine) subscriptionStatusLine.textContent = `契約プラン: ${sub.subscription_plan_name}`;
    if (subscriptionRemainingLine) subscriptionRemainingLine.textContent = `残り利用分: ${sub.remaining_minutes}分 / ${sub.monthly_time_limit_minute}分`;
    if (subscriptionExpireLine) subscriptionExpireLine.textContent = `有効期限: ${formatDateOnly(sub.expires_at)}`;
  } catch {
    if (summarySubscription) summarySubscription.textContent = "取得失敗";
    if (subscriptionStatusLine) subscriptionStatusLine.textContent = "サブスク情報を取得できませんでした。";
    if (subscriptionRemainingLine) subscriptionRemainingLine.textContent = "残り利用分: -";
    if (subscriptionExpireLine) subscriptionExpireLine.textContent = "有効期限: -";
  }
}

function openDetail(id, type) {
  const source = type === "visit"
    ? visitDetails[id]
    : (type === "reservation" ? reservationDetails[id] : followDetails[id]);
  if (!source) return;

  modalBadge.textContent = source.badge;
  modalTitle.textContent = source.title;
  modalLead.textContent = source.lead;
  modalInfo.innerHTML = source.sections.map(section => `
    <div class="modal-box">
      <h4>${section.title}</h4>
      <p>${section.body}</p>
    </div>
  `).join("");

  if (type === "reservation" && source.canCancel) {
    currentModalReservationId = source.reservationId;
    if (modalReserveLink) modalReserveLink.style.display = "none";
    if (modalCancelReservationBtn) modalCancelReservationBtn.style.display = "inline-flex";
  } else {
    currentModalReservationId = null;
    if (modalReserveLink) modalReserveLink.style.display = "inline-flex";
    if (modalCancelReservationBtn) modalCancelReservationBtn.style.display = "none";
  }

  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
}

function closeDetail() {
  currentModalReservationId = null;
  if (modalReserveLink) modalReserveLink.style.display = "inline-flex";
  if (modalCancelReservationBtn) modalCancelReservationBtn.style.display = "none";
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
}

async function cancelReservationFromModal() {
  if (!currentModalReservationId) return;

  if (!window.confirm("この予約をキャンセルしますか？")) return;

  const token = localStorage.getItem("auth_token");
  if (!token) {
    alert("ログイン状態を確認してください。");
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/auth/reservations/${currentModalReservationId}/cancel/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error || "キャンセルに失敗しました。");
      return;
    }

    alert("予約をキャンセルしました。");
    closeDetail();
    await loadVisitHistory();
    await loadUpcomingReservation();
  } catch {
    alert("通信エラーのためキャンセルできませんでした。");
  }
}

bindVisitDetailButtons();

document.querySelectorAll(".follow-detail-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    openDetail(btn.dataset.followId, "follow");
  });
});

closeModal.addEventListener("click", closeDetail);
if (modalCancelReservationBtn) {
  modalCancelReservationBtn.addEventListener("click", cancelReservationFromModal);
}
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeDetail();
});

document.querySelectorAll('input[name="sleep-check"], input[name="body-check"], input[name="care-check"]').forEach(input => {
  input.addEventListener("change", () => {
    const sleep = document.querySelector('input[name="sleep-check"]:checked')?.value;
    const body = document.querySelector('input[name="body-check"]:checked')?.value;
    const care = document.querySelector('input[name="care-check"]:checked')?.value;

    const parts = [];
    if (sleep) parts.push(`睡眠：${sleep}`);
    if (body) parts.push(`体感：${body}`);
    if (care) parts.push(`5分ケア：${care}`);

    if (parts.length) {
      checkNote.textContent = `今日の記録を保存する想定です。${parts.join(" / ")}。このような軽い入力を続けることで、次回までの伴走感を出しやすくなります。`;
    } else {
      checkNote.textContent = "今日の状態を軽く残しておくと、次回までのフォロー内容や見せ方を調整しやすい想定です。";
    }
  });
});

const sections = [...document.querySelectorAll("main section[id]")];
const navLinks = [...document.querySelectorAll("#tab-nav a")];

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navLinks.forEach(link => {
        link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
      });
    }
  });
}, {
  rootMargin: "-35% 0px -50% 0px",
  threshold: 0
});

sections.forEach(section => observer.observe(section));

renderCalendar();
loadVisitHistory();
loadCurrentSubscription();
loadUpcomingReservation();

if (calPrevBtn) {
  calPrevBtn.addEventListener("click", () => {
    calendarMonth -= 1;
    if (calendarMonth < 1) { calendarMonth = 12; calendarYear -= 1; }
    rebuildCalendarVisitsForMonth();
    renderCalendar();
  });
}

if (calNextBtn) {
  calNextBtn.addEventListener("click", () => {
    calendarMonth += 1;
    if (calendarMonth > 12) { calendarMonth = 1; calendarYear += 1; }
    rebuildCalendarVisitsForMonth();
    renderCalendar();
  });
}