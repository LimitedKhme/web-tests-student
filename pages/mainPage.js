import { AdvertisementListPage } from './advertisementListPage.js';

export class MainPage extends AdvertisementListPage {
  constructor(page) {
    super(page);
    this.loginButtonDesktop = page.locator('[data-marker="login-button-desktop"]');
    this.menuButtonDesktop = page.locator('[data-marker="user-menu-button"]');
    this.profileLink = page.locator('[data-marker="profile-link"]');
    this.recentlyViewedLink = page.locator('[data-marker="recently-viewed-link"]');
    this.logoLink = page.locator('[data-marker="logo-link"]').first();
    this.favoritesLink = page.getByRole('link', { name: 'Избранное', exact: true });
    this.searchInput = page.locator('[data-marker="search-input"]');
  }

  async openFavorites() {
    await this.favoritesLink.click();
  }

  async search(title) {
    // Новое объявление может быть видно ещё до запуска поиска.
    const [response] = await Promise.all([
      this.page.waitForResponse((response) => {
        const url = new URL(response.url());
        return response.request().method() === 'GET'
          && url.origin === new URL(this.page.url()).origin
          && url.pathname === '/api/v1/advertisements'
          && url.searchParams.get('search') === title;
      }),
      this.searchInput.fill(title),
    ]);
    if (!response.ok()) throw new Error(`Ошибка поиска. HTTP ${response.status()}`);
    await response.finished();
  }

  async openAdvertisement(title) {
    await this.linkIn(this.exactCard(title)).click();
  }

  async openRecentlyViewed() {
    await this.recentlyViewedLink.click();
  }

  async openCatalog() {
    await this.logoLink.click();
  }

  async openLogin() {
    await this.loginButtonDesktop.click();
  }

  async openProfile() {
    await this.menuButtonDesktop.click();
    await this.profileLink.click();
  }
}
