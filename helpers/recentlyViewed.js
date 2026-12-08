import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { login } from './auth.js';

const HISTORY_PATH = '/api/v1/recently-viewed';
const ADVERTISEMENT_PATH = '/api/v1/advertisement';
const PHOTO_PATH = fileURLToPath(new URL('../assets/test-photo.png', import.meta.url));

function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

async function fail(response, action) {
  throw new Error(`${action}: код ${response.status()}, тело ${await response.text()}`);
}

// История просмотров хранится на сервере, поэтому подготовка и уборка данных
// идут через API: ручные клики в подготовке сделали бы проверку очистки
// проверкой самой себя.
export async function clearHistory(request, credentials) {
  const { token } = await login(request, credentials);
  const response = await request.delete(HISTORY_PATH, { headers: authHeader(token) });
  if (response.status() !== 204) await fail(response, 'Не удалось очистить историю просмотров');
}

// Объявление для сценария создаём сами: чужие объявления на стенде удаляют
// другие тесты и ручные проверки, и тогда просмотр не записывается.
export async function createAdvertisement(request, credentials, overrides = {}) {
  const { token } = await login(request, credentials);
  const fields = {
    title: `Автотест история ${Date.now()}`,
    description: 'Объявление для проверки истории просмотров',
    price: '4321',
    ...overrides,
  };

  const response = await request.post(ADVERTISEMENT_PATH, {
    headers: authHeader(token),
    multipart: {
      ...fields,
      photos: {
        name: 'test-photo.png',
        mimeType: 'image/png',
        buffer: readFileSync(PHOTO_PATH),
      },
    },
  });

  if (response.status() !== 201) await fail(response, 'Не удалось создать объявление');
  return response.json();
}

export async function deleteAdvertisement(request, credentials, advertisementId) {
  const { token } = await login(request, credentials);
  const response = await request.delete(`${ADVERTISEMENT_PATH}?id=${advertisementId}`, {
    headers: authHeader(token),
  });
  if (response.status() !== 204) await fail(response, 'Не удалось удалить объявление');
}
