# Аудит TAWIOS — 13 декабря 2026

## Состояние проекта

Сайт представляет собой работающую демонстрационную витрину, но пока не готов принимать реальные заказы. Внешний вид магазина значительно опережает его серверные возможности: посетитель видит оформление заказа, способы оплаты и сообщения об успешной отправке, хотя постоянного хранения заказов, оплаты и доставки сообщений владельцу нет.

Проверены маршруты, компоненты, словари четырёх языков, каталог, серверные сервисы, три API, Prisma-схема, конфигурация сборки и Docker/Caddy. Выполнены локальный HTTP-обход всех 92 страниц, проверка метаданных и внутренних ссылок, unit-тесты и выборочная проверка взаимодействий в браузере. Это аудит исходников и локальной production-сборки; публичный домен, инфраструктура на VPS, реальная оплата и работа с реальными покупателями не проверялись.

Планируемый основной домен — `https://tawios.pl`. По сообщению владельца домен ещё не куплен. Исходный язык `/uk` сохранён; решение о польском языке по умолчанию для запуска необходимо принять отдельно.

## Что действительно работает

- Четыре языка интерфейса: украинский, английский, польский, немецкий. Переключение сохраняет путь и query-параметры.
- Каталог: 10 моделей в seed-данных, из них 8 опубликованы, 2 находятся в черновиках.
- Фильтр категорий, сортировка по цене, варианты цветов, быстрый поиск по каталогу.
- Основная галерея привязана к выбранному цвету; для варианта без фотографий предусмотрена нейтральная заглушка. Полноэкранный просмотр и увеличение реализованы.
- Корзина, количество, избранное, недавно просмотренные модели и профиль работают локально в браузере.
- Пересчёт ориентировочных цен в EUR/USD/UAH и отделение базовой валюты PLN от валюты отображения.
- Валидация API заказа и пересчёт PLN-суммы на сервере из серверного каталога. Подмена клиентской цены не меняет серверную сумму.
- Ссылки на Instagram открывают официальный профиль.

«Работает локально» не означает синхронизацию между покупателями, устройствами или владельцем магазина.

## Карта страниц и демо-функций

`/[locale]` ниже означает любую из локалей `uk`, `en`, `pl`, `de`.

| Раздел | Фактическое поведение | Что отсутствует или требует исправления |
| --- | --- | --- |
| `/` | Постоянный редирект на `/uk` | Сохранённое предпочтение языка не используется при входе на `/` |
| `/[locale]` | Главная, категории, товары, FAQ, слайдер | Форма консультации только показывает успех; сообщение не отправляется |
| `/[locale]/shop` | 8 опубликованных моделей, категории, сортировка | Форма индивидуального пошива не имеет серверного обработчика |
| `/[locale]/product/[slug]` | Карточки, выбор цвета, фото, корзина, избранное | Все цены демонстрационные; склад и остатки не подключены; 2D-визуализатор не подключён |
| `/[locale]/cart` | Локальная корзина и пересчёт сумм | Нет серверной проверки актуальности каталога до перехода к заказу |
| `/[locale]/checkout` | API создаёт демонстрационный снимок заказа | Нет записи в БД, оплаты, письма владельцу/покупателю, доставки и налогового расчёта |
| `/[locale]/account` | Контакты и история из localStorage | Нет регистрации, входа, серверного аккаунта и межустройственной истории |
| `/[locale]/wishlist` | Список выбранных вариантов из localStorage | Нет серверной синхронизации |
| `/[locale]/track-order` | Локальные снимки заказов и 2 встроенных примера | Нет API перевозчика; трек-коды/этапы демонстрационные |
| `/[locale]/workshops` | Описание будущих видео, PDF и занятий | Нет курсов, расписания, покупки, доступа к материалам; форма подписки ничего не сохраняет |
| `/[locale]/about` | История и фотографии бренда | Форма подбора сумки не отправляет обращение; утверждения о бренде требуют подтверждения владельца |
| `/[locale]/contact` | Ссылка на Instagram и форма | Форма только вызывает `setSent(true)`; SMTP/CRM/API отсутствуют |
| `/[locale]/legal/privacy` | Заголовок и общий текст-заглушка | Политика конфиденциальности не заполнена |
| `/[locale]/legal/cookies` | Заголовок и общий текст-заглушка | Уведомление о cookies не заполнено |
| `/[locale]/legal/terms` | Заголовок и общий текст-заглушка | Условия магазина не заполнены |
| `/[locale]/legal/delivery-returns` | Заголовок и общий текст-заглушка | Тарифы, география, сроки и правила возврата не заполнены |
| `/[locale]/admin` и `/admin` | Локальный редактор каталога, валют, статусов и настроек | Нет авторизации, общего CMS-хранилища, загрузчика файлов и серверного управления заказами |
| Instagram-галерея | Фиксированный набор локальных изображений со ссылкой на профиль | Переключатель `live_api_ready` не подключает Graph API |
| Значки оплаты в подвале | Отрисованные логотипы | Не подтверждают подключение Visa, Mastercard, AMEX, BLIK, Apple Pay или Google Pay |

Отдельно по серверу:

| API | Фактическое поведение |
| --- | --- |
| `GET /api/v1/products` | Возвращает опубликованный seed-каталог с `demoMode: true` |
| `GET /api/v1/currencies` | Возвращает seed-настройки валют; локальные изменения админки сюда не попадают |
| `POST /api/v1/orders` | Валидирует запрос, пересчитывает PLN, возвращает `201` и снимок; не сохраняет заказ на сервере |

Нет API отправки контактов/консультаций/подписки, аутентификации, загрузки фото, изменения каталога, чтения реальных заказов, платёжных webhook и интеграции перевозчика.

## Архитектура и основные противоречия

Текущий стек: Next.js 15.5.29, React 19, TypeScript strict, Tailwind CSS, Zod, Vitest. Маршруты и метаданные находятся в `src/app`, клиентские экраны — в `src/components`, словари — в `src/i18n`, бизнес-функции — в `src/server/services`.

```mermaid
flowchart LR
  S[Seed-каталог и валюты] --> R[Серверные страницы / SEO / API]
  S --> C[Клиентский StoreProvider]
  C <--> L[localStorage одного браузера]
  C --> A[POST /api/v1/orders]
  A --> O[Демо-снимок в HTTP-ответе]
  O --> L
  P[Prisma-схема и PostgreSQL в Compose]
```

Изолированный блок PostgreSQL намеренно не соединён стрелкой: Prisma Client не установлен, миграций и обращения приложения к БД нет. Наличие схемы и контейнера не обеспечивает постоянное хранение.

Главная архитектурная проблема — **два независимых состояния каталога**. `StoreProvider` редактирует данные браузера, а страницы, SEO, API и расчёт заказа читают seed-данные. Поэтому:

1. Если в админке изменить цену модели с 420 на 500 PLN, корзина покажет 500, а сервер заказа продолжит использовать 420.
2. Новый цвет из админки можно добавить в локальную корзину, но сервер отклонит неизвестный `variantId`.
3. Изменённый курс известной валюты не совпадёт с расчётом серверного снимка. Для неизвестной валюты сервер принимает `displayRateHint`, причём без полного соответствия локальному правилу округления.
4. Названия/описания в локальном интерфейсе могут отличаться от HTML-метаданных и JSON-LD.
5. Локальное скрытие/публикация модели не меняет серверный статус, sitemap и доступность URL. Две исходные draft-модели теперь закрыты на сервере; опубликовать их через нынешний локальный CMS нельзя.

Исправление: один серверный источник каталога/цен/валют/статусов, серверный CMS с проверкой прав, сохранение в БД и обновление кеша страниц после публикации. Корзину допустимо оставить локальной, но перед созданием заказа сервер должен повторно подтвердить цены и доступность.

## Что нужно исправить до реальных продаж

P0 означает блокер запуска магазина; P1 — существенный дефект; P2 — последующее улучшение. Ниже перечислены **оставшиеся** задачи, если явно не указано обратное.

| Приоритет | Проблема и основание в коде | Необходимое изменение |
| --- | --- | --- |
| P0 | Заказы возвращаются без сохранения: `src/server/services/order-service.ts`, `src/app/api/v1/orders/route.ts` | БД, уникальные номера, транзакции и проверяемое получение заказа владельцем |
| P0 | Все 5 форм консультаций/контактов/подписки показывают успех без отправки: HomeView, AboutView, ShopCatalogView, ContactView, WorkshopsView | Реальные обработчики, серверная валидация, защита от спама, уведомления; до подключения — явная маркировка демо |
| P0 | Способы оплаты — симуляция, `online_demo` сразу ставит `demo_simulated_authorized` | Выбрать PSP, подключить оплату и подписанные идемпотентные webhook; не подтверждать оплату из интерфейса |
| P0 | Общего каталога и авторизованной CMS нет: `StoreProvider.tsx`, `AdminDemoView.tsx` | Серверное хранилище, вход владельца, проверка прав на всех операциях изменения |
| P0 | Все `isDemoPrice: true`; реальные остатки, тарифы и география доставки не заданы | Подтвердить цены, доступность, доставку и итоговую стоимость заказа |
| P0 | Юридические страницы — заглушки | Заполнить согласованные владельцем документы и данные продавца до коммерческого запуска |
| P1 | Интерфейс скрывает демо-характер: название DemoBanner осталось, но баннер не сообщает о демо; success-тексты обещают получение обращения | Честно обозначить все симуляции до подключения реальных сервисов |
| P1 | Два состояния цен/каталога/валют, описанные выше | Единый серверный источник и понятная обработка изменившейся цены |
| P1 | Известные уязвимые зависимости по `npm audit --omit=dev` | Обновление с проверкой совместимости; детали ниже |
| P1 | Публичный POST заказа читает весь JSON до валидации; нет ограничения размера тела и частоты запросов | Ограничения на уровне приложения/прокси и контроль повторных запросов |
| P1 | `available` не запрещает добавление в корзину/быстрый заказ и не учитывается надписью In Stock в ProductDetailView/ProductCard | Отключать недоступные действия, удалять/помечать неактуальные позиции; серверную проверку сохранить |
| P1 | Номер заказа — случайный четырёхзначный суффикс, без БД и гарантии уникальности | Генерация уникального номера и ограничение уникальности на стороне БД |
| P1 | Контакты/адреса/история лежат в localStorage вместе с состоянием магазина | Определить срок хранения, удаление, минимизацию локальных данных и серверную модель доступа |
| P1 | localStorage проверяется в основном через `Array.isArray`, без проверки структуры записей | Схемы и версии сохранённого состояния; восстановление повреждённых записей; обработка переполнения |
| P1 | При отсутствии выбранного варианта wishlist/account подставляют первый цвет | Не заменять сохранённый цвет другим; показать недоступность и предложить выбор |
| P1 | Отслеживание принимает пустой контакт, а непустой сравнивает через `includes`; трек-коды создаются искусственно | При реальной интеграции — точная проверка контакта/защищённый токен, серверный поиск, реальные события перевозчика |
| P1 | Админка принимает URL фото, но `next/image` не настроен для внешних хостов; загрузки/хранения файлов нет | Контролируемый media upload, разрешённые источники, проверка URL и метаданных изображения |
| P2 | `SilhouetteVisualizer.tsx` существует, но нигде не используется; `initialView` не влияет на карточку | Подключить согласованный 2D-просмотр или убрать устаревшие обещания из документации; размеры не выдумывать |
| P2 | Некоторые alt/aria и подписи админки остаются английскими; модальные окна без полного управления фокусом | Завершить локализацию, удержание/возврат фокуса, клавиатурное управление и связи ошибок с полями |
| P2 | CSS учитывает reduced motion, но JS-таймер hero продолжает менять слайды; нет кнопки паузы | Учитывать предпочтение движения в JS и добавить паузу слайдера |
| P2 | Полный seed-каталог и изменения CMS входят в общий клиентский StoreProvider | Отделить клиентское состояние корзины/предпочтений от серверного каталога и CMS |
| P2 | Для большинства UI-сценариев нет автоматических браузерных тестов и CI; исходно было всего 9 unit-тестов | Добавить проверки покупки, смены языка, недоступных цветов и публикации CMS после появления реального сервера |
| P2 | Нет .dockerignore, runner копирует весь node_modules, PostgreSQL использует пароль `changeme` по умолчанию | Подготовить production-контейнер, обязательные секреты, миграции, резервные копии, healthcheck и журнал ошибок |
| P2 | PRODUCT.md/README/DESIGN.md расходятся с текущим интерфейсом: палитра, 2D, явные demo-обозначения | Согласовать документацию с фактическим продуктом |

Подтверждения владельца требуют тексты о водостойкости, «1000+ клиентов», точном месте производства и всемирной доставке. PRODUCT.md упоминает владельца в Дублине, а нынешние словари — производство/отправку из Польши. По исходникам нельзя установить, какие формулировки актуальны; в новые SEO-описания неподтверждённые достижения и свойства не добавлялись.

## Проверка зависимостей

`npm audit --omit=dev` сообщил о 3 затронутых пакетах: 2 high и 1 moderate, critical — 0. Это результат проверки установленного дерева, а не доказательство эксплуатации сайта.

| Пакет | Установленная версия | Результат |
| --- | --- | --- |
| `zod` | 3.25.76 | high: обработка слишком больших коллекций может исчерпать память |
| `next/node_modules/postcss` | 8.4.31 | high: обработка CSS/source maps с контролируемыми извне ссылками; также другие связанные advisory |
| `next` | 15.5.29 | moderate как зависимый от уязвимого PostCSS |

Прямой `postcss` установлен в версии 8.5.33, но это не заменяет вложенную копию внутри Next.js. Для PostCSS применимость зависит от обработки недоверенного CSS/source maps; публичная загрузка CSS в этом проекте не обнаружена. Для Zod существенен открытый JSON POST без ограничения размера тела. Нагрузочная эксплуатация не выполнялась.

Ссылки на первичные записи: [Zod](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5), [PostCSS: source maps](https://github.com/advisories/GHSA-r28c-9q8g-f849), [PostCSS: незавершённое исправление](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp).

Автоматический `npm audit fix --force` не запускался: предложенные исправления включают смену основных версий Next.js и Zod. Обновление зависимостей и проверка совместимости остаются отдельной задачей.

## Что исправлено в этой работе

1. Общая SEO-конфигурация `src/lib/seo.ts` использует будущий домен `https://tawios.pl`, проверяет корректность origin и поддерживает переменные окружения.
2. Отдельные title/description, canonical, hreflang четырёх языков и `x-default` заданы для страниц. Корзина/checkout раньше наследовали метаданные главной.
3. Open Graph и Twitter используют правильную страницу, локализованный текст и абсолютный адрес изображения; карточки товаров используют фото соответствующей модели.
4. `<html lang>` выдаётся сервером на нужном языке. Общий корневой layout заменён двумя корневыми layout для локализованных страниц и входных редиректов; статическая генерация сохранена. Переключение языка перезагружает документ, локальные данные сохраняются.
5. Добавлены Organization/WebSite на главной, исправлены абсолютные Product/BreadcrumbList URL и экранирование JSON-LD. Фиктивные `Offer`, цены и безусловный `InStock` удалены.
6. В sitemap для запуска включены только 52 публичных URL: 5 типов страниц + 8 товаров × 4 языка, с языковыми альтернативами и изображениями товаров. Убран ложный `lastModified`, который раньше менялся при каждой генерации.
7. Профиль, избранное, корзина, checkout, tracking, admin и юридические заглушки получили `noindex`. API возвращают `X-Robots-Tag: noindex, nofollow` и `Cache-Control: no-store`.
8. Индексация демо по умолчанию закрыта настройкой `SITE_INDEXABLE=false`; sitemap в демо пустой. HTML остаётся доступен роботам для чтения `noindex`.
9. Исходные draft-товары исключены из серверного поиска карточки и статических параметров: прямой URL отдаёт 404.
10. Любой выдуманный `TW-*` больше не превращается в демонстрационный заказ. Сохранились только два явно предусмотренных примера и локальные заказы.
11. RevealCard не прячет серверный контент до запуска JavaScript; анимация включается как улучшение только для блоков ниже первого экрана.
12. Добавлены `.env.example`, передача SEO-параметров в Docker build/runtime, передача DOMAIN в Caddy и инструкции запуска.
13. Добавлены 16 SEO-тестов и повторяемый локальный обход `npm run audit:site`.

Product без Offer/Review/AggregateRating пока не претендует на расширенный товарный сниппет Google. Реальные предложения нужно добавить после подключения достоверных цен, наличия и checkout; рейтинги и отзывы придумывать нельзя. Основание: [правила Product](https://developers.google.com/search/docs/appearance/structured-data/product-snippet). Языковые альтернативы настроены по [рекомендациям Google](https://developers.google.com/search/docs/specialty/international/localized-versions), метаданные — через [официальный Metadata API Next.js](https://nextjs.org/docs/15/app/api-reference/functions/generate-metadata).

## Проверки и их границы

- `npm test`: 25 тестов, все прошли (9 существовавших + 16 новых).
- `npm run lint`, `npm run typecheck`, `git diff --check`: прошли.
- Production-сборка для режима запуска `SITE_INDEXABLE=true` прошла; статическая генерация сохранена.
- Обычная сборка демо с выключенной индексацией прошла.
- HTTP-обход режима запуска: 92 страницы на четырёх языках, 80 уникальных внутренних путей, 44 ссылки на локальные изображения, 8 опубликованных товаров — ошибок нет. Проверены h1, title, robots, canonical, hreflang, Open Graph, Twitter, JSON-LD, sitemap, query-canonical, redirect и 404 для черновиков/неизвестных товаров/неверной локали.
- Такой же HTTP-обход демо-сборки: все 92 страницы имеют `noindex`, sitemap пустой; ошибок нет.
- API: успешный demo-request, пересчёт цены на сервере, отклонение пустой корзины, неизвестного варианта и online-checkout без адреса.
- В браузере проверены главная, поиск, фильтр рюкзаков, переключение языка с сохранением фильтра и избранного, выбор цвета, корзина, demo-request и отслеживание неизвестного/примерного заказа. На просмотренных главной 1440 px и каталоге 390 px горизонтального переполнения не обнаружено; в проверенной сессии ошибок/предупреждений консоли нет.

Не проводились реальные платежи/возвраты, отправка писем, проверка доставляемости почты, доступность VPS, TLS/DNS, полная проверка WCAG, нагрузочные испытания, Lighthouse/полевые Core Web Vitals и внешняя проверка Google Rich Results/Search Console. Исправление технического SEO само по себе не подтверждает индексацию или позиции в поиске.

Повторить локальный обход:

```bash
# Терминал 1: режим будущего запуска
SITE_INDEXABLE=true npm run build
SITE_INDEXABLE=true npm run start -- --hostname 127.0.0.1 --port 3100

# Терминал 2
npm run audit:site

# Для сборки с SITE_INDEXABLE=false:
npm run audit:site -- http://127.0.0.1:3100 --preview
```

## Порядок запуска

1. Подтвердить реальные цены, доступность, страну работы, географию и тарифы доставки, основной язык и реквизиты продавца.
2. Соединить CMS и магазин с одной БД; внедрить вход владельца и сохранение заказов.
3. Подключить заявки/уведомления. Выбрать первый реальный сценарий: заявка с ручным подтверждением либо полноценная онлайн-оплата.
4. Завершить необходимые документы, устранить P1-дефекты и обновить уязвимые зависимости с тестированием.
5. Купить/подключить tawios.pl, настроить DNS/TLS и редирект альтернативного хоста на основной.
6. Для публичной сборки выставить `NEXT_PUBLIC_SITE_URL=https://tawios.pl`, `SITE_INDEXABLE=true`, при необходимости `GOOGLE_SITE_VERIFICATION`; пересобрать и развернуть.
7. Проверить опубликованный HTML/robots/sitemap, подтвердить домен в Search Console, отправить sitemap, выполнить проверки реального оформления заказа и мониторинга.

Домен, Search Console, платёжные сервисы, почта и production-сервер в рамках локального аудита не подключались. SEO в коде подготовлено, демо-функции перечислены, коммерческие интеграции остаются открытыми задачами.


## Firebase integration follow-up

Shared catalog persistence, owner Google authentication, protected admin APIs,
order requests, inquiries, profiles and account order history are now implemented
in the Firebase backend. See [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) for activation
and the precise remaining demo features. Earlier findings describe the original
demo; payments, notifications, uploads, legal documents and carrier integration
still require work. The original browser demo remains available explicitly.

Validation of the Firebase follow-up: production build; 31 unit tests; 7 Auth /
Firestore emulator integration tests; read-only HTTP audit of all 92 localized
pages, 80 internal links and 44 source images. Runtime search-parameter pages
explicitly use dynamic rendering to avoid Next.js static-to-dynamic errors.
`npm audit --omit=dev` reports 0 vulnerabilities. The full audit still reports
14 findings (13 moderate, 1 high) in Firebase CLI development dependencies;
resolving them needs upstream CLI updates / separate compatibility review.
No automatic major dependency downgrade was applied. The CLI is used for local
emulator verification, not by the application's request handlers.

Live project `tawios`: initial catalog created (create-only seed), Firestore deny-all
client rules published, server connection verified. The owner's UID is configured
locally. Real Google sign-in and UI saving were verified as described below. No
test orders were inserted into the live database by the production HTTP audit.
Netlify publication remains pending.


## Реальная проверка админки — 13.12.2026

При проверке через браузер обнаружен дефект: чтение каталога работало, но
сохранение возвращало `403 ORIGIN_NOT_ALLOWED`. Next.js формирует внутренний URL
с `localhost`, хотя браузер запрашивает `127.0.0.1`. Проверка ошибочно сравнивала
Origin с этим внутренним адресом. Теперь она использует фактический заголовок
Host и серверный протокол; чужие домены, порты, протоколы и поддельный
X-Forwarded-Host по-прежнему отклоняются.

Через реальный Google-вход владельца и кнопку «Зберегти зміни» проверены:

- короткое описание и цена первой модели: 420 → 421 PLN;
- сохранение значений после полной перезагрузки редактора;
- отображение нового описания и цены на карточке товара и в публичном API;
- редактирование характеристики, курса EUR и ссылки Instagram;
- публикация черновика `crescent-hobo-bag`: карточка стала доступной на сайте;
- возврат модели в черновик и восстановление всех тестовых полей через интерфейс.

Независимое чтение Firestore подтвердило все шесть тестовых изменений. После
отката весь документ каталога сравнён с локальной резервной копией: данные
полностью совпадают, отличается только счётчик ревизии (0 → 3). Исходные
420 PLN, курс EUR 0.232 и восемь опубликованных моделей восстановлены.

Добавлены регрессионные проверки несовпадения внутреннего URL и Host. Интеграционные
тесты теперь также отправляют реальные Origin/Host. Прошли 33 обычных теста и
7 проверок эмулятора. Проверка не охватывает загрузку файлов и платежи — они
по-прежнему не реализованы. Добавление новых цветовых вариантов и создание новых
валют через браузер в этой проверке не выполнялись.


## Цвета и фото — дополнение 13.12.2026

Добавлено удаление цвета крестиком, отмена последнего удаления и защита последнего
варианта. Удаление отдельных фото доступно без hover. Ручной URL заменён выбором
нескольких файлов и drag-and-drop: для нового цвета и существующей галереи.
Интерфейс переведён на UK/PL/EN/DE; показывает прогресс и ошибки.

Подготовлена прямая загрузка в Cloudinary по подписи владельца. Сервер не подписывает
произвольные параметры, не разрешает перезапись файлов. Валидация каталога и Next Image
разрешают только папку каталога настроенного аккаунта. Поддержаны файлы до 10 МБ,
WebP-конвертация, уменьшение размера, максимум 30 фото на цвет.

В живом браузере проверены удаление цвета и точная отмена (кнопка сохранения снова
неактивна), открытие выбора нескольких файлов, сообщение о неподключённом хранилище.
После подключения настроек Cloudinary проведена реальная проверка: новый цвет с
фото создан и сохранён, его фото показано на витрине; в галерею добавлены ещё два
файла одновременно, включая HEIC. Все три фото преобразованы в WebP и остались
после полной перезагрузки админки. Подключение подтверждено.
Файлы в Cloudinary не удаляются физически при удалении из каталога. Это сохраняет
возможность отмены и фото в истории заказов; очистка неиспользуемых файлов ручная.


При живой проверке исправлены два дефекта: для хранения WebP нужен отдельный
параметр Upload API `format=webp` (при `allowed_formats` исходный JPG сохранялся
без преобразования); индикатор несохранённых изменений теперь сравнивает содержимое
без учёта порядка ключей объекта после серверной валидации. Порядок цветов и фото
в массивах по-прежнему учитывается. На второй случай добавлен регрессионный тест.

Тестовый цвет удалён через крестик и сохранение. Каталог независимо прочитан из
Firestore и сравнен с копией перед проверкой: все данные совпадают, кроме ревизии
4 → 7. Защита последнего цвета проверена на модели гобеленового кошелька.
Прошли 38 обычных тестов, 9 тестов Firebase-эмулятора и production build. Секрет
Cloudinary отсутствует в клиентских файлах сборки; `.env.local` исключён из Git.


## Сбой preview на Netlify — 13.12.2026

На `https://tawios.netlify.app` главная, about и contact отвечали 200, а shop,
карточка товара, checkout, admin и API каталога — 500. Лог функции показал
`ERR_REQUIRE_ESM`: `jwks-rsa/src/utils.js` вызывает `require('jose')`, а jose 6
поставляется только как ES-модуль. Ошибка воспроизведена локально командой
`node --no-experimental-require-module -e "require('firebase-admin/auth')"`.
Добавлен ограниченный override jose 5 для jwks-rsa и регрессионный тест,
проверяющий криптографическую подпись при ограничениях Lambda.

HTML опубликованной главной также содержал `backend=demo` и seed-ревизию 0:
для рабочего магазина нужно отдельно импортировать серверные и публичные
переменные Firebase/Cloudinary в Netlify и выполнить новую сборку. Секреты
остаются в приватных локальных файлах; раздел заказов в разработке в hotfix
не включается. Успех локальных проверок не заменяет проверку нового deploy.

## Коллекции EVERYDAY / ELEGANT / TRENDY — 15.12.2026

Добавлены три блока на главной, полные польские тексты клиентки и переводы
для UK/EN/DE. Подборки открываются через `/shop?collection=…`; фильтры по
стилю и форме объединяются, сохраняются в URL и при смене языка. Сброс
очищает оба фильтра. Черновики не попадают в публичные результаты.

Начальное распределение опубликованных моделей: EVERYDAY — 7, ELEGANT — 2,
TRENDY — 4. Стёганая сумка и круглая crossbody входят в ELEGANT; слинги,
рюкзаки, saddle и кошелёк покрывают повседневные задачи. Выразительные формы,
bouclé, контрастные цвета и металлическое кольцо выделены в TRENDY.
Черновики crescent hobo и structured belt тоже получили назначения,
сохранив статус черновиков.

В карточке товара админки появились три галочки. `collections` — необязательное
поле для совместимости с текущей базой. Для старых записей назначения
вычисляются без записи в Firestore; публичный API возвращает вычисленные
значения. Явный пустой массив исключает модель из всех подборок, но оставляет
её в каталоге. При сохранении проверяются допустимые значения и уникальность.
Галочки доступны после загрузки состояния, чтобы ранний ввод не перезаписывался
сохранёнными данными браузера.

Проверены 43 unit-теста, 10 интеграционных тестов Firebase-эмулятора,
production build, 92 страницы, 80 ссылок и 44 локальных изображения.
Проверены серверные результаты всех 12 сочетаний языка и коллекции,
совместные фильтры, перезагрузка, история переходов и мобильная ширина 390px.
Предпросмотр использует локальный каталог; реальная база не мигрируется.
Перед редактированием коллекций в рабочей админке нужно дождаться нового deploy.

## 16 December 2026 — collection-first catalog preview

- Replaced the mixed `/shop` entry with four collection choices. EVERYDAY and TRENDY have separate subcategories; ELEGANT and SALE show their products directly. Switching collections clears the previous subcategory. Header and hero prioritize Catalog, then Order request.
- Removed public workshop navigation and the homepage workshop block. Old workshop routes redirect to Catalog. Simplified the homepage to the hero, collection choices, short atelier story and three relevant FAQ entries.
- Changed effective model assignment to one primary collection, with compatibility for legacy Firestore documents. Admin edits use one collection and a dependent subcategory selector. Migration preserves IDs, variants, photos and current prices; remote save updates the local comparison snapshot to the normalized data.
- Added previous-price validation and SALE display. The authoritative selling price remains `basePricePln` throughout cart and server-side order calculations. SALE is an additional merchandising view; it does not change primary membership.
- Scoped product recommendations, previous/next navigation, recently viewed suggestions and in-collection search to the selected primary collection.
- Added a separate order inquiry route using the existing protected submission service, with required-field validation and four-language copy. Live payment setup and the unfinished order-management work are outside this catalog change.
- Added an explicitly enabled, isolated demo preview with reference photos and illustrative discounts. Reference products are blocked by both UI/cart handling and order calculation; Firebase catalog saves reject preview products. No production Firestore documents were changed and no git push was performed.
- Working assumptions: ELEGANT includes elegant/evening models; Order opens a custom-order inquiry; SALE products remain in their primary collection. Small bags includes accessories to retain the existing wallet without mislabelling it as a bag.
- Local production build passed. Unit tests: 47; Firebase emulator integration tests: 10. HTTP audit checked 120 pages, 108 internal links and 44 image references with no failures. Browser checks cover collection switching, subcategories, sale/cart price consistency, inquiry validation/submission and mobile language switching with URL state retained.

Final normal-catalog verification: production build without reference products passed; HTTP audit checked 108 pages, 96 internal links and collection/subcategory deep links with no failures. The separately running dev preview remains on port 3000.

### Homepage restoration requested after review

Restored the original three-photo hero with automatic 5.5-second crossfades and manual pagination, the full two-column FAQ layout with four questions and contact action, the six-photo Instagram section, and the original consultation form. The obsolete workshop FAQ was replaced with the current ordering flow in all four languages. Restored Home in desktop navigation. Removed the added hero/catalog/collection/order-section eyebrows. The collection-first catalog remains in place. Typecheck and lint passed; browser checks verified manual/automatic slides, accordion interaction and inquiry validation/submission in the isolated local demo. No push or Firebase write was performed.

## 16 December 2026 — direct catalog entry and copy placement

Removed the intermediate collection selection page: `/[locale]/shop` now redirects directly to EVERYDAY, preserving legacy collection/filter links. Kept the agreed subcategories and four collection tabs. Moved the short collection heading above the tabs and full descriptions below the products, removed the technical preview notice, and restored the original custom-order section beneath the catalog using the same form as `/order`. Removed the redirect-only catalog entry from the sitemap.

Validation: lint, typecheck, 47 unit tests and the production build passed. The local production HTTP audit checked 104 pages, 96 internal links and 46 image references with no failures, including direct entry, legacy redirects and collection/subcategory results in all four languages. Browser checks verified switching collections, mobile width without horizontal overflow, required-field errors and successful demo inquiry submission. No Firebase writes or git push were performed.

## 16 December 2026 — cart drawer

Removed the standalone cart view and the duplicate cart-page button from the drawer. Legacy `/[locale]/cart` URLs redirect to the catalog. Extracted the existing seven footer payment badges into a shared component and added one responsive row at the bottom of the drawer, including its empty state. Checkout still opens directly from the drawer; payment integration is unchanged. Lint and typecheck passed. Browser checks verified quantity changes, totals, checkout navigation and the mobile badge row; the old cart route returned HTTP 308. No push was performed.

## 16 December 2026 — standard delivery checkout

Replaced the checkout mode switch with one standard order flow, a searchable localized country dropdown and required delivery fields. The desktop summary shows the selected variant's photo, quantity and authoritative PLN total. Card, BLIK and wallet are selectable preferences saved with `orderMode: standard` and displayed in confirmation, profile and owner submissions. No payment is authorised or charged; delivery costs still require confirmation. Legacy order types remain compatible.

Validation: 51 unit tests, 11 Firebase emulator integration tests, production build and an HTTP audit of 100 pages passed. The integration test independently read the stored standard guest order, its complete address, BLIK preference and unpaid status, and verified the retry reused the same order. Browser checks covered country search by English name, keyboard selection, empty search results, required fields, successful demo submission and responsive widths. No live Firebase documents were modified and no push was performed.

## 16 December 2026 — collection links and photo selection

Renamed storefront navigation and collection-return links to Collections in all four languages. Removed the added example badges, name suffixes and explanatory lines from product cards; reference details and the order restriction remain on the product pages. Existing local preview names refresh without resetting the cart or profile.

Visually reviewed 44 original client images and 37 prepared product photos. Selected a sand backpack for EVERYDAY, the black quilted bag for ELEGANT, the navy ring backpack for TRENDY, and the terracotta sling for SALE. The custom-order photo now follows the collection; the Instagram strip uses six client bag photos. No new internet images were downloaded and no Firebase data was changed.

## 16 December 2026 — contemporary evening-bag references

Replaced both museum references with contemporary Pexels photos: an embellished light clutch (Zulfugar Karimov, photo 33198025) and a black frame evening bag (Yelena from Pexels, photo 35697360). Reviewed the photos and the Pexels license; retained source/author/license links and the review date in `public/images/preview/credits.json`. The photos were resized and converted to WebP without changing their colours or content. Removed the old museum files and updated the product names and PDP source links. Existing preview sessions refresh these two non-orderable reference records while preserving cart, profile and other local data.

The references remain local-preview-only and cannot be ordered. The other preview collections contain EVERYDAY 5 models (1 backpack, 2 bags, 2 small bags/accessories), TRENDY 3 models (one per subcategory), and SALE 2 models. Typecheck, lint and all 51 unit tests passed; the existing reference checkout rejection test still passes. Browser checks verified loaded images, framing, attribution and disabled purchase actions. No Firebase writes or git push were performed.

## 16 December 2026 — mobile layout review

Reviewed the storefront in browser viewports of 320, 375, 390, 430 and 768 pixels. The initial 320px pass covered Home, EVERYDAY, product detail, checkout, account, contact, about, tracking, wishlist, custom order and delivery information. Additional checks covered Ukrainian pages, German product/checkout/contact copy and the English custom-order form. No document-level horizontal overflow remained on the checked pages. This was browser viewport testing, not testing on physical phones.

Fixed the search panel extending beyond the left edge on narrow screens; it now uses the header width below the desktop breakpoint and has a bounded, scrollable result list. Enlarged header, cart, product navigation and quick-add targets; colour swatches retain their visual size with larger separate touch areas. Product prices and swatches stack on phones/tablets. Form text is 16px below 1024px to improve readability and avoid iOS focus zoom. The cart locks background scrolling, keeps its items scrollable and respects the bottom safe area; the product quick-buy bar also respects the safe area. On mobile, checkout shows the selected product photo and summary before the form; desktop retains the right-hand summary.

Browser interaction checks passed for search filtering, language and currency dropdowns, mobile language navigation, cart quantity/totals and checkout navigation, country filtering/selection, payment preference selection, product colours and gallery enlargement. Lint, typecheck, 51 unit tests and the final production build passed. No live orders were submitted, Firebase data was not modified and no git push was performed. The local preview remains on port 3000.

## 16 December 2026 — order entry and homepage cover

Replaced the separate order inquiry page with the standard shopping flow. Homepage, footer and mobile-menu Order links open the cart drawer in place when empty, and navigate directly to checkout when populated. Legacy `/[locale]/order` links redirect to checkout; the initial empty-cart check waits for persisted cart hydration and opens the drawer once, so closing it or completing an order does not reopen it. The custom-sewing form remains beneath collections. Removed the obsolete page component/copy and redirect URL from the sitemap, with the SEO check updated accordingly.

Desktop navigation now contains Home, Collections and Tracking. Mobile navigation retains Order alongside Tracking. Replaced the EVERYDAY lifestyle cover with the existing slate-blue round bag photographed against a neutral grey background.

Validation: lint, typecheck, 51 unit tests and production build passed. The local production HTTP audit checked 96 pages, 96 internal links and 44 image references with no failures, including legacy order redirects in four languages. Browser checks verified populated/empty order entry on desktop and mobile, menu-to-cart scroll locking and closing, the empty legacy route and the loaded cover. The temporary local cart item was restored after testing. No push or live Firebase writes were performed.

## 16 December 2026 — compact mobile catalog

Refined the catalog below 640px after the client's screenshot review. The collection name and tagline now use a compact two-line heading, four evenly spaced collection tabs, and one row of native category/sort selectors instead of wrapping category pills and a separate sort row. Kept all existing categories and options. Reduced vertical spacing and the mobile card gap; the first product row starts around 338px from the top at a 390px viewport. Desktop retains its heading, category pills and sort layout.

Reduced the visible mobile wishlist/quick-add circles to 32px while retaining 44px touch targets. The mobile currency symbol now sits in a small circular badge instead of an oversized oval. Fixed RevealCard retaining its hidden state when sorting moved an unrevealed product into the first viewport.

Validated 320px, 390px and 430px mobile layouts and the 1440px desktop layout in the browser. Native category selection updates the URL and product results; sorting changes the product order and leaves visible cards opaque. Checked the collection without subcategories as well. No document-level horizontal overflow was observed. Lint, typecheck, diff checks and the final production build passed. No push or Firebase writes were performed.

## 16 December 2026 — custom mobile filter menus

Replaced the two mobile native selectors with a shared styled dropdown: full-width bounded popup, wrapped option labels, selected checkmark, rotating chevron and one open menu at a time. Added listbox/option semantics, keyboard arrow navigation, Home/End and Escape with trigger focus restoration. Menus dismiss on an outside pointer action and selection; category URLs and sort state keep their existing behaviour. Desktop controls remain as before.

Removed the previous-model / collection-grid / next-model pill from product pages on all screen sizes. Kept the breadcrumb collection link and product photo gallery controls.

Validation: lint, typecheck, diff checks and production build passed. Browser checks verified category URL/results, descending price order, keyboard selection, Escape focus restoration, outside dismissal, switching menus and the full popup width at 320px. Confirmed the product breadcrumb has only Home and collection links at mobile and desktop widths. No push or Firebase writes were performed.

## Release scope — 16 December 2026

The requested main-branch release includes the reviewed storefront, catalog/admin catalog fields, standard checkout, mobile refinements and photo references. Incomplete extended order-management API/types/status work is preserved locally and excluded from this release. The released order status model remains compatible with the existing management UI. Payment selection records a preference only; a live payment gateway is not connected. Reference products remain isolated to the local preview and no production Firebase catalog migration is part of the git push.

## 16 December 2026 — Netlify review catalog parity

Enabled `NEXT_PUBLIC_CATALOG_PREVIEW` in Netlify's production build context at the user's request to show the same review catalog online. Public Firebase reads apply the read-only preview overlay, and reference product pages resolve through the same public catalog. Admin APIs and order calculations continue reading the original Firebase records. No catalog, price or order documents are migrated by this change.

Firebase sessions retain the normal cart/wishlist storage key when examples are displayed; only the isolated local demo uses the separate preview storage key.

The overlay adds the two licensed evening references and the client-photo hobo example, plus fallback SALE previous prices for two existing products. It preserves current owner names, prices, discounts and assignments; repeated application does not duplicate products. A published real hobo suppresses the example duplicate, and references remain available if an underlying template is removed. Reference models cannot be purchased, remain noindex and are excluded from the sitemap. The review flag can be disabled for the final store launch.

Validation: 54 unit tests passed. All 12 Firebase emulator integration tests passed, including unchanged owner catalog reads, successful admin saves while the review overlay is enabled and rejection of reference orders without creating order records. Only the local `demo-tawios` emulator was written during testing.

The exact staged release also passed lint, typecheck and a production build with the Netlify review flag. Running that compiled build without the flag in the runtime environment still exposed 11 products, confirming the build-time flag is retained. The local production HTTP audit checked 108 pages, 108 internal links and 44 image references with no failures.
