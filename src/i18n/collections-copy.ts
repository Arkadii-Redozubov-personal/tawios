import type { Locale, ProductCollection } from '@/lib/types';

interface CollectionText {
  tagline: string;
  title: string;
  summary: string;
  description: string;
}
interface CollectionsCopy {
  label: string;
  heading: string;
  intro: string;
  view: string;
  all: string;
  filter: string;
  reset: string;
  adminHint: string;
  items: Record<ProductCollection, CollectionText>;
}

export const COLLECTIONS_COPY: Record<Locale, CollectionsCopy> = {
  pl: {
    label: 'Kolekcje według stylu', heading: 'Znajdź swój styl',
    intro: 'Na co dzień, na wyjątkowe wyjście lub jako wyrazisty akcent. Wybierz torebkę dla siebie.',
    view: 'Zobacz kolekcję', all: 'Wszystkie kolekcje', filter: 'Kolekcja', reset: 'Wyczyść filtry',
    adminHint: 'Wybierz jedną lub kilka kolekcji. Bez zaznaczenia model pozostanie wyłącznie w pełnym katalogu i swojej kategorii fasonu.',
    items: {
      everyday: {
        tagline: 'Na każdy dzień', title: 'Styl na każdy dzień',
        summary: 'Wygoda, funkcjonalność i ponadczasowy design. Do pracy, na zakupy i spontaniczne wyjścia.',
        description: 'Poznaj torebki, które łączą wygodę, funkcjonalność i ponadczasowy design. Idealne na co dzień - do pracy, na zakupy, spotkania i spontaniczne wyjścia. Praktyczne, uniwersalne i zawsze stylowe.',
      },
      elegant: {
        tagline: 'Ponadczasowa elegancja', title: 'Ponadczasowa elegancja',
        summary: 'Wyrafinowane fasony, subtelne detale i klasyczne wzornictwo na wyjątkowe okazje.',
        description: 'Torebki dla kobiet ceniących elegancję, subtelność i ponadczasowy styl. Wyrafinowane fasony, starannie dobrane detale i klasyczne wzornictwo, które podkreślą charakter każdej stylizacji. Idealne na wyjątkowe okazje i eleganckie wyjścia.',
      },
      trendy: {
        tagline: 'Bądź na czasie', title: 'Bądź na czasie',
        summary: 'Modne fasony, oryginalne detale i wyjątkowe faktury, które podkreślą Twój indywidualny styl.',
        description: 'Odkryj torebki inspirowane najnowszymi trendami. Modne fasony, oryginalne detale i wyjątkowy design dla kobiet, które lubią się wyróżniać. Wybierz model, który podkreśli Twój indywidualny styl i doda charakteru każdej stylizacji.',
      },
    },
  },
  uk: {
    label: 'Колекції за стилем', heading: 'Знайдіть свій стиль',
    intro: 'На щодень, для особливого виходу або як виразний акцент. Оберіть сумку для себе.',
    view: 'Переглянути колекцію', all: 'Усі колекції', filter: 'Колекція', reset: 'Скинути фільтри',
    adminHint: 'Оберіть одну або кілька колекцій. Без позначок модель залишиться лише в повному каталозі та своїй категорії за формою.',
    items: {
      everyday: {
        tagline: 'На кожен день', title: 'Стиль на кожен день',
        summary: 'Зручність, функціональність і позачасовий дизайн. Для роботи, покупок і спонтанних прогулянок.',
        description: 'Познайомтеся із сумками, що поєднують зручність, функціональність і позачасовий дизайн. Ідеальні на щодень — для роботи, покупок, зустрічей і спонтанних виходів. Практичні, універсальні й завжди стильні.',
      },
      elegant: {
        tagline: 'Позачасова елегантність', title: 'Позачасова елегантність',
        summary: 'Вишукані форми, делікатні деталі та класичний дизайн для особливих нагод.',
        description: 'Сумки для жінок, які цінують елегантність, витонченість і позачасовий стиль. Вишукані форми, ретельно дібрані деталі та класичний дизайн підкреслять характер кожного образу. Ідеальні для особливих нагод та елегантних виходів.',
      },
      trendy: {
        tagline: 'Будьте в тренді', title: 'Будьте в тренді',
        summary: 'Актуальні форми, оригінальні деталі та виразні фактури для вашого індивідуального стилю.',
        description: 'Відкрийте для себе сумки, натхненні найновішими тенденціями. Модні форми, оригінальні деталі та особливий дизайн для жінок, які люблять вирізнятися. Оберіть модель, що підкреслить ваш індивідуальний стиль і додасть характеру кожному образу.',
      },
    },
  },
  en: {
    label: 'Collections by style', heading: 'Find your style',
    intro: 'For everyday plans, special occasions or a bold finishing touch. Find the bag that suits you.',
    view: 'Explore the collection', all: 'All collections', filter: 'Collection', reset: 'Clear filters',
    adminHint: 'Choose one or more collections. With none selected, the model will appear only in the full catalog and its silhouette category.',
    items: {
      everyday: {
        tagline: 'For every day', title: 'Style for every day',
        summary: 'Comfort, practicality and timeless design. For work, shopping and spontaneous outings.',
        description: 'Discover bags that combine comfort, functionality and timeless design. Perfect for everyday life — work, shopping, meeting friends and spontaneous outings. Practical, versatile and always stylish.',
      },
      elegant: {
        tagline: 'Timeless elegance', title: 'Timeless elegance',
        summary: 'Refined shapes, subtle details and classic design for special occasions.',
        description: 'Bags for women who value elegance, subtlety and timeless style. Refined shapes, carefully chosen details and classic design bring character to every outfit. Perfect for special occasions and elegant evenings out.',
      },
      trendy: {
        tagline: 'Stay on trend', title: 'Stay on trend',
        summary: 'Modern shapes, original details and distinctive textures that express your individual style.',
        description: 'Discover bags inspired by the latest trends. Fashionable shapes, original details and distinctive design for women who like to stand out. Choose a model that expresses your individual style and brings character to every outfit.',
      },
    },
  },
  de: {
    label: 'Kollektionen nach Stil', heading: 'Finden Sie Ihren Stil',
    intro: 'Für den Alltag, besondere Anlässe oder einen ausdrucksstarken Akzent. Finden Sie Ihre Tasche.',
    view: 'Kollektion entdecken', all: 'Alle Kollektionen', filter: 'Kollektion', reset: 'Filter zurücksetzen',
    adminHint: 'Wählen Sie eine oder mehrere Kollektionen. Ohne Auswahl erscheint das Modell nur im gesamten Katalog und in seiner Formkategorie.',
    items: {
      everyday: {
        tagline: 'Für jeden Tag', title: 'Stil für jeden Tag',
        summary: 'Komfort, Funktionalität und zeitloses Design. Für die Arbeit, Einkäufe und spontane Ausflüge.',
        description: 'Entdecken Sie Taschen, die Komfort, Funktionalität und zeitloses Design vereinen. Ideal für jeden Tag — für die Arbeit, Einkäufe, Treffen und spontane Unternehmungen. Praktisch, vielseitig und immer stilvoll.',
      },
      elegant: {
        tagline: 'Zeitlose Eleganz', title: 'Zeitlose Eleganz',
        summary: 'Raffinierte Formen, dezente Details und klassisches Design für besondere Anlässe.',
        description: 'Taschen für Frauen, die Eleganz, dezente Details und zeitlosen Stil schätzen. Raffinierte Formen, sorgfältig ausgewählte Details und klassisches Design unterstreichen den Charakter jedes Outfits. Ideal für besondere Anlässe und elegante Auftritte.',
      },
      trendy: {
        tagline: 'Am Puls der Zeit', title: 'Am Puls der Zeit',
        summary: 'Moderne Formen, originelle Details und besondere Texturen für Ihren individuellen Stil.',
        description: 'Entdecken Sie Taschen, die von den neuesten Trends inspiriert sind. Modische Formen, originelle Details und ein besonderer Look für Frauen, die sich gerne abheben. Wählen Sie ein Modell, das Ihren individuellen Stil unterstreicht und jedem Outfit Charakter verleiht.',
      },
    },
  },
};
