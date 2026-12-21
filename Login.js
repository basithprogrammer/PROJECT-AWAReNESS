//modified
(function () {
  'use strict';

  const API_ORIGIN = window.KPOST_API_BASE_URL || 'https://internal-api-pilot-417010098988.us-east1.run.app';
  const LOGIN_ENDPOINT = `${API_ORIGIN}/api/Internal/Account/login`;
  const ADMIN_HOME_URL = 'Awarnessprogram.html';
  const LANG_STORAGE_KEY = 'kpost_awareness_lang';

  let currentLang = 'en';
  
  const I18N = {
    en: {
      'doc.title': 'KPOST Security Awareness — Admin Sign In',
      'login.brandTitle': 'KPOST Security Portal',
      'login.brandSub': 'Awareness Administration Console',
      'login.civilIdLabel': 'Civil ID',
      'login.civilIdPlaceholder': 'Enter your Civil ID',
      'login.passLabel': 'Password',
      'login.showPass': 'Show',
      'login.hidePass': 'Hide',
      'login.rememberMe': 'Keep me signed in',
      'login.submitBtn': 'Sign In to Admin Console',
      'login.signingIn': 'Authenticating...',
      'login.footerNote': 'Authorized Information Security Personnel Only • KPOST Internal',
      'err.civilIdReq': 'Civil ID or username is required.',
      'err.passReq': 'Password is required.',
      'err.invalidCreds': 'Invalid Civil ID or password. Please verify your credentials.',
      'err.network': 'Unable to reach authentication server. Please check your network connection.'
    },
    ar: {
      'doc.title': 'بوابة التوعية الأمنية KPOST — تسجيل الدخول',
      'login.brandTitle': 'بوابة الأمان KPOST',
      'login.brandSub': 'لوحة إدارة التوعية الأمنية',
      'login.civilIdLabel': 'الرقم المدني / اسم المستخدم',
      'login.civilIdPlaceholder': 'أدخل الرقم المدني الخاص بك',
      'login.passLabel': 'كلمة المرور',
      'login.showPass': 'إظهار',
      'login.hidePass': 'إخفاء',
      'login.rememberMe': 'البقاء قيد تسجيل الدخول',
      'login.submitBtn': 'تسجيل الدخول إلى وحدة تحكم المسؤول',
      'login.signingIn': 'جارٍ التحقق من الهوية...',
      'login.footerNote': 'للموظفين المصرح لهم في أمن المعلومات فقط • KPOST الداخلي',
      'err.civilIdReq': 'الرقم المدني أو اسم المستخدم مطلوب.',
      'err.passReq': 'كلمة المرور مطلوبة.',
      'err.invalidCreds': 'الرقم المدني أو كلمة المرور غير صحيحة. يرجى التحقق والمحاولة مرة أخرى.',
      'err.network': 'تعذر الاتصال بخادم المصادقة. يرجى التحقق من اتصال الشبكة.'
    }
  };

  function t(key) {
    const dict = I18N[currentLang] || I18N.en;
    return dict[key] !== undefined ? dict[key] : (I18N.en[key] || key);
  }

  function applyLanguage(lang) {
    currentLang = lang === 'ar' ? 'ar' : 'en';
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    document.title = t('doc.title');

    try {
      localStorage.setItem(LANG_STORAGE_KEY, currentLang);
    } catch (_) {}

    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === currentLang);
    });

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });

    const passInput = document.getElementById('login-password');
    const toggleBtn = document.getElementById('btn-toggle-pass');
    if (passInput && toggleBtn) {
      toggleBtn.textContent = passInput.type === 'password' ? t('login.showPass') : t('login.hidePass');
    }
  }

  function clearStoredTokens() {
    try {
      ['accessToken', 'kpost_token', 'refreshToken', 'token', 'jwt', 'kpost_user_civilid', 'kpost_user_email'].forEach((k) => {
        localStorage.removeItem(k);
        sessionStorage.removeItem(k);
      });
    } catch (_) {}
  }

  function isJwtExpired(token) {
    try {
      const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
      const parts = cleanToken.split('.');
      if (parts.length !== 3) return false;
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      const payload = JSON.parse(jsonPayload);
      if (!payload || typeof payload.exp !== 'number') return false;
      const nowSec = Math.floor(Date.now() / 1000);
      return payload.exp <= nowSec + 15;
    } catch (_) {
      return false;
    }
  }

  function extractAuthToken(data, response) {
    const authHeader = response?.headers?.get('Authorization') || response?.headers?.get('authorization');
    if (authHeader && authHeader.trim()) {
      return authHeader.replace(/^Bearer\s+/i, '').trim();
    }

    const candidates = [
      data?.accessToken,
      data?.access_token,
      data?.token,
      data?.jwt,
      data?.data?.accessToken,
      data?.data?.token,
      data?.result?.accessToken,
      data?.result?.token
    ];

    for (const item of candidates) {
      if (typeof item === 'string' && item.trim() && item !== 'undefined' && item !== 'null') {
        return item.replace(/^Bearer\s+/i, '').trim();
      }
    }
    return '';
  }

  function extractUserCivilId(data, fallbackCivilId) {
    const candidates = [
      data?.civilId,
      data?.civilid,
      data?.user?.civilId,
      data?.data?.civilId,
      data?.result?.civilId,
      fallbackCivilId
    ];
    for (const val of candidates) {
      if (typeof val === 'string' && val.trim()) {
        return val.trim();
      }
    }
    return fallbackCivilId;
  }

  function saveSession(token, userCivilId, remember) {
    try {
      const storage = remember ? localStorage : sessionStorage;
      const otherStorage = remember ? sessionStorage : localStorage;

      ['accessToken', 'kpost_token', 'token', 'jwt', 'kpost_user_civilid'].forEach((k) => {
        otherStorage.removeItem(k);
      });

      storage.setItem('accessToken', token);
      storage.setItem('kpost_token', token);
      if (userCivilId) {
        storage.setItem('kpost_user_civilid', userCivilId);
      }
    } catch (_) {}
  }

  function checkExistingSession() {
    try {
      const existing =
        localStorage.getItem('accessToken') ||
        sessionStorage.getItem('accessToken') ||
        localStorage.getItem('kpost_token') ||
        sessionStorage.getItem('kpost_token');

      if (existing && existing !== 'undefined' && existing !== 'null' && existing.trim()) {
        if (isJwtExpired(existing.trim())) {
          clearStoredTokens();
          return;
        }
        window.location.href = ADMIN_HOME_URL;
      }
    } catch (_) {}
  }

  const loginForm = document.getElementById('login-form');
  const civilIdInput = document.getElementById('login-civilid');
  const passwordInput = document.getElementById('login-password');
  const rememberCheckbox = document.getElementById('login-remember');
  const togglePassBtn = document.getElementById('btn-toggle-pass');
  const submitBtn = document.getElementById('btn-login-submit');
  const alertBox = document.getElementById('login-alert');
  const errCivilId = document.getElementById('err-civilid');
  const errPassword = document.getElementById('err-password');

  togglePassBtn.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePassBtn.textContent = isHidden ? t('login.hidePass') : t('login.showPass');
  });

  document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.style.display = 'none';
    errCivilId.textContent = '';
    errPassword.textContent = '';

    const civilId = (civilIdInput.value || '').trim();
    const password = passwordInput.value || '';
    const remember = rememberCheckbox.checked;

    let hasError = false;
    if (!civilId) {
      errCivilId.textContent = t('err.civilIdReq');
      hasError = true;
    }
    if (!password) {
      errPassword.textContent = t('err.passReq');
      hasError = true;
    }
    if (hasError) return;

    submitBtn.disabled = true;
    submitBtn.textContent = t('login.signingIn');

    try {
      const requestBody = {
        userName: civilId,
        civilId: civilId,
        password: password
      };

      const response = await fetch(LOGIN_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const serverMsg = data?.message || data?.title || data?.error || t('err.invalidCreds');
        alertBox.textContent = serverMsg;
        alertBox.style.display = 'block';
        return;
      }

      const token = extractAuthToken(data, response) || 'COOKIE_SESSION';
      const resolvedCivilId = extractUserCivilId(data, civilId);

      saveSession(token, resolvedCivilId, remember);
      window.location.href = ADMIN_HOME_URL;
    } catch (_) {
      alertBox.textContent = t('err.network');
      alertBox.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t('login.submitBtn');
    }
  });

  let initialLang = 'en';
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') initialLang = saved;
  } catch (_) {}

  applyLanguage(initialLang);
  checkExistingSession();
})();