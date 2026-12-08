import { test, expect } from '../../fixtures/auth.fixture.js';
import { MainPage } from '../../pages/mainPage.js';
import { RecentlyViewedPage } from '../../pages/recentlyViewedPage.js';
import { loadSecondCredentials } from '../../configs/environment.js';
import {
  clearHistory,
  createAdvertisement,
  deleteAdvertisement,
} from '../../helpers/recentlyViewed.js';

// Цена в карточке выводится с разделителем разрядов: 4321 -> “4 321 ₽”.
// Разделителем может быть обычный или неразрывный пробел, поэтому проверяем шаблоном.
function pricePattern(price) {
  const grouped = String(Math.round(price)).replace(/\B(?=(\d{3})+(?!\d))/g, '\\s');
  return new RegExp(`${grouped}\\s*₽`);
}

// Сценарий меняет серверное состояние аккаунта, поэтому работает под отдельным
// учебным пользователем и убирает за собой данные.
test.describe('Недавно просмотренные', () => {
  let credentials;
  let advertisement;

  test.beforeEach(async ({ request }) => {
    credentials = loadSecondCredentials();
    // Предусловие: история пуста, объявление A существует.
    await clearHistory(request, credentials);
    advertisement = await createAdvertisement(request, credentials);
  });

  test.afterEach(async ({ request }) => {
    // Уборка выполняется и при падении теста.
    if (advertisement) {
      await deleteAdvertisement(request, credentials, advertisement.id).catch((error) => {
        console.warn('Не удалось удалить объявление после теста:', error.message);
      });
    }
    await clearHistory(request, credentials).catch((error) => {
      console.warn('Не удалось очистить историю после теста:', error.message);
    });
  });

  test('Очистка истории просмотров', async ({ authedSecondPage: page }) => {
    const mainPage = new MainPage(page);
    const historyPage = new RecentlyViewedPage(page);
    const advertisementUrl = new RegExp(`/advertisements/${advertisement.id}$`);

    // Шаг 1. Пустая история.
    // TODO: точный текст заглушки подтвердить у преподавателя.
    await mainPage.openRecentlyViewed();
    await expect(page).toHaveURL(/\/recently-viewed$/);
    await expect(historyPage.cards).toHaveCount(0);
    await expect(historyPage.emptyState).toBeVisible();
    await expect(historyPage.clearButton).toBeDisabled();

    // Шаг 2. Добавление после просмотра.
    await mainPage.openCatalog();
    await expect(page).toHaveURL(/\/$/);
    await mainPage.openAdvertisement(advertisement.title);
    await expect(page).toHaveURL(advertisementUrl);

    await mainPage.openRecentlyViewed();
    await expect(page).toHaveURL(/\/recently-viewed$/);
    await expect(historyPage.cards).toHaveCount(1);
    await expect(historyPage.cardByTitle(advertisement.title)).toContainText(advertisement.title);
    await expect(historyPage.cardByTitle(advertisement.title)).toContainText(
      pricePattern(advertisement.price),
    );
    await expect(historyPage.cardLink(advertisement.title)).toHaveAttribute(
      'href',
      `/advertisements/${advertisement.id}`,
    );
    await expect(historyPage.emptyState).toBeHidden();
    await expect(historyPage.clearButton).toBeEnabled();

    // Открытие объявления из истории и возврат обратно.
    await historyPage.openAdvertisement(advertisement.title);
    await expect(page).toHaveURL(advertisementUrl);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(advertisement.title);

    await mainPage.openRecentlyViewed();
    await expect(page).toHaveURL(/\/recently-viewed$/);
    await expect(historyPage.cards).toHaveCount(1);

    // Шаг 3. Очистка.
    // Если по согласованному требованию появится подтверждение, шаг дополнится его принятием.
    await historyPage.clear();
    await expect(historyPage.cards).toHaveCount(0);
    await expect(historyPage.emptyState).toBeVisible();
    await expect(historyPage.clearButton).toBeDisabled();

    // Шаг 4. Повторный просмотр после очистки.
    await mainPage.openCatalog();
    await expect(page).toHaveURL(/\/$/);
    await mainPage.openAdvertisement(advertisement.title);
    await expect(page).toHaveURL(advertisementUrl);

    await mainPage.openRecentlyViewed();
    await expect(page).toHaveURL(/\/recently-viewed$/);
    await expect(historyPage.cards).toHaveCount(1);
    await expect(historyPage.cardByTitle(advertisement.title)).toContainText(advertisement.title);
    await expect(historyPage.cardByTitle(advertisement.title)).toContainText(
      pricePattern(advertisement.price),
    );
    await expect(historyPage.cardLink(advertisement.title)).toHaveAttribute(
      'href',
      `/advertisements/${advertisement.id}`,
    );
    await expect(historyPage.emptyState).toBeHidden();
    await expect(historyPage.clearButton).toBeEnabled();
  });
});
