"use strict";

const API_BASE = "http://localhost:8000/api";

function formatPrice(price) {
  return "¥" + Number(price).toLocaleString();
}

function inferTreatmentType(subscriptionPlanName) {
  if (subscriptionPlanName.includes("ヘッド") || subscriptionPlanName.includes("ライト")) return "head";
  if (subscriptionPlanName.includes("着衣") || subscriptionPlanName.includes("スタンダード")) return "body";
  if (subscriptionPlanName.includes("アロマ") || subscriptionPlanName.includes("プレミアム")) return "aroma";
  return "";
}

function buildMinRateByType(planGroups) {
  const rateMap = {};
  (planGroups || []).forEach((group) => {
    const rates = (group.plans || [])
      .filter((plan) => Number(plan.duration_minute) > 0)
      .map((plan) => Number(plan.normal_price) / Number(plan.duration_minute));

    if (rates.length > 0) {
      rateMap[group.treatment_type_code] = Math.min(...rates);
    }
  });
  return rateMap;
}

function renderTable(subscriptionPlans, menuGroups) {
  const container = document.getElementById("subscription-table-section");
  if (!container) return;

  if (!subscriptionPlans || subscriptionPlans.length === 0) {
    container.innerHTML = '<p class="price-loading">現在表示できるサブスクプランがありません。</p>';
    return;
  }

  const minRateByType = buildMinRateByType(menuGroups);

  const rows = subscriptionPlans
    .map((plan) => {
      const typeCode = inferTreatmentType(plan.subscription_plan_name);
      const minRate = minRateByType[typeCode];

      if (!minRate) {
        return `
          <tr>
            <td>${plan.subscription_plan_name}</td>
            <td>${formatPrice(plan.monthly_fee)}</td>
            <td>${plan.monthly_time_limit_minute}分</td>
            <td>${Math.floor(plan.monthly_time_limit_minute / 30)}回目安（30分利用）</td>
            <td>—</td>
            <td>—</td>
          </tr>
        `;
      }

      const normalEquivalent = Math.round((minRate * Number(plan.monthly_time_limit_minute)) / 100) * 100;
      const delta = normalEquivalent - Number(plan.monthly_fee);
      const deltaClass = delta >= 0 ? "is-save" : "is-extra";
      const deltaLabel = delta >= 0 ? `約${formatPrice(delta)}お得` : `約${formatPrice(Math.abs(delta))}割高`;

      return `
        <tr>
          <td>${plan.subscription_plan_name}</td>
          <td>${formatPrice(plan.monthly_fee)}</td>
          <td>${plan.monthly_time_limit_minute}分</td>
          <td>${Math.floor(plan.monthly_time_limit_minute / 30)}回目安（30分利用）</td>
          <td>${formatPrice(normalEquivalent)}</td>
          <td class="${deltaClass}">${deltaLabel}</td>
        </tr>
      `;
    })
    .join("");

  container.innerHTML = `
    <table class="sub-table">
      <thead>
        <tr>
          <th>プラン名</th>
          <th>月額</th>
          <th>月間利用上限</th>
          <th>利用目安</th>
          <th>通常価格換算（同時間）</th>
          <th>比較</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="sub-note">※ 通常価格換算は、各カテゴリ（ヘッド/着衣/アロマ）の通常価格を分単価に換算した目安です。</p>
  `;
}

async function loadSubscriptionPlans() {
  const container = document.getElementById("subscription-table-section");
  if (!container) return;

  try {
    const [subRes, planRes] = await Promise.all([
      fetch(`${API_BASE}/masters/subscription-plans/`),
      fetch(`${API_BASE}/masters/plans/`),
    ]);

    if (!subRes.ok) throw new Error(`subscription HTTP ${subRes.status}`);
    if (!planRes.ok) throw new Error(`plan HTTP ${planRes.status}`);

    const subData = await subRes.json();
    const planData = await planRes.json();
    renderTable(subData.plans || [], planData.groups || []);
  } catch (error) {
    console.warn("サブスク取得に失敗しました:", error);
    container.innerHTML = '<p class="price-loading">サブスク情報を取得できませんでした。</p>';
  }
}

loadSubscriptionPlans();
