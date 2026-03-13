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

const calendarVisits = {
  13: { label: "来店", tag: "90分 / アロマ", id: "visit-20260413" },
  18: { label: "配信週", tag: "フォロー継続", id: "visit-20260413" },
  28: { label: "来店", tag: "60分 / 着衣", id: "visit-20260328" }
};

const calendarGrid = document.getElementById("calendar-grid");
const modal = document.getElementById("detail-modal");
const modalBadge = document.getElementById("modal-badge");
const modalTitle = document.getElementById("modal-title");
const modalLead = document.getElementById("modal-lead");
const modalInfo = document.getElementById("modal-info");
const closeModal = document.getElementById("close-modal");
const checkNote = document.getElementById("check-note");

function renderCalendar() {
  const firstDayOffset = 3;
  const totalDays = 30;

  for (let i = 0; i < firstDayOffset; i++) {
    const empty = document.createElement("div");
    empty.className = "calendar-day is-empty";
    calendarGrid.appendChild(empty);
  }

  for (let day = 1; day <= totalDays; day++) {
    const visit = calendarVisits[day];
    const el = document.createElement("button");
    el.type = "button";
    el.className = "calendar-day" + (visit ? " has-visit" : "");
    if (!visit) el.disabled = true;

    el.innerHTML = `
      <div class="calendar-num">${day}</div>
      ${visit ? `<span class="visit-dot">${visit.label}</span>` : ""}
      ${visit ? `<span class="visit-tag">${visit.tag}</span>` : ""}
    `;

    if (visit) {
      el.addEventListener("click", () => openDetail(visit.id, "visit"));
    }

    calendarGrid.appendChild(el);
  }
}

function openDetail(id, type) {
  const source = type === "visit" ? visitDetails[id] : followDetails[id];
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

  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
}

function closeDetail() {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
}

document.querySelectorAll(".visit-detail-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    openDetail(btn.dataset.visitId, "visit");
  });
});

document.querySelectorAll(".follow-detail-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    openDetail(btn.dataset.followId, "follow");
  });
});

closeModal.addEventListener("click", closeDetail);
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