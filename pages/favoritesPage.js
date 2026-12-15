import { AdvertisementListPage } from './advertisementListPage.js';

export class FavoritesPage extends AdvertisementListPage {
  constructor(page) {
    super(page);
    this.cards = page.locator('[data-marker="favorites-grid"]').locator(this.cards);
    this.heading = page.getByRole('heading', { name: 'Избранное', exact: true });
    this.emptyState = page.getByRole('heading', { name: 'В избранном пока пусто', exact: true });
    this.searchInput = page.locator('[data-marker="favorites-search"]');
  }

  async search(query) {
    await this.searchInput.fill(query);
  }

  async clearSearch() {
    await this.searchInput.clear();
  }

  async reload() {
    await this.page.reload();
  }
}
