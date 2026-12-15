import { test, expect } from '../../fixtures/advertisements.fixture.js';
import { errors } from '@playwright/test';
import { advertisementData, isAdvertisementCreation, photoPath } from '../../helpers/advertisements.js';
import { AdvertisementDetailPage } from '../../pages/advertisementDetailPage.js';
import { CreateAdvertisementPage } from '../../pages/createAdvertisementPage.js';
import { MainPage } from '../../pages/mainPage.js';
import { LoginPage } from '../../pages/loginPage.js';
import { MyAdvertisementsPage } from '../../pages/myAdvertisementsPage.js';
import { ProfilePage } from '../../pages/profilePage.js';

async function expectFilledForm(form, data) {
  await expect(form.form).toBeVisible();
  await expect(form.title).toHaveValue(data.title);
  await expect(form.description).toHaveValue(data.description);
  await expect(form.price).toHaveValue(String(data.price));
  await expect(form.quantity).toBeVisible();
  await expect(form.quantity).toHaveValue(String(data.quantity));
  await expect(form.photoPreview).toBeVisible();
}

async function expectNoPublication(page, publications) {
  // Слушатель работает с момента клика. После валидации даём шанс проявиться отложенному POST.
  if (publications.length === 0) {
    try {
      await page.waitForRequest(isAdvertisementCreation, { timeout: 1_000 });
    } catch (error) {
      if (!(error instanceof errors.TimeoutError)) throw error;
    }
  }
  expect(publications.length, 'Форма отправила POST создания объявления').toBe(0);
}

test('C1 — Успешная публикация объявления', async ({ authedPage, advertisements }) => {
  // Arrange
  const data = advertisementData();
  const form = new CreateAdvertisementPage(authedPage);
  const mainPage = new MainPage(authedPage);
  const profile = new ProfilePage(authedPage);
  const myAdvertisements = new MyAdvertisementsPage(authedPage);
  const details = new AdvertisementDetailPage(authedPage);
  await form.open();
  await form.fill(data, photoPath);
  await expect(form.title).toHaveValue(data.title);
  const publications = advertisements.watchPublication(data.title, { expected: true });

  // Act
  await form.submit();

  // Assert
  await expect.poll(() => publications.length).toBe(1);
  const { id } = await advertisements.readPublication(publications[0]);
  const advertisementPath = `/advertisements/${id}`;

  await mainPage.openProfile();
  await expect(authedPage).toHaveURL('/my/profile');
  await profile.openMyAdvertisements();
  await expect(myAdvertisements.heading).toBeVisible();
  const myCard = myAdvertisements.exactCard(data.title);
  await expect(myCard).toBeVisible();
  await expect(myAdvertisements.linkIn(myCard)).toHaveAttribute('href', advertisementPath);

  await mainPage.openCatalog();
  await expect(authedPage).toHaveURL('/');
  await mainPage.search(data.title);
  await expect(mainPage.cards).toHaveCount(1);
  const catalogCard = mainPage.exactCard(data.title);
  await expect(catalogCard).toBeVisible();
  await expect(mainPage.linkIn(catalogCard)).toHaveAttribute('href', advertisementPath);
  await mainPage.openAdvertisement(data.title);

  await expect(authedPage).toHaveURL(advertisementPath);
  await expect(details.title).toHaveText(data.title);
  await expect(details.description).toHaveText(data.description);
  await expect(details.price).toHaveText(`${new Intl.NumberFormat('ru-RU').format(data.price)} ₽`);
  await expect(details.quantity).toHaveText(`В наличии ${data.quantity} шт.`);
  const photo = details.photo(data.title);
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
});

test('C2 — Отправка пустой формы', async ({ authedPage }) => {
  // Arrange
  const form = new CreateAdvertisementPage(authedPage);
  await form.open();

  // Act
  await form.submit();

  // Assert
  await expect(authedPage).toHaveURL('/advertisements/create');
  await expect(form.form).toBeVisible();
  await expect(form.error('Введите название объявления')).toBeVisible();
  await expect(form.error('Добавьте описание')).toBeVisible();
  await expect(form.error('Загрузите хотя бы одну фотографию')).toBeVisible();
});

test('C3 — Превышение максимальной цены', async ({ authedPage, advertisements }) => {
  // Arrange
  const data = advertisementData({ price: 1_000_001 });
  const form = new CreateAdvertisementPage(authedPage);
  await form.open();
  await form.fill(data, photoPath);
  const publications = advertisements.watchPublication(data.title);

  // Act
  await form.submit();

  // Assert
  await expect(form.error('Цена не должна превышать 1 000 000 ₽')).toBeVisible();
  await expect(authedPage).toHaveURL('/advertisements/create');
  await expectFilledForm(form, data);
  await expectNoPublication(authedPage, publications);
});

test('C4 — Превышение максимального количества', async ({ authedPage, advertisements }) => {
  // Arrange
  const data = advertisementData({ quantity: 101 });
  const form = new CreateAdvertisementPage(authedPage);
  await form.open();
  await form.fill(data, photoPath);
  const publications = advertisements.watchPublication(data.title);

  // Act
  await form.submit();

  // Assert
  await expect(form.error('Количество не должно превышать 100')).toBeVisible();
  await expect(authedPage).toHaveURL('/advertisements/create');
  await expectFilledForm(form, data);
  await expectNoPublication(authedPage, publications);
});

test('C5 — Попытка создания объявления гостем', async ({ page }) => {
  // Arrange
  const form = new CreateAdvertisementPage(page);
  const loginPage = new LoginPage(page);

  // Act
  await form.open();

  // Assert
  await expect(page).toHaveURL('/auth/login');
  await expect(loginPage.heading).toBeVisible();
});
