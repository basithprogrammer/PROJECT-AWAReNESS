(function () {
  'use strict';

  const LOGIN_API = 'https://internal-api-pilot-417010098988.us-east1.run.app/api/Internal/Account/login';
  const DASHBOARD_URL = 'Awarnessprogram.html';

  const togglePassword = document.getElementById('togglePassword');
  const passwordInput = document.getElementById('password');
  const usernameInput = document.getElementById('username');
  const messageEl = document.getElementById('message');

  function isValidToken(val) {
    if (typeof val !== 'string') return false;
    const cleaned = val.trim();
    return Boolean(cleaned && cleaned !== 'undefined' && cleaned !== 'null');
  }

  function storeAuthTokens(data = {}) {
    const accessToken =
      data.accessToken ??
      data?.data?.accessToken ??
      data?.result?.accessToken ??
      data.token ??
      data?.data?.token ??
      '';

    const refreshToken =
      data.refreshToken ??
      data?.data?.refreshToken ??
      data?.result?.refreshToken ??
      '';

    if (isValidToken(accessToken)) {
      const cleanAccess = accessToken.trim();
      localStorage.setItem('accessToken', cleanAccess);
      localStorage.setItem('kpost_token', cleanAccess);
    } else {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('kpost_token');
    }

    if (isValidToken(refreshToken)) {
      localStorage.setItem('refreshToken', refreshToken.trim());
    } else {
      localStorage.removeItem('refreshToken');
    }

    return isValidToken(accessToken);
  }

  async function Submit(event) {
    if (event && typeof event.preventDefault === 'function') {
      event.preventDefault();
    }

    const username = usernameInput ? usernameInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value.trim() : '';

    if (!username || !password) {
      if (messageEl) messageEl.textContent = 'Enter username and password';
      return;
    }

    if (messageEl) messageEl.textContent = 'Signing in...';

    try {
      const response = await fetch(LOGIN_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userName: username,
          password: password
        })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (messageEl) {
          messageEl.textContent = data?.message || data?.title || 'Incorrect credentials';
        }
        return;
      }

      const hasToken = storeAuthTokens(data);
      if (!hasToken) {
        if (messageEl) {
          messageEl.textContent = 'Username or Password Incorrect';
        }
        return;
      }

      if (messageEl) messageEl.textContent = 'Login successful. Redirecting...';
      window.location.href = DASHBOARD_URL;
    } catch (error) {
      console.error('Login server error:', error);
      if (messageEl) messageEl.textContent = 'Server failed';
    }
  }

  window.Submit = Submit;

  if (togglePassword && passwordInput) {
    togglePassword.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      togglePassword.innerHTML = isPassword
        ? '<i class="fa-solid fa-eye-slash"></i>'
        : '<i class="fa-solid fa-eye"></i>';
    });
  }
})();