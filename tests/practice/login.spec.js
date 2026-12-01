import { test, expect } from '../../fixtures/auth.fixture.js';
import { MainPage } from '../../pages/mainPage.js';
import { LoginPopupPage } from '../../pages/loginPopupPage.js';
import { ProfilePage } from '../../pages/profilePage.js';
import { loadCredentials } from '../../configs/environment.js';

test('Пустая форма', async ({ page }) => {
  // Arrange
  const mainPage = new MainPage(page);
  const loginPopup = new LoginPopupPage(page);
  await mainPage.open();
  await mainPage.openLogin();

  // Act
  await loginPopup.submit();

  // Assert
  await expect(loginPopup.emailError).toHaveText('Email обязателен');
  await expect(loginPopup.passwordError).toHaveText('Пароль обязателен');
});

test('Вход через API', async ({ authedPage }) => {
  // Arrange
  const mainPage = new MainPage(authedPage);
  const profilePage = new ProfilePage(authedPage);
  const { email } = loadCredentials();

  // Act
  await mainPage.openProfile();

  // Assert
  await expect(profilePage.email).toHaveText(email);
});