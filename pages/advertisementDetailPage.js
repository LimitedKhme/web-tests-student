import { BasePage } from './basePage.js';

export class AdvertisementDetailPage extends BasePage {
  constructor(page) {
    super(page);
    this.root = page.locator('[data-marker="ad-detail-page"]');
    this.title = this.root.locator('[data-marker="ad-title"]');
    this.description = this.root.locator('[data-marker="ad-description"]');
    this.price = this.root.locator('[data-marker="ad-price"]');
    this.quantity = this.root.locator('[data-marker="ad-quantity"]');
  }

  photo(title) {
    return this.root.getByRole('img', { name: `${title} - фото 1`, exact: true });
  }
}
