import { advertisementData } from './advertisements.js';

export function historyAdvertisementData() {
  return advertisementData({
    description: 'Объявление для проверки истории просмотров',
    price: 4321,
    quantity: 1,
  });
}
