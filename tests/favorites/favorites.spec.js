import { test, expect } from '../../fixtures/advertisements.fixture.js';
import { advertisementData } from '../../helpers/advertisements.js';
import { MainPage } from '../../pages/mainPage.js';
import { FavoritesPage } from '../../pages/favoritesPage.js';

async function addToFavorites(mainPage, title) {
  await mainPage.search(title);
  await expect(mainPage.cards).toHaveCount(1);
  await mainPage.toggleFavorite(title);
}

async function expectFavoritesPage(favoritesPage) {
  await expect(favoritesPage.page).toHaveURL('/favorites');
  await expect(favoritesPage.heading).toBeVisible();
}

async function expectFavoriteCard(favoritesPage, { title, id }) {
  const card = favoritesPage.exactCard(title);
  await expect(card).toBeVisible();
  await expect(favoritesPage.linkIn(card)).toHaveAttribute('href', `/advertisements/${id}`);
  await expect(favoritesPage.favoriteIn(card)).toHaveAttribute('aria-pressed', 'true');
}

test('F1 — Пустое избранное', async ({ page }) => {
  // Arrange
  const mainPage = new MainPage(page);
  const favoritesPage = new FavoritesPage(page);

  // Act
  await mainPage.open();
  await mainPage.openFavorites();

  // Assert
  await expectFavoritesPage(favoritesPage);
  await expect(favoritesPage.emptyState).toBeVisible();
  await expect(favoritesPage.cards).toHaveCount(0);
});

test('F2 — Добавление объявления в избранное', async ({ page, advertisements }) => {
  // Arrange
  const advertisement = await advertisements.create(advertisementData());
  const mainPage = new MainPage(page);
  const favoritesPage = new FavoritesPage(page);
  await mainPage.open();
  await expect(mainPage.loginButtonDesktop).toBeVisible();

  // Act
  await addToFavorites(mainPage, advertisement.title);
  const catalogCard = mainPage.exactCard(advertisement.title);
  await expect(mainPage.favoriteIn(catalogCard)).toHaveAttribute('aria-pressed', 'true');
  await mainPage.openFavorites();

  // Assert
  await expectFavoritesPage(favoritesPage);
  await expectFavoriteCard(favoritesPage, advertisement);
});

test('F3 — Сохранение избранного после обновления', async ({ page, advertisements }) => {
  // Arrange
  const advertisement = await advertisements.create(advertisementData());
  const mainPage = new MainPage(page);
  const favoritesPage = new FavoritesPage(page);
  await mainPage.open();
  await expect(mainPage.loginButtonDesktop).toBeVisible();
  await addToFavorites(mainPage, advertisement.title);
  await mainPage.openFavorites();
  await expectFavoritesPage(favoritesPage);
  await expectFavoriteCard(favoritesPage, advertisement);

  // Act
  await favoritesPage.reload();

  // Assert
  await expectFavoritesPage(favoritesPage);
  await expectFavoriteCard(favoritesPage, advertisement);
});

test('F4 — Удаление объявления из избранного', async ({ page, advertisements }) => {
  // Arrange
  const advertisement = await advertisements.create(advertisementData());
  const mainPage = new MainPage(page);
  const favoritesPage = new FavoritesPage(page);
  await mainPage.open();
  await expect(mainPage.loginButtonDesktop).toBeVisible();
  await addToFavorites(mainPage, advertisement.title);
  await mainPage.openFavorites();
  await expectFavoritesPage(favoritesPage);
  await expectFavoriteCard(favoritesPage, advertisement);

  // Act
  await favoritesPage.toggleFavorite(advertisement.title);

  // Assert
  await expect(favoritesPage.exactCard(advertisement.title)).toHaveCount(0);
  await expect(favoritesPage.cards).toHaveCount(0);
  await expect(favoritesPage.emptyState).toBeVisible();

  await mainPage.openCatalog();
  await expect(page).toHaveURL('/');
  await mainPage.search(advertisement.title);
  const catalogCard = mainPage.exactCard(advertisement.title);
  await expect(catalogCard).toBeVisible();
  await expect(mainPage.linkIn(catalogCard)).toHaveAttribute('href', `/advertisements/${advertisement.id}`);
  await expect(mainPage.favoriteIn(catalogCard)).toHaveAttribute('aria-pressed', 'false');
});

test('F5 — Поиск без совпадений', async ({ page, advertisements }) => {
  // Arrange
  const first = await advertisements.create(advertisementData());
  const second = await advertisements.create(advertisementData());
  const mainPage = new MainPage(page);
  const favoritesPage = new FavoritesPage(page);
  await mainPage.open();
  await expect(mainPage.loginButtonDesktop).toBeVisible();
  await addToFavorites(mainPage, first.title);
  await addToFavorites(mainPage, second.title);
  await mainPage.openFavorites();
  await expectFavoritesPage(favoritesPage);
  await expect(favoritesPage.cards).toHaveCount(2);
  await expectFavoriteCard(favoritesPage, first);
  await expectFavoriteCard(favoritesPage, second);

  // Act
  await favoritesPage.search('параллелограмм');

  // Assert
  await expect(favoritesPage.cards).toHaveCount(0);
  await expect(favoritesPage.emptyState).toBeVisible();

  await favoritesPage.clearSearch();
  await expect(favoritesPage.cards).toHaveCount(2);
  await expectFavoriteCard(favoritesPage, first);
  await expectFavoriteCard(favoritesPage, second);
});
