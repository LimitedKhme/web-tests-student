import { BasePage } from './basePage.js';

export class CreateAdvertisementPage extends BasePage {
  constructor(page) {
    super(page);
    this.form = page.locator('[data-marker="create-ad-form"]');
    this.title = this.form.locator('[data-marker="title-input"]');
    this.description = this.form.locator('[data-marker="description-input"]');
    this.price = this.form.locator('[data-marker="price-input"]');
    this.quantityToggle = this.form.locator('[data-marker="quantity-toggle"]');
    this.quantity = this.form.locator('[data-marker="quantity-input"]');
    this.photoInput = this.form.locator('[data-marker="photo-input"]');
    this.photoPreview = this.form.locator('[data-marker="photo-gallery"] img');
    this.submitButton = this.form.locator('[data-marker="submit-button"]');
  }

  async open() {
    await super.open('/advertisements/create');
  }

  async fill({ title, description, price, quantity }, photoPath) {
    await this.title.fill(title);
    await this.description.fill(description);
    await this.price.fill(String(price));
    await this.quantityToggle.click();
    await this.quantity.fill(String(quantity));
    await this.photoInput.setInputFiles(photoPath);
    await this.photoPreview.waitFor();
  }

  error(message) {
    return this.form.getByText(message, { exact: true });
  }

  async submit() {
    await this.submitButton.click();
  }
}
