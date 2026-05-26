'use strict';

const API_BASE = 'http://localhost:8000/api';

// ── パスワード表示トグル ──────────────────────────────
const ICON_SHOW = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const ICON_HIDE = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

document.querySelectorAll('.toggle-pw').forEach((btn) => {
  btn.innerHTML = ICON_SHOW;
  btn.addEventListener('click', () => {
    const input = btn.previousElementSibling;
    if (input.type === 'password') {
      input.type = 'text';
      btn.innerHTML = ICON_HIDE;
    } else {
      input.type = 'password';
      btn.innerHTML = ICON_SHOW;
    }
  });
});

// ── ユーティリティ ────────────────────────────────────
function showAlert(el, message, type = 'error') {
  el.textContent = message;
  el.className = `form-alert is-${type}`;
  el.hidden = false;
}

function clearAlert(el) {
  el.hidden = true;
  el.textContent = '';
}

function setFieldError(inputEl, errorEl, message) {
  if (message) {
    inputEl.classList.add('is-error');
    errorEl.textContent = message;
  } else {
    inputEl.classList.remove('is-error');
    errorEl.textContent = '';
  }
}

// ── ログイン ──────────────────────────────────────────
const loginForm = document.getElementById('login-form');

if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alert = document.getElementById('login-alert');
    const btn = document.getElementById('login-btn');
    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');

    clearAlert(alert);
    setFieldError(emailInput, document.getElementById('email-error'), '');
    setFieldError(passwordInput, document.getElementById('password-error'), '');

    let hasError = false;
    if (!emailInput.value) {
      setFieldError(emailInput, document.getElementById('email-error'), 'メールアドレスを入力してください');
      hasError = true;
    }
    if (!passwordInput.value) {
      setFieldError(passwordInput, document.getElementById('password-error'), 'パスワードを入力してください');
      hasError = true;
    }
    if (hasError) return;

    btn.disabled = true;
    btn.textContent = '確認中...';

    try {
      const res = await fetch(`${API_BASE}/auth/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          login_email: emailInput.value,
          password: passwordInput.value,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        showAlert(alert, data.error || 'ログインに失敗しました', 'error');
        return;
      }

      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('customer_name', data.name || '');
      window.location.href = 'mypage.html';

    } catch {
      showAlert(alert, 'サーバーに接続できませんでした。Djangoサーバーが起動しているか確認してください。', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'ログイン';
    }
  });
}

// ── サインアップ ──────────────────────────────────────
const signupForm = document.getElementById('signup-form');
if (signupForm) {
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alert = document.getElementById('signup-alert');
    const btn = document.getElementById('signup-btn');

    const lastNameInput = document.getElementById('last-name');
    const firstNameInput = document.getElementById('first-name');
    const emailInput = document.getElementById('signup-email');
    const phoneInput = document.getElementById('signup-phone');
    const passwordInput = document.getElementById('signup-password');
    const confirmInput = document.getElementById('signup-password-confirm');

    // クリア
    clearAlert(alert);
    [
      [lastNameInput, 'last-name-error'],
      [firstNameInput, 'first-name-error'],
      [emailInput, 'signup-email-error'],
      [phoneInput, 'signup-phone-error'],
      [passwordInput, 'signup-password-error'],
      [confirmInput, 'signup-password-confirm-error'],
    ].forEach(([el, id]) => setFieldError(el, document.getElementById(id), ''));

    // バリデーション
    let hasError = false;
    if (!lastNameInput.value.trim()) {
      setFieldError(lastNameInput, document.getElementById('last-name-error'), '姓を入力してください');
      hasError = true;
    }
    if (!firstNameInput.value.trim()) {
      setFieldError(firstNameInput, document.getElementById('first-name-error'), '名を入力してください');
      hasError = true;
    }
    if (!emailInput.value) {
      setFieldError(emailInput, document.getElementById('signup-email-error'), 'メールアドレスを入力してください');
      hasError = true;
    }
    if (!phoneInput.value.trim()) {
      setFieldError(phoneInput, document.getElementById('signup-phone-error'), '電話番号を入力してください');
      hasError = true;
    } else if (!/^\+?[0-9\-]{7,20}$/.test(phoneInput.value.trim())) {
      setFieldError(phoneInput, document.getElementById('signup-phone-error'), '電話番号の形式が正しくありません');
      hasError = true;
    }
    if (passwordInput.value.length < 8) {
      setFieldError(passwordInput, document.getElementById('signup-password-error'), '8文字以上で入力してください');
      hasError = true;
    }
    if (passwordInput.value !== confirmInput.value) {
      setFieldError(confirmInput, document.getElementById('signup-password-confirm-error'), 'パスワードが一致しません');
      hasError = true;
    }
    if (hasError) return;

    btn.disabled = true;
    btn.textContent = '登録中...';

    try {
      const res = await fetch(`${API_BASE}/auth/signup/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          last_name: lastNameInput.value.trim(),
          first_name: firstNameInput.value.trim(),
          login_email: emailInput.value,
          phone_number: phoneInput.value.trim(),
          password: passwordInput.value,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        showAlert(alert, data.error || '登録に失敗しました', 'error');
        return;
      }

      // 確認メール送信済み → verify-email.html へリダイレクト
      window.location.href = `verify-email.html?email=${encodeURIComponent(emailInput.value)}`;
    } catch {
      showAlert(alert, 'サーバーに接続できませんでした。しばらくしてから再度お試しください。', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '登録する';
    }
  });
}
