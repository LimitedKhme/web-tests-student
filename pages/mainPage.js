import { BasePage } from './basePage.js';

export class MainPage extends BasePage {
  constructor(page) {
    super(page);
    this.loginButtonDesktop = page.locator('[data-marker="login-button-desktop"]');
    this.menuButtonDesktop = page.locator('[data-marker="user-menu-button"]');
    this.profileLink = page.locator('[data-marker="profile-link"]');
    this.recentlyViewedLink = page.locator('[data-marker="recently-viewed-link"]');
    this.logoLink = page.locator('[data-marker="logo-link"]').first();
    this.advertisementCards = page.locator('[data-marker="advertisement-card"]');
  }

  advertisementByTitle(title) {
    return this.advertisementCards.filter({ hasText: title }).first();
  }

  cardLink(title) {
    return this.advertisementByTitle(title).locator('a').first();
  }

  async openAdvertisement(title) {
    await this.advertisementByTitle(title).locator('[data-marker="ad-card-title"]').click();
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
