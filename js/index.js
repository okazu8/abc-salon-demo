"use strict";

// モバイルメニュー
const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");

if (menuToggle && siteNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });

  siteNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      siteNav.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// ヒーロースライダー
const heroSlides = document.querySelectorAll(".hero__slide");
let currentSlide = 0;

if (heroSlides.length > 1) {
  setInterval(() => {
    heroSlides[currentSlide].classList.remove("is-active");
    currentSlide = (currentSlide + 1) % heroSlides.length;
    heroSlides[currentSlide].classList.add("is-active");
  }, 5000);
}

// FAQ
document.querySelectorAll(".faq-item").forEach((item) => {
  const btn = item.querySelector(".faq-q");
  btn.addEventListener("click", () => {
    item.classList.toggle("is-open");
  });
});

// お悩みチャート
const steps = document.querySelectorAll(".chart-step");
const resultBox = document.getElementById("chart-result");
const dynamicQuestion = document.getElementById("dynamic-question");
const dynamicOptions = document.getElementById("dynamic-options");

const chartState = {
  main: null,
  duration: null,
  detail: null,
  history: [1]
};

const step3Config = {
  pain: {
    question: "急なけがや、運動後の急性の痛みが主な原因ですか？",
    options: [
      { label: "はい", value: "acute" },
      { label: "いいえ", value: "chronic" }
    ]
  },
  eye: {
    question: "PC・スマホなど、画面を見る時間は長いですか？",
    options: [
      { label: "長い", value: "screen-heavy" },
      { label: "そこまで長くない", value: "screen-light" }
    ]
  },
  stress: {
    question: "ストレスや生活リズムの乱れが関係していそうですか？",
    options: [
      { label: "かなりある", value: "stress-high" },
      { label: "少しある / わからない", value: "stress-mid" }
    ]
  }
};

function showStep(stepNumber) {
  steps.forEach((step) => {
    step.classList.toggle("is-active", Number(step.dataset.step) === stepNumber);
  });
}

function renderStep3() {
  if (!chartState.main || !step3Config[chartState.main]) return;

  const config = step3Config[chartState.main];
  dynamicQuestion.textContent = config.question;
  dynamicOptions.innerHTML = "";

  config.options.forEach((option) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chart-option";
    btn.textContent = option.label;
    btn.dataset.final = option.value;
    dynamicOptions.appendChild(btn);
  });
}

function renderInitialResult() {
  resultBox.innerHTML = `
    <span class="result-badge">RESULT</span>
    <h3 class="result-title">悩みに合わせたご提案を表示します</h3>
    <p class="result-desc">
      まずは左側の質問に答えると、ここに仮の分類結果とおすすめメニューが表示されます。
    </p>

    <div class="result-menu">
      <div class="result-menu-item">
        <h4>おすすめ例</h4>
        <p>90分 / 120分など、状態に応じた施術時間を表示する想定。</p>
      </div>
      <div class="result-menu-item">
        <h4>短時間メニュー</h4>
        <p>忙しい方向けに、15分 / 30分のリフレッシュ利用も併記する想定。</p>
      </div>
    </div>

    <div class="result-cta">
      <a href="reserve.html" class="btn btn-primary">この内容で予約する</a>
      <button class="btn btn-outline" id="chart-reset">最初からやり直す</button>
    </div>
  `;

  document.getElementById("chart-reset").addEventListener("click", resetChart);
}

function renderResult() {
  let badge = "RESULT";
  let title = "おすすめプラン";
  let desc = "";
  let menu1 = { title: "", desc: "" };
  let menu2 = { title: "", desc: "" };

  if (chartState.main === "pain" && chartState.detail === "acute") {
    badge = "MEDICAL CHECK";
    title = "急性の痛みが疑われる可能性があります";
    desc = "けがや急性の痛みが主因と思われる場合は、無理に施術を受けず、医療機関への相談を優先する想定です。";
    menu1 = {
      title: "ご案内",
      desc: "このケースでは予約導線より先に注意喚起を表示する設計が適しています。"
    };
    menu2 = {
      title: "補足",
      desc: "慢性的なこり・重だるさと区別するため、予約フォーム側にも確認項目を設けると運用しやすいです。"
    };
  } else if (chartState.main === "pain") {
    badge = "MUSCLE LOAD TYPE";
    title = "運動負荷・筋緊張タイプの可能性";
    desc = "首肩や腰まわりの筋緊張、姿勢負荷、蓄積疲労が中心のパターンを想定した仮表示です。";
    menu1 = {
      title: "おすすめ：90分 着衣メニュー",
      desc: "上半身または全身をバランスよく整えたい方向け。"
    };
    menu2 = {
      title: "忙しい方向け：30分 クイック",
      desc: "仕事の合間に首肩中心でリフレッシュしたい場合の仮提案。"
    };
  } else if (chartState.main === "eye") {
    badge = "EYE / DESKWORK TYPE";
    title = "眼精疲労・デスクワーク負荷タイプの可能性";
    desc = "画面作業由来の首肩の緊張や、頭まわりの重さを伴うパターンを想定した仮表示です。";
    menu1 = {
      title: "おすすめ：60分〜90分 ヘッド＋上半身",
      desc: "目・頭・首肩の疲れを中心に整える利用イメージ。"
    };
    menu2 = {
      title: "忙しい方向け：15分 / 30分",
      desc: "短時間で頭・首肩を切り替えたい場合の仮提案。"
    };
  } else if (chartState.main === "stress") {
    badge = "AUTONOMIC TYPE";
    title = "自律神経・ストレスタイプの可能性";
    desc = "睡眠の質、だるさ、気分の切り替わりにくさなど、全身的な疲労が背景にあるパターンを想定した仮表示です。";
    menu1 = {
      title: "おすすめ：120分 アロマ",
      desc: "呼吸が浅い、全身が休まらない感覚がある方に向けた長め利用の仮提案。"
    };
    menu2 = {
      title: "継続候補：月額プラン",
      desc: "短期改善より、定期的に整える利用導線を見せる想定。"
    };
  }

  resultBox.innerHTML = `
    <span class="result-badge">${badge}</span>
    <h3 class="result-title">${title}</h3>
    <p class="result-desc">${desc}</p>

    <div class="result-menu">
      <div class="result-menu-item">
        <h4>${menu1.title}</h4>
        <p>${menu1.desc}</p>
      </div>
      <div class="result-menu-item">
        <h4>${menu2.title}</h4>
        <p>${menu2.desc}</p>
      </div>
    </div>

    <div class="result-cta">
      <a href="reserve.html" class="btn btn-primary">この内容で予約する</a>
      <button class="btn btn-outline" id="chart-reset">最初からやり直す</button>
    </div>
  `;

  document.getElementById("chart-reset").addEventListener("click", resetChart);
}

function resetChart() {
  chartState.main = null;
  chartState.duration = null;
  chartState.detail = null;
  chartState.history = [1];
  showStep(1);
  renderInitialResult();
}

document.addEventListener("click", (e) => {
  const answerBtn = e.target.closest(".chart-option");
  if (!answerBtn) return;

  const next = answerBtn.dataset.next;
  const final = answerBtn.dataset.final;

  if (next) {
    const currentStep = document.querySelector(".chart-step.is-active");
    const stepNum = Number(currentStep.dataset.step);

    if (stepNum === 1) chartState.main = answerBtn.dataset.answer;
    if (stepNum === 2) chartState.duration = answerBtn.dataset.answer;

    if (Number(next) === 3) {
      renderStep3();
    }

    chartState.history.push(Number(next));
    showStep(Number(next));
  }

  if (final) {
    chartState.detail = final;
    renderResult();
  }
});

document.querySelectorAll(".chart-back").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (chartState.history.length > 1) {
      chartState.history.pop();
      const prev = chartState.history[chartState.history.length - 1];
      showStep(prev);
    }
  });
});

renderInitialResult();

// ── menu & price セクション動的描画 ──────────────────────────
const API_BASE = 'http://localhost:8000/api';

function formatPrice(price) {
  return '¥' + price.toLocaleString();
}

function buildMenuTable(groups) {
  const rows = [];

  groups.forEach((group) => {
    group.plans.forEach((plan, i) => {
      const isFirst = i === 0;
      const rowspan = group.plans.length;
      const typeCell = isFirst
        ? `<td class="course-cell" rowspan="${rowspan}">${group.treatment_type_label}</td>`
        : '';
      const star = plan.is_recommended ? '<span class="recommend">⭐</span>' : '';

      rows.push(`
        <tr>
          ${typeCell}
          <td>${plan.plan_name}</td>
          <td>${plan.duration_minute}分</td>
          <td>${formatPrice(plan.normal_price)}</td>
          <td>${formatPrice(plan.first_visit_price)}</td>
          <td>${formatPrice(plan.subscriber_price)}</td>
          <td class="recommend">${star}</td>
        </tr>
      `);
    });
  });

  return `
    <article class="price-block">
      <div class="price-block__body">
        <div class="price-table-wrap">
          <table class="price-table">
            <thead>
              <tr>
                <th>施術種別</th>
                <th>メニュー</th>
                <th>時間</th>
                <th>通常価格</th>
                <th>初回価格</th>
                <th>会員価格</th>
                <th>おすすめ</th>
              </tr>
            </thead>
            <tbody>${rows.join('')}</tbody>
          </table>
        </div>
      </div>
    </article>
  `;
}

function buildSubscriptionTable(plans) {
  if (!plans || plans.length === 0) {
    return `
      <article class="price-block subscription-block">
        <div class="price-block__head">
          <h3>サブスクプラン</h3>
        </div>
        <div class="price-block__body">
          <p class="price-loading">現在表示できるサブスクプランがありません。</p>
        </div>
      </article>
    `;
  }

  const rows = plans.map((plan) => `
    <tr>
      <td>${plan.subscription_plan_name}</td>
      <td>${formatPrice(plan.monthly_fee)}</td>
      <td>${plan.monthly_time_limit_minute}分</td>
      <td>${Math.floor(plan.monthly_time_limit_minute / 30)}回目安</td>
    </tr>
  `);

  return `
    <article class="price-block subscription-block">
      <div class="price-block__head">
        <h3>サブスクプラン</h3>
      </div>
      <div class="price-block__body">
        <div class="price-table-wrap">
          <table class="price-table">
            <thead>
              <tr>
                <th>プラン名</th>
                <th>月額</th>
                <th>月間利用上限</th>
                <th>利用目安</th>
              </tr>
            </thead>
            <tbody>${rows.join('')}</tbody>
          </table>
        </div>
        <div class="subscription-link-wrap">
          <a href="subscription.html" class="btn btn-secondary">サブスクプランの詳細を見る</a>
        </div>
      </div>
    </article>
  `;
}

async function loadMenuPriceSection() {
  const container = document.getElementById('menu-price-section');
  if (!container) return;

  try {
    const [planRes, subRes] = await Promise.all([
      fetch(`${API_BASE}/masters/plans/`),
      fetch(`${API_BASE}/masters/subscription-plans/`),
    ]);

    if (!planRes.ok) throw new Error(`plan HTTP ${planRes.status}`);
    if (!subRes.ok) throw new Error(`subscription HTTP ${subRes.status}`);

    const planData = await planRes.json();
    const subData = await subRes.json();

    if (!planData.groups || planData.groups.length === 0) {
      container.innerHTML = '<p class="price-loading">現在表示できるメニューがありません。</p>';
      return;
    }

    container.innerHTML = `${buildMenuTable(planData.groups)}${buildSubscriptionTable(subData.plans || [])}`;
  } catch (e) {
    console.warn('メニュー取得に失敗しました:', e);
    container.innerHTML = '<p class="price-loading">メニュー情報を取得できませんでした。</p>';
  }
}

loadMenuPriceSection();