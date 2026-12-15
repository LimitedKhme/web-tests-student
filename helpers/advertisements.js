import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { baseURL } from '../configs/environment.js';

const advertisementPath = '/api/v1/advertisement';
const cleanupTimeout = 5_000;
export const photoPath = fileURLToPath(new URL('../assets/test-photo.png', import.meta.url));

export function advertisementData(overrides = {}) {
  return {
    title: `Автотест ${randomUUID()}`,
    description: 'Проверка публикации объявления на учебном стенде.',
    price: 1234,
    quantity: 3,
    ...overrides,
  };
}

export function isAdvertisementCreation(request) {
  const url = new URL(request.url());
  return request.method() === 'POST'
    && url.origin === new URL(baseURL).origin
    && url.pathname === advertisementPath;
}

function authHeaders(token) {
  return { Authorization: `Bearer ${token}` };
}

async function advertisementRequest(send) {
  try {
    return await send();
  } catch (error) {
    // В многострочном журнале Playwright может оказаться Authorization.
    throw new Error(error.message.split('\n')[0]);
  }
}

function requireStatus(response, status, action) {
  if (response.status() !== status) {
    throw new Error(`${action}. Ожидался HTTP ${status}, получен HTTP ${response.status()}`);
  }
}

export async function createAdvertisement(request, token, { title, description, price, quantity }) {
  return advertisementRequest(() => request.post(advertisementPath, {
    headers: authHeaders(token),
    multipart: {
      title,
      description,
      price: String(price),
      quantity: String(quantity),
      photos: {
        name: 'test-photo.png',
        mimeType: 'image/png',
        buffer: readFileSync(photoPath),
      },
    },
  }));
}

export async function findOwnAdvertisements(request, token, title) {
  const matches = [];
  let cursor;

  do {
    const params = { search: title, limit: 50 };
    if (cursor) params.cursor = cursor;
    const response = await advertisementRequest(() => request.get('/api/v1/my/advertisements', {
      headers: authHeaders(token),
      params,
      timeout: cleanupTimeout,
    }));
    requireStatus(response, 200, 'Не удалось проверить список объявлений продавца');
    const { items, has_next, next_cursor } = await response.json();
    matches.push(...items.filter((item) => item.title === title));
    if (has_next && (!next_cursor || next_cursor === cursor)) {
      throw new Error('API не вернул следующий курсор списка объявлений продавца');
    }
    cursor = has_next ? next_cursor : undefined;
  } while (cursor);

  return matches;
}

export async function deleteOwnAdvertisement(request, auth, id, title) {
  if (!id || !auth.user.id || !title) throw new Error('Недостаточно данных для безопасного удаления');
  try {
    await verifyAndDelete(request, auth, id, title);
  } catch (error) {
    if (!/ETIMEDOUT|ECONNRESET|socket hang up|Timeout \d+ms exceeded|Request timed out/i.test(error.message)) {
      throw error;
    }
    // Повторная проверка также обработает DELETE, который уже успел выполниться.
    await verifyAndDelete(request, auth, id, title);
  }
}

async function verifyAndDelete(request, { token, user }, id, title) {
  const options = { params: { id }, timeout: cleanupTimeout };
  const current = await advertisementRequest(() => request.get(advertisementPath, options));
  if (current.status() === 404) return;

  requireStatus(current, 200, `Не удалось проверить объявление ${id} перед удалением`);
  const advertisement = await current.json();
  if (advertisement.id !== id || advertisement.user_id !== user.id || advertisement.title !== title) {
    throw new Error(`Объявление ${id} не совпадает с данными, созданными этим тестом`);
  }

  const deletion = await advertisementRequest(() => request.delete(advertisementPath, {
    ...options,
    headers: authHeaders(token),
  }));
  requireStatus(deletion, 204, `Не удалось удалить объявление ${id}`);

  const afterDeletion = await advertisementRequest(() => request.get(advertisementPath, options));
  requireStatus(afterDeletion, 404, `Не удалось подтвердить удаление объявления ${id}`);
}
