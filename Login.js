(function () {
  'use strict';

  const API_ORIGIN = window.KPOST_API_BASE_URL || 'https://internal-api-pilot-417010098988.us-east1.run.app';
  const LOGIN_PATH = window.KPOST_LOGIN_PATH || '/api/Internal/Account/login';
  const LOGIN_ENDPOINT = `${API_ORIGIN}${LOGIN_PATH}`;
  const ADMIN_HOME_URL = window.KPOST_ADMIN_HOME || 'Awarnessprogram.html';
  const LANG_STORAGE_KEY = 'kpost_awareness_lang';

  let currentLang = 'en';

  const I18N = {
    en: {
      'brand.title': 'KPOST Security Awareness Portal',
      'brand.sub': 'ISO Compliance & Information Security Governance',
      'login.heading': 'Administrator Sign In',
      'login.subheading': 'Sign in with your KPOST internal credentials to manage awareness programs, quizzes, and employee assignments.',
      'login.userLabel': 'Username or Email',
      'login.userPlaceholder': 'e.g., sec_admin@kpost.internal or admin',
      'login.passLabel': 'Password',
      'login.passPlaceholder': 'Enter your password',
      'login.showPass': 'Show',
      'login.hidePass': 'Hide',
      'login.remember': 'Keep session active on this browser',
      'login.submitBtn': 'Sign In to Admin Console',
      'login.signingIn': 'Authenticating...',
      'login.footerNote': '🔒 Authenticated HTTPS API Gateway • Zero Direct Database Access',
      'err.userReq': 'Please enter your username or email address.',
      'err.passReq': 'Please enter your password.',
      'err.invalidCreds': 'Authentication failed. Please check your username and password.',
      'err.noToken': 'Login succeeded, but no access token was returned by the server.',
      'err.network': 'Unable to reach authentication server. Please verify network connection and try again.'
    },
    ar: {
      'brand.title': 'بوابة التوعية الأمنية KPOST',
      'brand.sub': 'الامتثال لمعايير ISO وحوكمة أمن المعلومات',
      'login.heading': 'تسجيل دخول المسؤول',
      'login.subheading': 'سجّل الدخول باستخدام بيانات اعتماد KPOST الداخلية لإدارة برامج التوعية والاختبارات وتعيينات الموظفين.',
      'login.userLabel': 'اسم المستخدم أو البريد الإلكتروني',
      'login.userPlaceholder': 'مثال: sec_admin@kpost.internal',
      'login.passLabel': 'كلمة المرور',
      'login.passPlaceholder': 'أدخل كلمة المرور',
      'login.showPass': 'إظهار',
      'login.hidePass': 'إخفاء',
      'login.remember': 'إبقاء الجلسة نشطة في هذا المتصفح',
      'login.submitBtn': 'تسجيل الدخول إلى لوحة الإدارة',
      'login.signingIn': 'جارٍ التحقق...',
      'login.footerNote': '🔒 بوابة API مصادق عليها عبر HTTPS • بدون وصول مباشر لقاعدة البيانات',
      'err.userReq': 'يرجى إدخال اسم المستخدم أو البريد الإلكتروني.',
      'err.passReq': 'يرجى إدخال كلمة المرور.',
      'err.invalidCreds': 'فشلت المصادقة. يرجى التحقق من اسم المستخدم وكلمة المرور.',
      'err.noToken': 'تم تسجيل الدخول، ولكن الخادم لم يُرجع رمز وصول صالحًا.',
      'err.network': 'تعذر الاتصال بخادم المصادقة. يرجى التحقق من الشبكة والمحاولة مرة أخرى.'
    }
  };

  function t(key) {
    const dict = I18N[currentLang] || I18N.en;
    return dict[key] || I18N.en[key] || key;
  }

  function applyLanguage(lang) {
    currentLang = lang === 'ar' ? 'ar' : 'en';
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';

    try {
      localStorage.setItem(LANG_STORAGE_KEY, currentLang);
    } catch (_) {
      // Ignore storage errors
    }

    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      const active = btn.dataset.lang === currentLang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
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

  // Extract JWT / Access Token regardless of backend response casing
  function extractAuthToken(data) {
    if (!data) return '';
    if (typeof data === 'string') return data.trim();

    const directCandidates = [
      data.accessToken,
      data.access_token,
      data.token,
      data.jwt,
      data.jwtToken,
      data.idToken,
      data.data?.accessToken,
      data.data?.access_token,
      data.data?.token,
      data.result?.accessToken,
      data.result?.token
    ];

    for (const val of directCandidates) {
      if (typeof val === 'string' && val.trim() && val !== 'undefined' && val !== 'null') {
        return val.trim();
      }
    }
    return '';
  }

  function extractUserEmail(data, fallbackUsername) {
    const candidates = [
      data?.email,
      data?.userName,
      data?.username,
      data?.user?.email,
      data?.data?.email,
      data?.result?.email,
      fallbackUsername
    ];
    for (const val of candidates) {
      if (typeof val === 'string' && val.trim()) {
        return val.trim();
      }
    }
    return fallbackUsername;
  }

  function saveSession(token, userEmail, remember) {
    try {
      const storage = remember ? localStorage : sessionStorage;
      const otherStorage = remember ? sessionStorage : localStorage;

      ['accessToken', 'kpost_token', 'token', 'jwt', 'kpost_user_email'].forEach((k) => {
        otherStorage.removeItem(k);
      });

      storage.setItem('accessToken', token);
      storage.setItem('kpost_token', token);
      if (userEmail) {
        storage.setItem('kpost_user_email', userEmail);
      }
    } catch (_) {
      // Ignore storage restrictions
    }
  }

  // Redirect immediately if already logged in with a valid token
  function checkExistingSession() {
    try {
      const existing =
        localStorage.getItem('accessToken') ||
        sessionStorage.getItem('accessToken') ||
        localStorage.getItem('kpost_token') ||
        sessionStorage.getItem('kpost_token');
      if (existing && existing !== 'undefined' && existing !== 'null' && existing.trim()) {
        window.location.href = ADMIN_HOME_URL;
      }
    } catch (_) {
      // Ignore storage errors
    }
  }

  // UI Event Bindings
  const loginForm = document.getElementById('login-form');
  const usernameInput = document.getElementById('login-username');
  const passwordInput = document.getElementById('login-password');
  const rememberCheckbox = document.getElementById('login-remember');
  const togglePassBtn = document.getElementById('btn-toggle-pass');
  const submitBtn = document.getElementById('btn-login-submit');
  const alertBox = document.getElementById('login-alert');
  const errUsername = document.getElementById('err-username');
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
    errUsername.textContent = '';
    errPassword.textContent = '';

    const username = (usernameInput.value || '').trim();
    const password = passwordInput.value || '';
    const remember = rememberCheckbox.checked;

    let hasError = false;
    if (!username) {
      errUsername.textContent = t('err.userReq');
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
      // Supports common .NET Account/login DTO field names (userName / email / password)
      const requestBody = {
        userName: username,
        email: username,
        password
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

      const token = extractAuthToken(data);
      if (!token) {
        alertBox.textContent = t('err.noToken');
        alertBox.style.display = 'block';
        return;
      }

      const resolvedEmail = extractUserEmail(data, username);
      saveSession(token, resolvedEmail, remember);
      window.location.href = ADMIN_HOME_URL;
    } catch (_) {
      alertBox.textContent = t('err.network');
      alertBox.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t('login.submitBtn');
    }
  });

  // Bootstrap
  let initialLang = 'en';
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') initialLang = saved;
  } catch (_) {
    // Ignore storage errors
  }

  applyLanguage(initialLang);
  checkExistingSession();
})();