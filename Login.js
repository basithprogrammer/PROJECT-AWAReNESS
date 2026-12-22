// // (function () {
// //   'use strict';

// //   const API_ORIGIN = 'https://internal-api-pilot-417010098988.us-east1.run.app';
// //   const LOGIN_ENDPOINT = `${API_ORIGIN}/api/Internal/Account/login`;
// //   const ADMIN_HOME_URL = 'Awarnessprogram.html';
// //   const LANG_STORAGE_KEY = 'kpost_awareness_lang';

// //   let currentLang = 'en';

// //   const I18N = {
// //     en: {
// //       'doc.title': 'KPOST — Login',
// //       'login.title': 'LOGIN',
// //       'login.civilIdPlaceholder': 'Civil ID',
// //       'login.passPlaceholder': 'Enter Your Password',
// //       'login.rememberMe': 'Remember Me',
// //       'login.submitBtn': 'LOGIN',
// //       'login.signingIn': 'AUTHENTICATING...',
// //       'err.civilIdReq': 'Civil ID is required.',
// //       'err.passReq': 'Password is required.',
// //       'err.invalidCreds': 'Invalid Civil ID or password.',
// //       'err.network': 'Unable to reach server. Please check your connection.'
// //     },
// //     ar: {
// //       'doc.title': 'KPOST — تسجيل الدخول',
// //       'login.title': 'تسجيل الدخول',
// //       'login.civilIdPlaceholder': 'الرقم المدني',
// //       'login.passPlaceholder': 'أدخل كلمة المرور',
// //       'login.rememberMe': 'تذكرني',
// //       'login.submitBtn': 'دخول',
// //       'login.signingIn': 'جارٍ التحقق...',
// //       'err.civilIdReq': 'الرقم المدني مطلوب.',
// //       'err.passReq': 'كلمة المرور مطلوبة.',
// //       'err.invalidCreds': 'الرقم المدني أو كلمة المرور غير صحيحة.',
// //       'err.network': 'تعذر الاتصال بالخادم. يرجى التحقق من الشبكة.'
// //     }
// //   };

// //   function t(key) {
// //     const dict = I18N[currentLang] || I18N.en;
// //     return dict[key] !== undefined ? dict[key] : (I18N.en[key] || key);
// //   }

// //   function applyLanguage(lang) {
// //     currentLang = lang === 'ar' ? 'ar' : 'en';
// //     document.documentElement.lang = currentLang;
// //     document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
// //     document.title = t('doc.title');

// //     try {
// //       localStorage.setItem(LANG_STORAGE_KEY, currentLang);
// //     } catch (_) {}

// //     document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
// //       btn.classList.toggle('active', btn.dataset.lang === currentLang);
// //     });

// //     document.querySelectorAll('[data-i18n]').forEach((el) => {
// //       el.textContent = t(el.dataset.i18n);
// //     });

// //     document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
// //       el.placeholder = t(el.dataset.i18nPlaceholder);
// //     });
// //   }

// //   function clearStoredTokens() {
// //     try {
// //       ['accessToken', 'kpost_token', 'refreshToken', 'token', 'jwt', 'kpost_user_civilid', 'kpost_user_email'].forEach((k) => {
// //         localStorage.removeItem(k);
// //         sessionStorage.removeItem(k);
// //       });
// //     } catch (_) {}
// //   }

// //   function isJwtExpired(token) {
// //     try {
// //       const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
// //       const parts = cleanToken.split('.');
// //       if (parts.length !== 3) return false;
// //       const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
// //       const jsonPayload = decodeURIComponent(
// //         atob(base64)
// //           .split('')
// //           .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
// //           .join('')
// //       );
// //       const payload = JSON.parse(jsonPayload);
// //       if (!payload || typeof payload.exp !== 'number') return false;
// //       const nowSec = Math.floor(Date.now() / 1000);
// //       return payload.exp <= nowSec + 15;
// //     } catch (_) {
// //       return false;
// //     }
// //   }

// //   function extractAuthToken(data, response) {
// //     const authHeader = response?.headers?.get('Authorization') || response?.headers?.get('authorization');
// //     if (authHeader && authHeader.trim()) {
// //       return authHeader.replace(/^Bearer\s+/i, '').trim();
// //     }

// //     const candidates = [
// //       data?.accessToken,
// //       data?.access_token,
// //       data?.token,
// //       data?.jwt,
// //       data?.data?.accessToken,
// //       data?.data?.token,
// //       data?.result?.accessToken,
// //       data?.result?.token
// //     ];

// //     for (const item of candidates) {
// //       if (typeof item === 'string' && item.trim() && item !== 'undefined' && item !== 'null') {
// //         return item.replace(/^Bearer\s+/i, '').trim();
// //       }
// //     }
// //     return '';
// //   }

// //   function extractUserCivilId(data, fallbackCivilId) {
// //     const candidates = [
// //       data?.civilId,
// //       data?.civilid,
// //       data?.user?.civilId,
// //       data?.data?.civilId,
// //       data?.result?.civilId,
// //       fallbackCivilId
// //     ];
// //     for (const val of candidates) {
// //       if (typeof val === 'string' && val.trim()) {
// //         return val.trim();
// //       }
// //     }
// //     return fallbackCivilId;
// //   }

// //   function saveSession(token, userCivilId, remember) {
// //     try {
// //       const storage = remember ? localStorage : sessionStorage;
// //       const otherStorage = remember ? sessionStorage : localStorage;

// //       ['accessToken', 'kpost_token', 'token', 'jwt', 'kpost_user_civilid'].forEach((k) => {
// //         otherStorage.removeItem(k);
// //       });

// //       storage.setItem('accessToken', token);
// //       storage.setItem('kpost_token', token);
// //       if (userCivilId) {
// //         storage.setItem('kpost_user_civilid', userCivilId);
// //       }
// //     } catch (_) {}
// //   }

// //   function checkExistingSession() {
// //     try {
// //       const existing =
// //         localStorage.getItem('accessToken') ||
// //         sessionStorage.getItem('accessToken') ||
// //         localStorage.getItem('kpost_token') ||
// //         sessionStorage.getItem('kpost_token');

// //       if (existing && existing !== 'undefined' && existing !== 'null' && existing.trim()) {
// //         if (isJwtExpired(existing.trim())) {
// //           clearStoredTokens();
// //           return;
// //         }
// //         window.location.href = ADMIN_HOME_URL;
// //       }
// //     } catch (_) {}
// //   }

// //   const loginForm = document.getElementById('login-form');
// //   const civilIdInput = document.getElementById('login-civilid');
// //   const passwordInput = document.getElementById('login-password');
// //   const rememberCheckbox = document.getElementById('login-remember');
// //   const togglePassBtn = document.getElementById('btn-toggle-pass');
// //   const submitBtn = document.getElementById('btn-login-submit');
// //   const alertBox = document.getElementById('login-alert');
// //   const errCivilId = document.getElementById('err-civilid');
// //   const errPassword = document.getElementById('err-password');

// //   togglePassBtn.addEventListener('click', () => {
// //     const isHidden = passwordInput.type === 'password';
// //     passwordInput.type = isHidden ? 'text' : 'password';
// //     togglePassBtn.style.opacity = isHidden ? '0.65' : '1';
// //   });

// //   document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
// //     btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
// //   });

// //   loginForm.addEventListener('submit', async (e) => {
// //     e.preventDefault();
// //     alertBox.style.display = 'none';
// //     errCivilId.textContent = '';
// //     errPassword.textContent = '';

// //     const civilId = (civilIdInput.value || '').trim();
// //     const password = passwordInput.value || '';
// //     const remember = rememberCheckbox.checked;

// //     let hasError = false;
// //     if (!civilId) {
// //       errCivilId.textContent = t('err.civilIdReq');
// //       hasError = true;
// //     }
// //     if (!password) {
// //       errPassword.textContent = t('err.passReq');
// //       hasError = true;
// //     }
// //     if (hasError) return;

// //     submitBtn.disabled = true;
// //     submitBtn.textContent = t('login.signingIn');

// //     try {
// //       const response = await fetch(LOGIN_ENDPOINT, {
// //         method: 'POST',
// //         headers: { 'Content-Type': 'application/json' },
// //         body: JSON.stringify({
// //           userName: civilId,
// //           civilId: civilId,
// //           password: password
// //         })
// //       });

// //       const data = await response.json().catch(() => null);

// //       if (!response.ok) {
// //         alertBox.textContent = data?.message || data?.title || data?.error || t('err.invalidCreds');
// //         alertBox.style.display = 'block';
// //         return;
// //       }

// //       const token = extractAuthToken(data, response) || 'COOKIE_SESSION';
// //       const resolvedCivilId = extractUserCivilId(data, civilId);

// //       saveSession(token, resolvedCivilId, remember);
// //       window.location.href = ADMIN_HOME_URL;
// //     } catch (_) {
// //       alertBox.textContent = t('err.network');
// //       alertBox.style.display = 'block';
// //     } finally {
// //       submitBtn.disabled = false;
// //       submitBtn.textContent = t('login.submitBtn');
// //     }
// //   });

// //   let initialLang = 'en';
// //   try {
// //     const saved = localStorage.getItem(LANG_STORAGE_KEY);
// //     if (saved === 'ar' || saved === 'en') initialLang = saved;
// //   } catch (_) {}

// //   applyLanguage(initialLang);
// //   checkExistingSession();
// // })();
// (function () {
//   'use strict';

//   const API_ORIGIN = 'https://internal-api-pilot-417010098988.us-east1.run.app';
//   const LOGIN_ENDPOINT = `${API_ORIGIN}/api/Internal/Account/login`;
//   const ADMIN_HOME_URL = 'Awarnessprogram.html';
//   const LANG_STORAGE_KEY = 'kpost_awareness_lang';

//   let currentLang = 'en';

//   const I18N = {
//     en: {
//       'doc.title': 'KPOST — Login',
//       'login.title': 'LOGIN',
//       'login.civilIdPlaceholder': 'Civil ID',
//       'login.passPlaceholder': 'Enter Your Password',
//       'login.rememberMe': 'Remember Me',
//       'login.submitBtn': 'LOGIN',
//       'login.signingIn': 'AUTHENTICATING...',
//       'err.civilIdReq': 'Civil ID is required.',
//       'err.passReq': 'Password is required.',
//       'err.invalidCreds': 'Invalid Civil ID or password.',
//       'err.tokenMissing': 'Invalid credentials or authentication token missing from server.',
//       'err.network': 'Unable to reach server. Please check your connection.'
//     },
//     ar: {
//       'doc.title': 'KPOST — تسجيل الدخول',
//       'login.title': 'تسجيل الدخول',
//       'login.civilIdPlaceholder': 'الرقم المدني',
//       'login.passPlaceholder': 'أدخل كلمة المرور',
//       'login.rememberMe': 'تذكرني',
//       'login.submitBtn': 'دخول',
//       'login.signingIn': 'جارٍ التحقق...',
//       'err.civilIdReq': 'الرقم المدني مطلوب.',
//       'err.passReq': 'كلمة المرور مطلوبة.',
//       'err.invalidCreds': 'الرقم المدني أو كلمة المرور غير صحيحة.',
//       'err.tokenMissing': 'بيانات الدخول غير صالحة أو رمز المصادقة مفقود من الخادم.',
//       'err.network': 'تعذر الاتصال بالخادم. يرجى التحقق من الشبكة.'
//     }
//   };

//   function t(key) {
//     const dict = I18N[currentLang] || I18N.en;
//     return dict[key] !== undefined ? dict[key] : (I18N.en[key] || key);
//   }

//   function applyLanguage(lang) {
//     currentLang = lang === 'ar' ? 'ar' : 'en';
//     document.documentElement.lang = currentLang;
//     document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
//     document.title = t('doc.title');

//     try {
//       localStorage.setItem(LANG_STORAGE_KEY, currentLang);
//     } catch (_) {}

//     document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
//       btn.classList.toggle('active', btn.dataset.lang === currentLang);
//     });

//     document.querySelectorAll('[data-i18n]').forEach((el) => {
//       el.textContent = t(el.dataset.i18n);
//     });

//     document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
//       el.placeholder = t(el.dataset.i18nPlaceholder);
//     });
//   }

//   function clearStoredTokens() {
//     try {
//       ['accessToken', 'kpost_token', 'refreshToken', 'token', 'jwt', 'kpost_user_civilid', 'kpost_user_email'].forEach((k) => {
//         localStorage.removeItem(k);
//         sessionStorage.removeItem(k);
//       });
//     } catch (_) {}
//   }

//   function isJwtExpired(token) {
//     try {
//       const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
//       const parts = cleanToken.split('.');
//       if (parts.length !== 3) return false;
//       const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
//       const jsonPayload = decodeURIComponent(
//         atob(base64)
//           .split('')
//           .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
//           .join('')
//       );
//       const payload = JSON.parse(jsonPayload);
//       if (!payload || typeof payload.exp !== 'number') return false;
//       const nowSec = Math.floor(Date.now() / 1000);
//       return payload.exp <= nowSec + 15;
//     } catch (_) {
//       return false;
//     }
//   }

//   function extractAuthToken(data, response) {
//     const authHeader = response?.headers?.get('Authorization') || response?.headers?.get('authorization');
//     if (authHeader && authHeader.trim()) {
//       return authHeader.replace(/^Bearer\s+/i, '').trim();
//     }

//     const candidates = [
//       data?.accessToken,
//       data?.access_token,
//       data?.token,
//       data?.jwt,
//       data?.data?.accessToken,
//       data?.data?.token,
//       data?.result?.accessToken,
//       data?.result?.token
//     ];

//     for (const item of candidates) {
//       if (
//         typeof item === 'string' &&
//         item.trim() &&
//         item !== 'undefined' &&
//         item !== 'null' &&
//         item !== 'COOKIE_SESSION'
//       ) {
//         return item.replace(/^Bearer\s+/i, '').trim();
//       }
//     }
//     return '';
//   }

//   function extractUserCivilId(data, fallbackCivilId) {
//     const candidates = [
//       data?.civilId,
//       data?.civilid,
//       data?.user?.civilId,
//       data?.data?.civilId,
//       data?.result?.civilId,
//       fallbackCivilId
//     ];
//     for (const val of candidates) {
//       if (typeof val === 'string' && val.trim()) {
//         return val.trim();
//       }
//     }
//     return fallbackCivilId;
//   }

//   function extractUserEmail(data) {
//     const candidates = [
//       data?.email,
//       data?.user?.email,
//       data?.data?.email,
//       data?.result?.email
//     ];
//     for (const val of candidates) {
//       if (typeof val === 'string' && val.trim()) {
//         return val.trim();
//       }
//     }
//     return '';
//   }

//   function saveSession(token, userCivilId, userEmail, remember) {
//     try {
//       const storage = remember ? localStorage : sessionStorage;
//       const otherStorage = remember ? sessionStorage : localStorage;

//       ['accessToken', 'kpost_token', 'token', 'jwt', 'kpost_user_civilid', 'kpost_user_email'].forEach((k) => {
//         otherStorage.removeItem(k);
//       });

//       storage.setItem('accessToken', token);
//       storage.setItem('kpost_token', token);
//       if (userCivilId) {
//         storage.setItem('kpost_user_civilid', userCivilId);
//       }
//       if (userEmail) {
//         storage.setItem('kpost_user_email', userEmail);
//       }
//     } catch (_) {}
//   }

//   function checkExistingSession() {
//     try {
//       const existing =
//         localStorage.getItem('accessToken') ||
//         sessionStorage.getItem('accessToken') ||
//         localStorage.getItem('kpost_token') ||
//         sessionStorage.getItem('kpost_token');

//       if (
//         existing &&
//         existing !== 'undefined' &&
//         existing !== 'null' &&
//         existing !== 'COOKIE_SESSION' &&
//         existing.trim()
//       ) {
//         if (isJwtExpired(existing.trim())) {
//           clearStoredTokens();
//           return;
//         }
//         window.location.href = ADMIN_HOME_URL;
//       } else if (existing === 'COOKIE_SESSION') {
//         clearStoredTokens();
//       }
//     } catch (_) {}
//   }

//   const loginForm = document.getElementById('login-form');
//   const civilIdInput = document.getElementById('login-civilid');
//   const passwordInput = document.getElementById('login-password');
//   const rememberCheckbox = document.getElementById('login-remember');
//   const togglePassBtn = document.getElementById('btn-toggle-pass');
//   const submitBtn = document.getElementById('btn-login-submit');
//   const alertBox = document.getElementById('login-alert');
//   const errCivilId = document.getElementById('err-civilid');
//   const errPassword = document.getElementById('err-password');

//   togglePassBtn.addEventListener('click', () => {
//     const isHidden = passwordInput.type === 'password';
//     passwordInput.type = isHidden ? 'text' : 'password';
//     togglePassBtn.style.opacity = isHidden ? '0.65' : '1';
//   });

//   document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
//     btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
//   });

//   loginForm.addEventListener('submit', async (e) => {
//     e.preventDefault();
//     alertBox.style.display = 'none';
//     errCivilId.textContent = '';
//     errPassword.textContent = '';

//     const civilId = (civilIdInput.value || '').trim();
//     const password = passwordInput.value || '';
//     const remember = rememberCheckbox.checked;

//     let hasError = false;
//     if (!civilId) {
//       errCivilId.textContent = t('err.civilIdReq');
//       hasError = true;
//     }
//     if (!password) {
//       errPassword.textContent = t('err.passReq');
//       hasError = true;
//     }
//     if (hasError) return;

//     submitBtn.disabled = true;
//     submitBtn.textContent = t('login.signingIn');

//     try {
//       const response = await fetch(LOGIN_ENDPOINT, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           userName: civilId,
//           civilId: civilId,
//           password: password
//         })
//       });

//       const data = await response.json().catch(() => null);

//       if (!response.ok) {
//         alertBox.textContent = data?.message || data?.title || data?.error || t('err.invalidCreds');
//         alertBox.style.display = 'block';
//         return;
//       }

//       // Fix: Require real auth token, block COOKIE_SESSION placeholder bypass
//       const token = extractAuthToken(data, response);
//       if (!token) {
//         alertBox.textContent = data?.message || data?.error || t('err.tokenMissing');
//         alertBox.style.display = 'block';
//         return;
//       }

//       const resolvedCivilId = extractUserCivilId(data, civilId);
//       const resolvedEmail = extractUserEmail(data);

//       saveSession(token, resolvedCivilId, resolvedEmail, remember);
//       window.location.href = ADMIN_HOME_URL;
//     } catch (_) {
//       alertBox.textContent = t('err.network');
//       alertBox.style.display = 'block';
//     } finally {
//       submitBtn.disabled = false;
//       submitBtn.textContent = t('login.submitBtn');
//     }
//   });

//   let initialLang = 'en';
//   try {
//     const saved = localStorage.getItem(LANG_STORAGE_KEY);
//     if (saved === 'ar' || saved === 'en') initialLang = saved;
//   } catch (_) {}

//   applyLanguage(initialLang);
//   checkExistingSession();
// })();
(function () {
  'use strict';

  const API_ORIGIN = 'https://internal-api-pilot-417010098988.us-east1.run.app';
  const LOGIN_ENDPOINT = `${API_ORIGIN}/api/Internal/Account/login`;
  const ADMIN_HOME_URL = 'Awarnessprogram.html';
  const LANG_STORAGE_KEY = 'kpost_awareness_lang';

  let currentLang = 'en';

  const I18N = {
    en: {
      'doc.title': 'KPOST — Login',
      'login.title': 'LOGIN',
      'login.civilIdPlaceholder': 'Civil ID',
      'login.passPlaceholder': 'Enter Your Password',
      'login.rememberMe': 'Remember Me',
      'login.submitBtn': 'LOGIN',
      'login.signingIn': 'AUTHENTICATING...',
      'err.civilIdReq': 'Civil ID is required.',
      'err.passReq': 'Password is required.',
      'err.invalidCreds': 'Invalid Civil ID or password.',
      'err.tokenMissing': 'Invalid credentials or authentication token missing from server.',
      'err.network': 'Unable to reach server. Please check your connection.'
    },
    ar: {
      'doc.title': 'KPOST — تسجيل الدخول',
      'login.title': 'تسجيل الدخول',
      'login.civilIdPlaceholder': 'الرقم المدني',
      'login.passPlaceholder': 'أدخل كلمة المرور',
      'login.rememberMe': 'تذكرني',
      'login.submitBtn': 'دخول',
      'login.signingIn': 'جارٍ التحقق...',
      'err.civilIdReq': 'الرقم المدني مطلوب.',
      'err.passReq': 'كلمة المرور مطلوبة.',
      'err.invalidCreds': 'الرقم المدني أو كلمة المرور غير صحيحة.',
      'err.tokenMissing': 'بيانات الدخول غير صالحة أو رمز المصادقة مفقود من الخادم.',
      'err.network': 'تعذر الاتصال بالخادم. يرجى التحقق من الشبكة.'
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
      if (
        typeof item === 'string' &&
        item.trim() &&
        item !== 'undefined' &&
        item !== 'null' &&
        item !== 'COOKIE_SESSION'
      ) {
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

  function extractUserEmail(data) {
    const candidates = [
      data?.email,
      data?.user?.email,
      data?.data?.email,
      data?.result?.email
    ];
    for (const val of candidates) {
      if (typeof val === 'string' && val.trim()) {
        return val.trim();
      }
    }
    return '';
  }

  function saveSession(token, userCivilId, userEmail, remember) {
    try {
      const storage = remember ? localStorage : sessionStorage;
      const otherStorage = remember ? sessionStorage : localStorage;

      ['accessToken', 'kpost_token', 'token', 'jwt', 'kpost_user_civilid', 'kpost_user_email'].forEach((k) => {
        otherStorage.removeItem(k);
      });

      storage.setItem('accessToken', token);
      storage.setItem('kpost_token', token);
      if (userCivilId) {
        storage.setItem('kpost_user_civilid', userCivilId);
      }
      if (userEmail) {
        storage.setItem('kpost_user_email', userEmail);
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

      if (
        existing &&
        existing !== 'undefined' &&
        existing !== 'null' &&
        existing !== 'COOKIE_SESSION' &&
        existing.trim()
      ) {
        if (isJwtExpired(existing.trim())) {
          clearStoredTokens();
          return;
        }
        window.location.href = ADMIN_HOME_URL;
      } else if (existing === 'COOKIE_SESSION') {
        clearStoredTokens();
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
    togglePassBtn.style.opacity = isHidden ? '0.65' : '1';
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
      const response = await fetch(LOGIN_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userName: civilId,
          civilId: civilId,
          password: password
        })
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        alertBox.textContent = data?.message || data?.title || data?.error || t('err.invalidCreds');
        alertBox.style.display = 'block';
        return;
      }

      const token = extractAuthToken(data, response);
      if (!token) {
        alertBox.textContent = data?.message || data?.error || t('err.tokenMissing');
        alertBox.style.display = 'block';
        return;
      }

      const resolvedCivilId = extractUserCivilId(data, civilId);
      const resolvedEmail = extractUserEmail(data);

      saveSession(token, resolvedCivilId, resolvedEmail, remember);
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