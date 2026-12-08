import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

const envPath = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envPath)) loadEnvFile(envPath);

export const baseURL = process.env.BASE_URL ?? 'https://testboard.avito.com';
const url = new URL(baseURL);
if (!['http:', 'https:'].includes(url.protocol)) {
  throw new Error('BASE_URL должен использовать http или https');
}

export function loadCredentials() {
  const email = process.env.E2E_USER_EMAIL?.trim();
  const password = process.env.E2E_USER_PASSWORD;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
    throw new Error('Заполните E2E_USER_EMAIL и E2E_USER_PASSWORD учебного продавца в .env');
  }
  return { email, password };
}

// Отдельный учебный аккаунт для сценариев, которые меняют серверное состояние.
// История просмотров хранится на сервере, поэтому такие тесты не должны делить
// аккаунт с ручными проверками и с остальными наборами тестов.
export function loadSecondCredentials() {
  const email = process.env.E2E_SECOND_USER_EMAIL?.trim();
  const password = process.env.E2E_SECOND_USER_PASSWORD;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
    throw new Error('Заполните E2E_SECOND_USER_EMAIL и E2E_SECOND_USER_PASSWORD второго учебного аккаунта в .env');
  }
  return { email, password };
}