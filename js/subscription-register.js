"use strict";

const API_BASE = "http://localhost:8000/api";

const planList = document.getElementById("sub-plan-list");
const confirmPanel = document.getElementById("confirm-panel");
const purchaseBtn = document.getElementById("purchase-btn");
const purchaseMessage = document.getElementById("purchase-message");

let selectedPlan = null;

function formatPrice(value) {
  return `¥${Number(value).toLocaleString()}`;
}

function planDescription(planName) {
  if (planName.includes("ライト") || planName.includes("ヘッド")) {
    return "短時間で定期ケアしたい方向け。首肩・眼精疲労のケアを中心に使いやすいプランです。";
  }
  if (planName.includes("スタンダード") || planName.includes("着衣")) {
    return "全身の疲労をバランスよく整えたい方向け。もっとも使いやすい基本プランです。";
  }
  return "長め施術で深く整えたい方向け。アロマ中心でしっかり回復を目指す上位プランです。";
}

function renderConfirm() {
  if (!selectedPlan) {
    confirmPanel.classList.add("is-empty");
    confirmPanel.innerHTML = "<p>左側でプランを選択してください。</p>";
    purchaseBtn.disabled = true;
    return;
  }

  confirmPanel.classList.remove("is-empty");
  confirmPanel.innerHTML = `
    <h3>${selectedPlan.subscription_plan_name}</h3>
    <div class="confirm-list">
      <div>月額: ${formatPrice(selectedPlan.monthly_fee)}</div>
      <div>月間利用上限: ${selectedPlan.monthly_time_limit_minute}分</div>
      <div>利用目安: ${Math.floor(selectedPlan.monthly_time_limit_minute / 30)}回（30分換算）</div>
      <div>登録後、マイページで残り利用分を確認できます。</div>
      <div>決済処理: デモのためスキップ</div>
    </div>
  `;
  purchaseBtn.disabled = false;
}

function renderPlans(plans) {
  if (!plans.length) {
    planList.innerHTML = '<p class="price-loading">表示できるプランがありません。</p>';
    return;
  }

  planList.innerHTML = plans
    .map(
      (plan) => `
      <button type="button" class="plan-item" data-plan-id="${plan.subscription_plan_id}">
        <h3>${plan.subscription_plan_name}</h3>
        <p>${planDescription(plan.subscription_plan_name)}</p>
        <p>月額 ${formatPrice(plan.monthly_fee)} / 月間 ${plan.monthly_time_limit_minute}分</p>
      </button>
    `
    )
    .join("");

  const buttons = planList.querySelectorAll(".plan-item");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const planId = Number(btn.dataset.planId);
      selectedPlan = plans.find((p) => Number(p.subscription_plan_id) === planId) || null;

      buttons.forEach((b) => b.classList.toggle("is-selected", b === btn));
      purchaseMessage.textContent = "";
      renderConfirm();
    });
  });
}

async function loadPlans() {
  try {
    const res = await fetch(`${API_BASE}/masters/subscription-plans/`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderPlans(data.plans || []);
  } catch (e) {
    console.warn("サブスクプランの取得に失敗:", e);
    planList.innerHTML = '<p class="price-loading">プラン情報を取得できませんでした。</p>';
  }
}

async function purchaseSelectedPlan() {
  const token = localStorage.getItem("auth_token");
  if (!token) {
    location.replace("login.html");
    return;
  }
  if (!selectedPlan) return;

  purchaseBtn.disabled = true;
  purchaseMessage.textContent = "登録中...";

  try {
    const res = await fetch(`${API_BASE}/auth/subscription/purchase/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        subscription_plan_id: selectedPlan.subscription_plan_id,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

    purchaseMessage.textContent = `登録完了: ${data.subscription.subscription_plan_name}（残り ${data.subscription.remaining_minutes}分）`;
    setTimeout(() => {
      location.href = "mypage.html#subscription-plan";
    }, 1200);
  } catch (e) {
    purchaseMessage.textContent = `登録に失敗しました: ${e.message}`;
  } finally {
    purchaseBtn.disabled = false;
  }
}

purchaseBtn.addEventListener("click", purchaseSelectedPlan);
renderConfirm();
loadPlans();
