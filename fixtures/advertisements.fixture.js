import { test as base, expect } from './auth.fixture.js';
import {
  createAdvertisement,
  deleteOwnAdvertisement,
  findOwnAdvertisements,
  isAdvertisementCreation,
} from '../helpers/advertisements.js';

async function saveCreated(record, response, testInfo) {
  if (!response) throw new Error('Ответ на публикацию не получен');
  record.status = response.status();
  if (record.status !== 201) {
    throw new Error(`Ожидался HTTP 201 при публикации, получен HTTP ${record.status}`);
  }

  const advertisement = await response.json();
  if (typeof advertisement.id !== 'string' || !advertisement.id || advertisement.title !== record.title) {
    throw new Error('Ответ публикации не содержит ID или содержит другое название');
  }
  record.id = advertisement.id;
  await testInfo.attach('Созданное объявление', { body: record.id, contentType: 'text/plain' });
  return advertisement;
}

async function recoverId(request, token, title) {
  // При потере ответа запись может появиться в списке продавца чуть позже.
  let matches;
  await expect.poll(async () => {
    matches = await findOwnAdvertisements(request, token, title);
    return matches.length;
  }, {
    timeout: 5_000,
    message: `Не удалось однозначно восстановить ID по названию «${title}»`,
  }).toBe(1);
  return matches[0].id;
}

export const test = base.extend({
  advertisements: async ({ request, sellerAuth, page }, use, testInfo) => {
    const records = [];
    const publications = [];
    let formTitle;
    let publicationExpected = false;

    function onRequest(browserRequest) {
      if (!isAdvertisementCreation(browserRequest)) return;
      const record = { title: formTitle, browserRequest };
      publications.push(record);
      records.push(record);
    }

    try {
      await use({
        async create(data) {
          // Запоминаем исходное название до POST на случай потери ответа.
          const record = { title: data.title };
          records.push(record);
          const response = await createAdvertisement(request, sellerAuth.token, data);
          return saveCreated(record, response, testInfo);
        },

        watchPublication(title, { expected = false } = {}) {
          formTitle = title;
          publicationExpected = expected;
          page.on('request', onRequest);
          return publications;
        },

        async readPublication(record) {
          const response = await record.browserRequest.response();
          return saveCreated(record, response, testInfo);
        },
      });
    } finally {
      page.off('request', onRequest);
      if (publicationExpected && publications.length === 0) {
        records.push({ title: formTitle });
      }

      const failures = [];
      for (const record of records) {
        try {
          // При падении до чтения ответа проверяем, успел ли сервер отклонить POST.
          const status = record.status ?? record.browserRequest?.existingResponse()?.status();
          if (status >= 400 && status < 500 && status !== 408) continue;
          const id = record.id ?? await recoverId(request, sellerAuth.token, record.title);
          await deleteOwnAdvertisement(request, sellerAuth, id, record.title);
          await testInfo.attach('Очистка объявления', {
            body: `${id} — отсутствие подтверждено HTTP 404`,
            contentType: 'text/plain',
          });
        } catch (error) {
          // Даже при ошибке первого удаления проверяем второе объявление F5.
          failures.push(error.message);
        }
      }
      if (failures.length) throw new Error(failures.join('\n'));
    }
  },
});

export { expect };
