import { BasePage } from './basePage.js';

export class RecentlyViewedPage extends BasePage {
  constructor(page) {
    super(page);
    this.path = '/recently-viewed';
    this.emptyState = page.getByText('Вы ещё не смотрели объявления');
    this.clearButton = page.locator('[data-marker="recently-viewed-clear-button"]');
    this.cards = page.locator('[data-marker="advertisement-card"]');
  }

  async open() {
    await super.open(this.path);
  }

  cardByTitle(title) {
    return this.cards.filter({ hasText: title }).first();
  }

  cardLink(title) {
    return this.cardByTitle(title).locator('a').first();
  }

  async openAdvertisement(title) {
    await this.cardByTitle(title).locator('[data-marker="ad-card-title"]').click();
  }

  async clear() {
    await this.clearButton.click();
  }
}
