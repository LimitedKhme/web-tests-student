import { AdvertisementListPage } from './advertisementListPage.js';

export class MyAdvertisementsPage extends AdvertisementListPage {
  constructor(page) {
    super(page, 'my-ad-card');
    this.heading = page.getByRole('heading', { name: 'Мои объявления', exact: true });
  }
}
