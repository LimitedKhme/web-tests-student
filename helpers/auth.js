import { baseURL } from '../configs/environment.js';

export async function login(credentials) {
  // Пароль не должен сохраняться в сетевом trace Playwright.
  const response = await fetch(new URL('/api/v1/auth/login', baseURL), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Ошибка входа. HTTP ${response.status}`);
  return response.json();
}

export async function applyAuthToLocalStorage(page, { user, token }) {
  await page.addInitScript(({ origin, user, token }) => {
    if (location.origin !== origin) return;
    const state = JSON.stringify({ state: { user, token }, version: 0 });
    localStorage.setItem('auth-storage', state);
    localStorage.setItem('auth_user', JSON.stringify(user));
    localStorage.setItem('auth_token', token);
  }, { origin: new URL(baseURL).origin, user, token });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
}
