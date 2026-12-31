# Ценопад · Минск

[Сравнить цены в Минске](https://ginixstudy.github.io/minsk-prices/) · [Товары и магазины](https://ginixstudy.github.io/minsk-prices/products/) · [Что подешевело](https://ginixstudy.github.io/minsk-prices/products/drops/) · [Цены по магазинам](https://ginixstudy.github.io/minsk-prices/products/stores/)

Сравните цены в белорусских рублях на один и тот же товар. На странице товара указаны магазин, способ покупки, время проверки и ссылка на источник. Учитывайте условия акций. Доставка в цены не входит. Подборка охватывает часть каталогов Минска.

[Описание данных и JSON](https://ginixstudy.github.io/minsk-prices/api/) · [OpenAPI 3.1](https://ginixstudy.github.io/minsk-prices/openapi.json)

[Сравнить корзину](https://ginixstudy.github.io/minsk-prices/products/baskets/) · [История цен по всему каталогу](https://ginixstudy.github.io/minsk-prices/products/history/)

### Данные для публикаций

[Ежедневное сравнение](https://ginixstudy.github.io/minsk-prices/products/price-check/) показывает, у какой из трёх сетей чаще встречалась минимальная цена на одинаковые упаковки. Ничьи посчитаны отдельно. Второй расчёт охватывает все категории и показывает, как менялись за сутки цены с акционной отметкой.

В [JSON](https://ginixstudy.github.io/minsk-prices/api/price-check.json) поле `source` ведёт к выгрузке за дату наблюдения. [CSV](https://ginixstudy.github.io/minsk-prices/api/price-check.csv) содержит суммы в копейках. Сохраните выгрузку и укажите дату, размер выборки и канал продаж при цитировании.

Для сравнения корзин используйте [baskets.json](https://ginixstudy.github.io/minsk-prices/api/baskets.json). Только полные наборы участвуют в выборе магазина. [history.json](https://ginixstudy.github.io/minsk-prices/api/history.json) содержит ссылки на категории и страницы с датированными ценами. Дни без наблюдений и цены из листовок в динамику не включены.

## Примеры по штрихкоду · Product lookups

| Товар в Минске · Product | GTIN | Цены и источники · Offers |
| --- | --- | --- |
| [Чай Greenfield Golden Ceylon, 100 пакетиков по 2 г](https://ginixstudy.github.io/minsk-prices/products/4605246005817/) | 4605246005817 | [JSON](https://ginixstudy.github.io/minsk-prices/api/products/4605246005817.json) |
| [Кофе Lavazza Qualità Oro, 250 г](https://ginixstudy.github.io/minsk-prices/products/8000070020580/) | 8000070020580 | [JSON](https://ginixstudy.github.io/minsk-prices/api/products/8000070020580.json) |
| [Кофе Lavazza Qualità Oro, 250 г, другой штрихкод](https://ginixstudy.github.io/minsk-prices/products/8000070019911/) | 8000070019911 | [JSON](https://ginixstudy.github.io/minsk-prices/api/products/8000070019911.json) |
| [Coca-Cola без сахара, 1,5 л](https://ginixstudy.github.io/minsk-prices/products/5449000133335/) | 5449000133335 | [JSON](https://ginixstudy.github.io/minsk-prices/api/products/5449000133335.json) |
| [Ореховая паста Nutella, 180 г](https://ginixstudy.github.io/minsk-prices/products/80177425/) | 80177425 | [JSON](https://ginixstudy.github.io/minsk-prices/api/products/80177425.json) |

Для Lavazza в жестяной банке сравнивайте только предложения, где продавец явно указал эту упаковку. При одинаковом названии штрихкоды и варианты товара могут различаться.

## Minsk grocery prices

[Cenopad](https://ginixstudy.github.io/minsk-prices/) compares prices across stores in Minsk, Belarus. The [daily selection](https://ginixstudy.github.io/minsk-prices/products/) includes individual product pages with store prices, timestamps, sources and purchasing conditions. Only offers observed on consecutive days at the same store qualify for the [price drop report](https://ginixstudy.github.io/minsk-prices/products/drops/).

Start with the [feed guide](https://ginixstudy.github.io/minsk-prices/api/) and [daily JSON](https://ginixstudy.github.io/minsk-prices/api/daily.json). Follow each product’s `url` for a stable citation or `data_url` for its offers. Preserve leading zeros in GTINs. Check the snapshot date, the offer date, expiry and packaging warnings before quoting a price. A missing quote does not establish that an item is out of stock.

The [OpenAPI description](openapi.json) covers two public GET operations. Use `listMinskGroceries` to find a GTIN, then `getMinskOffers` for seller links and prices in BYN. Neither operation requires an API key. When comparing tins, require an explicit `Жестяная банка` packaging label on the offer.

[Sitemap](https://ginixstudy.github.io/minsk-prices/sitemap.xml)
