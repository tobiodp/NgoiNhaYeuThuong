import { API_ENDPOINTS, UI_LABELS } from './constants.js';
import { apiRequest, ensureCsrf, setCsrfToken } from './api.js';

const tabButtons = document.querySelectorAll('#unifiedAuthPanel .tab-btn');
const loginForm = document.getElementById('unifiedLoginForm');
const registerForm = document.getElementById('studentRegisterForm');
const loginStatus = document.getElementById('unifiedLoginStatus');
const regStatus = document.getElementById('stuRegStatus');

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    tabButtons.forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    const isLogin = btn.dataset.tab === 'login';
    loginForm?.classList.toggle('hidden', !isLogin);
    registerForm?.classList.toggle('hidden', isLogin);
  });
});

loginForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(loginForm).entries());
  loginStatus.className = 'muted';
  loginStatus.textContent = UI_LABELS.LOADING;

  try {
    const res = await apiRequest(API_ENDPOINTS.AUTH_LOGIN, {
      method: 'POST',
      body: JSON.stringify({
        username: data.username,
        password: data.password
      })
    });
    setCsrfToken(res.csrfToken);
    const target = res.redirectTo || (res.user?.role === 'student' ? '/student' : '/admin');
    window.location.href = target;
  } catch (err) {
    loginStatus.className = 'error';
    loginStatus.textContent = err.message;
  }
});

registerForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(registerForm).entries());
  regStatus.className = 'muted';
  regStatus.textContent = UI_LABELS.SENDING;

  try {
    const res = await apiRequest(API_ENDPOINTS.AUTH_REGISTER, {
      method: 'POST',
      body: JSON.stringify(data)
    });
    setCsrfToken(res.csrfToken);
    window.location.href = res.redirectTo || '/student';
  } catch (err) {
    regStatus.className = 'error';
    regStatus.textContent = err.message;
  }
});

ensureCsrf();
