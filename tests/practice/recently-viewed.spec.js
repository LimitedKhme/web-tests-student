import { test, expect } from '../../fixtures/advertisements.fixture.js';
import { MainPage } from '../../pages/mainPage.js';
import { RecentlyViewedPage } from '../../pages/recentlyViewedPage.js';
import { loadSecondCredentials } from '../../configs/environment.js';
import { login } from '../../helpers/auth.js';
import { historyAdvertisementData } from '../../helpers/recentlyViewed.js';

// Цена в карточке выводится с разделителем разрядов: 4321 -> “4 321 ₽”.
// Разделителем может быть обычный или неразрывный пробел, поэтому проверяем шаблоном.
function pricePattern(price) {
  const grouped = String(Math.round(price)).replace(/\B(?=(\d{3})+(?!\d))/g, '\\s');
  return new RegExp(`${grouped}\\s*₽`);
}

test.describe('Недавно просмотренные', () => {
  // Второй продавец нужен только для API. В браузере историю проверяет гость.
  test.use({
    sellerAuth: async ({}, use) => {
      await use(await login(loadSecondCredentials()));
    },
  });

  test('Очистка истории просмотров', async ({ page, advertisements }) => {
    const advertisement = await advertisements.create(historyAdvertisementData());
    const mainPage = new MainPage(page);
    const historyPage = new RecentlyViewedPage(page);
    const advertisementUrl = new RegExp(`/advertisements/${advertisement.id}$`);

    // Новый гостевой контекст: истории ещё нет.
    await mainPage.open();
    await mainPage.openRecentlyViewed();
    await expect(page).toHaveURL(/\/recently-viewed$/);
    await expect(historyPage.cards).toHaveCount(0);
    await expect(historyPage.emptyState).toBeVisible();
    await expect(historyPage.clearButton).toBeDisabled();

    // Шаг 2. Добавление после просмотра.
    await mainPage.openCatalog();
    await expect(page).toHaveURL(/\/$/);
    await mainPage.search(advertisement.title);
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
    await historyPage.clear();
    await expect(historyPage.cards).toHaveCount(0);
    await expect(historyPage.emptyState).toBeVisible();
    await expect(historyPage.clearButton).toBeDisabled();

    // Шаг 4. Повторный просмотр после очистки.
    await mainPage.openCatalog();
    await expect(page).toHaveURL(/\/$/);
    await mainPage.search(advertisement.title);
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
