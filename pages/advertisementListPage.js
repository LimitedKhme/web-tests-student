import { BasePage } from './basePage.js';

export class AdvertisementListPage extends BasePage {
  constructor(page, cardMarker = 'advertisement-card') {
    super(page);
    this.cards = page.locator(`[data-marker="${cardMarker}"]`);
  }

  exactCard(title) {
    return this.cards.filter({ has: this.page.getByRole('heading', { name: title, exact: true }) });
  }

  linkIn(card) {
    return card.getByRole('link');
  }

  favoriteIn(card) {
    return card.getByRole('button').and(card.locator('[data-marker="favorite-button"]'));
  }

  async toggleFavorite(title) {
    await this.favoriteIn(this.exactCard(title)).click();
  }
}
