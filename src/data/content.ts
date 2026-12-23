export type BookingFormat = 'lounge' | 'show' | 'private' | 'event';
export type BookingZone = 'hall' | 'chillout' | 'karaoke' | 'private' | 'event';
export type BookingStatus = 'pending' | 'confirmed' | 'declined' | 'cancelled';

export interface Direction {
  id: string;
  index: string;
  name: string;
  kicker: string;
  description: string;
  image: string;
  alt: string;
  tags: string[];
  zone: BookingZone;
  format: BookingFormat;
  cta?: { label: string; href: string };
}

export interface ShowEvent {
  id: string;
  title: string;
  date?: string;
  dateLabel: string;
  time: string;
  category: 'lounge' | 'show' | 'weekend' | 'private' | 'event';
  format: BookingFormat;
  description: string;
  image: string;
  video?: string;
  published?: boolean;
  order?: number;
  createdAt?: string;
}

export interface MenuItem {
  id: string;
  category: 'kitchen' | 'bar' | 'crazy' | 'hookah';
  name: string;
  description: string;
  price: string;
  section?: string;
  image?: string;
  isNew?: boolean;
  published?: boolean;
  order?: number;
}

export interface GalleryItem {
  id: string;
  type: 'photo' | 'video';
  url: string;
  poster?: string;
  caption: string;
  category: 'interior' | 'show' | 'artists' | 'bar';
  published?: boolean;
  order?: number;
}

export interface SiteContent {
  events: ShowEvent[];
  menu: MenuItem[];
  gallery: GalleryItem[];
  analytics?: { yandexMetrikaId?: string; googleAnalyticsId?: string };
}

export const BRAND = {
  name: '7 НЕБО',
  tagline: 'Выше привычного. Ближе к желаниям.',
  city: 'Донецк',
  address: 'Донецк, проспект Ильича, 99Б',
  age: '18+',
  phone: '+7 983 707-77-70',
  phoneHref: 'tel:+79837077770',
  instagram: '@7nebo_karaoke_show_club',
  instagramUrl: 'https://www.instagram.com/7nebo_karaoke_show_club/',
};

export const NAV_LINKS = [
  { href: '#philosophy', label: 'Философия' },
  { href: '#directions', label: 'Направления' },
  { href: '#show', label: 'Шоу и афиша' },
  { href: '#kitchen', label: 'Лаунж-бар' },
  { href: '/menu', label: 'Меню' },
  { href: '#karaoke', label: 'Караоке' },
  { href: '#private', label: 'Приватные зоны' },
  { href: '#interior', label: 'Интерьер' },
  { href: '#events', label: 'Мероприятия' },
];

// Горизонтальная шапка и навигация в футере: без «Философии» и «Направлений»,
// чтобы пункты помещались на экране. Оба раздела остаются на сайте и доступны
// из мобильного меню (NAV_LINKS).
export const PRIMARY_NAV_LINKS = NAV_LINKS.filter(
  (link) => link.href !== '#philosophy' && link.href !== '#directions',
);

export const FORMAT_LABELS: Record<BookingFormat, string> = {
  lounge: 'Ужин и караоке · 18:00–22:00',
  show: 'Кабаре-шоу · 22:00+',
  private: 'Приватный вечер / караоке-комната',
  event: 'Мероприятие / банкет',
};

export const FORMAT_SHORT: Record<BookingFormat, string> = {
  lounge: 'Ужин и караоке',
  show: 'Кабаре-шоу',
  private: 'Приватный вечер',
  event: 'Мероприятие',
};

export const ZONE_LABELS: Record<BookingZone, string> = {
  hall: 'Основной зал · 1-й этаж',
  chillout: 'Приватная зона · 2-й этаж',
  karaoke: 'Приватная караоке-комната · 2-й этаж',
  private: 'Приватная зона · 2-й этаж',
  event: 'Мероприятие · весь клуб',
};

export const ZONE_HINTS: Record<BookingZone, string> = {
  hall: 'До 60 гостей, мягкие зоны, бар и сцена',
  chillout: 'Одна из приватных зон второго этажа, перформансы лично для вас',
  karaoke: 'До 8 гостей · 10 000 ₽/час · минимум 2 часа',
  private: 'Приватные зоны второго этажа',
  event: 'Дни рождения, корпоративы, VIP-вечера — до 60 гостей',
};

export const TIME_SLOTS = ['18:00', '19:00', '20:00', '21:00', '22:00', '23:00'];

export const OCCASIONS = ['День рождения', 'Корпоратив', 'Мальчишник', 'Девичник', 'VIP-вечер', 'Просто красивый вечер'];

export const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'Ожидает подтверждения',
  confirmed: 'Подтверждена',
  declined: 'Отклонена',
  cancelled: 'Отменена',
};

export const DIRECTIONS: Direction[] = [
  {
    id: 'lounge-bar',
    index: '01',
    name: 'Лаунж-бар',
    kicker: 'Ужин и коктейли',
    description:
      'Европейская и паназиатская кухня, авторский бар и кальянное меню. Мягкие зоны первого этажа и неспешный ритм до 22:00.',
    image: '/images/bar.webp',
    alt: 'Барная стойка лаунж-бара 7 НЕБО в холодном свете',
    tags: ['Авторская кухня', 'Бар и кальяны', '18:00–22:00'],
    zone: 'hall',
    format: 'lounge',
  },
  {
    id: 'karaoke',
    index: '02',
    name: 'Караоке',
    kicker: 'Твоя сцена',
    description:
      'До 22:00 — открытый микрофон в основном зале в порядке очереди. После 22:00 — только по «Крейзи-меню». На втором этаже — приватные караоке-комнаты в аренду.',
    image: '/images/karaoke-poster-v2.webp',
    alt: 'Караоке-сцена клуба 7 НЕБО',
    tags: ['Открытый микрофон', 'Крейзи-меню', 'Комнаты 2-го этажа'],
    zone: 'karaoke',
    format: 'private',
  },
  {
    id: 'show-club',
    index: '03',
    name: 'Шоу-клуб',
    kicker: 'После 22:00',
    description:
      'С 22:00 основной зал переходит в шоу-режим: свет, музыка, кабаре-программа и интерактив с залом. Вход по билету или депозиту.',
    image: '/images/showgirls-floor.webp',
    alt: 'Кабаре-шоу клуба 7 НЕБО: костюмы, свет, хореография',
    tags: ['22:00+', 'Кабаре', '18+'],
    zone: 'hall',
    format: 'show',
  },
  {
    id: 'theater',
    index: '04',
    name: 'Театр',
    kicker: 'Театр вечера',
    description:
      'Театрализованные постановки в эстетике кабаре и бурлеска: костюмированные номера, хореография, драматургия света и живой вокал.',
    image: '/images/duo-doorway.webp',
    alt: 'Артистки театральных номеров клуба 7 НЕБО',
    tags: ['Кабаре', 'Хореография', 'Живой вокал'],
    zone: 'hall',
    format: 'show',
  },
  {
    id: 'go-go',
    index: '05',
    name: 'Go-Go',
    kicker: 'Пластика и свет',
    description:
      'Театрализованные Go-Go-номера — часть кабаре-шоу: сценические костюмы, хореография и драматический свет.',
    image: '/images/gogo-bar.webp',
    alt: 'Go-Go-шоу на барной стойке в клубе 7 НЕБО',
    tags: ['Шоу-клуб', 'Хореография'],
    zone: 'hall',
    format: 'show',
  },
  {
    id: 'chillout',
    index: '06',
    name: 'Приватные комнаты',
    kicker: 'Приватность',
    description:
      'Приватные караоке-комнаты и приватные зоны второго этажа. Перформансы здесь играют лично для вас — без лишних глаз и в вашем ритме.',
    image: '/images/chillout.webp',
    alt: 'Приватная зона второго этажа клуба 7 НЕБО',
    tags: ['2-й этаж', '10 000 ₽/час', 'Приватно'],
    zone: 'chillout',
    format: 'private',
  },
  {
    id: 'flirt',
    index: '07',
    name: 'Флирт-фактор',
    kicker: 'Интрига',
    description:
      'Интерактивное направление общения, знакомства и вечерних впечатлений. Соберите свой вечер в игровом компасе настроения.',
    image: '/images/portrait-cage.webp',
    alt: 'Портрет артистки шоу-клуба 7 НЕБО',
    tags: ['Знакомства', 'Игра', 'Впечатления'],
    zone: 'hall',
    format: 'show',
    cta: { label: 'Собрать свой вечер', href: '#flirt' },
  },
];

export const PHILOSOPHY_STATS = [
  { value: '400', unit: 'м²', label: 'общая площадь' },
  { value: '2', unit: 'этажа', label: 'две атмосферы' },
  { value: '60', unit: 'гостей', label: 'вместимость клуба' },
  { value: '2', unit: 'этажа', label: 'приватные комнаты на втором' },
];

export const SHOW_CARDS = [
  {
    title: 'Живой вокал',
    text: 'Каждый вечер — премьера и театрализованное шоу с живым вокалом.',
    image: '/images/showgirls-floor.webp',
    alt: 'Артистки кабаре-шоу 7 НЕБО на сцене',
  },
  {
    title: 'Костюм и образ',
    text: 'Сценические костюмы, хрусталь и свет, превращающие номер в мини-спектакль.',
    image: '/images/showgirls-chandelier.webp',
    alt: 'Артистки в костюмах с хрустальными канделябрами',
  },
  {
    title: 'Хореография',
    text: 'Профессиональные артисты, выверенная пластика и театрализованные Go-Go-номера.',
    image: '/images/gogo-solo.webp',
    alt: 'Go-Go-артистка в сценическом костюме',
  },
  {
    title: 'Твой вечер — главная роль',
    text: 'Каждый гость — главный герой. Сцена, свет и зал работают на одно впечатление.',
    image: '/images/showgirls-stairs.webp',
    alt: 'Артистки на парадной лестнице клуба',
  },
];

export const RESTAURANT_CARDS = [
  {
    id: 'kitchen',
    title: 'Кухня',
    subtitle: 'Европейская и паназиатская',
    text: 'Два кулинарных языка в одном меню: европейская классика и паназиатские акценты. Подача — часть атмосферы нео-барокко.',
  },
  {
    id: 'bar',
    title: 'Авторский бар',
    subtitle: 'Коктейли с характером',
    text: 'Барная карта авторских коктейлей с провокационной подачей. За стойкой — бармены, для которых напиток больше, чем рецепт.',
  },
  {
    id: 'hookah',
    title: 'Кальянное меню',
    subtitle: 'До и после 22:00',
    text: 'До 22:00 — в лаунж-зоне. После 22:00 кальяны подаются в специально отведённых зонах по согласованию с администрацией.',
  },
];

export const KARAOKE_CARDS = [
  {
    time: '18:00–22:00',
    title: 'Открытый микрофон',
    text: 'Пойте в основном зале в порядке очереди, пока клуб работает в формате «Ужин и караоке». Кухня, кальяны и бар — на месте.',
  },
  {
    time: '22:00+',
    title: 'Крейзи-меню',
    text: 'После смены формата караоке в основном зале доступно только по «Крейзи-меню»: песня вне очереди, заказной номер и другие привилегии.',
  },
  {
    time: '2-й этаж',
    title: 'Караоке-комнаты',
    text: '10 000 ₽/час · до 8 гостей · минимум 2 часа. Собственный микрофон, экран и бар-лист. Аренда действует независимо от смены формата на первом этаже.',
  },
];

export interface MoodScenario {
  id: string;
  label: string;
  hint: string;
  title: string;
  summary: string;
  steps: { time: string; text: string }[];
  zone: BookingZone;
  format: BookingFormat;
  timeSlot: string;
  cta: string;
}

export const MOOD_SCENARIOS: MoodScenario[] = [
  {
    id: 'bold',
    label: 'Дерзко',
    hint: 'Сцена, свет и максимум эмоций',
    title: 'Вечер премьеры',
    summary: 'Стол в основном зале, коктейль в руке — и полный зал, который смотрит на сцену вместе с вами.',
    steps: [
      { time: '18:00', text: 'Начните с авторского коктейля в баре и займите стол в основном зале.' },
      { time: '21:30', text: 'Ведущий объявит о смене формата — оставайтесь на шоу.' },
      { time: '22:00', text: 'Кабаре-шоу: живой вокал, костюмированные номера и Go-Go.' },
    ],
    zone: 'hall',
    format: 'show',
    timeSlot: '22:00',
    cta: 'Занять место на шоу',
  },
  {
    id: 'mystery',
    label: 'Загадочно',
    hint: 'Только вы, музыка и закрытая дверь',
    title: 'Приватная комната',
    summary: 'Второй этаж, приватная караоке-комната и вечер, который остаётся только вашим.',
    steps: [
      { time: '19:00', text: 'Встреча в лаунж-зоне: лёгкий старт вечера и кальян по согласованию.' },
      { time: '20:30', text: 'Поднимаетесь в приватную караоке-комнату на втором этаже.' },
      { time: '22:00', text: 'Перформансы играют лично для вас — формат обсуждается с администрацией.' },
    ],
    zone: 'chillout',
    format: 'private',
    timeSlot: '20:00',
    cta: 'Забронировать комнату',
  },
  {
    id: 'luxury',
    label: 'Роскошно',
    hint: 'Бархат, хрусталь и полный сценарий',
    title: 'Полный вечер 7 НЕБО',
    summary: 'Лаунж, гастрономия, шоу и приватная зона — четыре акта одного вечера.',
    steps: [
      { time: '18:00', text: 'Ужин и авторские коктейли в лаунж-зоне первого этажа.' },
      { time: '21:30', text: 'Переход к кабаре-шоу: ведущий объявляет смену формата.' },
      { time: '22:00', text: 'Шоу, а после — приватная зона второго этажа по предварительному согласованию.' },
    ],
    zone: 'private',
    format: 'private',
    timeSlot: '18:00',
    cta: 'Обсудить вечер',
  },
  {
    id: 'romance',
    label: 'Романтично',
    hint: 'Дуэт, музыка и немного интриги',
    title: 'Караоке для двоих',
    summary: 'Своя комната на втором этаже, любимые песни и продолжение вечера в лаунж-зоне.',
    steps: [
      { time: '19:00', text: 'Арендуйте караоке-комнату: микрофон, экран и бар-лист — всё ваше.' },
      { time: '21:00', text: 'Спуститесь в лаунж-зону за десертом и коктейлями.' },
      { time: '22:00', text: 'Останьтесь на кабаре-шоу или вернитесь в приватную комнату.' },
    ],
    zone: 'karaoke',
    format: 'private',
    timeSlot: '19:00',
    cta: 'Арендовать комнату',
  },
];

export const PRIVATE_FEATURES = [
  {
    title: 'Приватные комнаты',
    text: 'Приватные караоке-комнаты и зоны второго этажа — для вечера в своём кругу, без лишних глаз.',
  },
  {
    title: 'Перформансы лично для вас',
    text: 'На втором этаже — приватные комнаты, где перформансы играют лично для вас.',
  },
  {
    title: 'Караоке-комнаты',
    text: 'Собственный микрофон, экран и бар-лист. До 8 гостей, минимум 2 часа, 10 000 ₽/час.',
  },
  {
    title: 'Приватные танцы и аква-шоу',
    text: 'Только в специально оборудованных комнатах, с согласия артистки и в присутствии администратора. Съёмка запрещена, физический контакт исключён.',
  },
];

export const INTERIOR_FALLBACK: GalleryItem[] = [
  { id: 'int-lounge', type: 'photo', url: '/images/lounge.webp', caption: 'Лаунж-зона: бархат, мягкие диваны и приглушённый свет', category: 'interior' },
  { id: 'int-bar', type: 'photo', url: '/images/bar.webp', caption: 'Барная стойка первого этажа', category: 'interior' },
  { id: 'int-chillout', type: 'photo', url: '/images/chillout.webp', caption: 'Приватная зона второго этажа', category: 'interior' },
  { id: 'int-chandelier', type: 'photo', url: '/images/chandelier.webp', caption: 'Хрусталь и красный свет', category: 'interior' },
  { id: 'int-stairs', type: 'photo', url: '/images/showgirls-stairs.webp', caption: 'Парадная лестница: начало вечера', category: 'interior' },
];

export const EVENT_CARDS = [
  {
    id: 'birthday',
    occasion: 'День рождения',
    index: '01',
    title: 'Дни рождения',
    text: 'Ваш вечер как премьера: кабаре-шоу, живой вокал, авторский бар и внимание команды. Для большой компании — основной зал до 60 гостей, для узкого круга — приватная комната.',
    image: '/images/showgirls-stairs.webp',
    alt: 'Праздничный вечер в 7 НЕБО',
    guests: 'до 60 гостей',
  },
  {
    id: 'corporate',
    occasion: 'Корпоратив',
    index: '02',
    title: 'Корпоративы',
    text: 'Корпоратив, не похожий на банкет: европейская и паназиатская кухня, авторские коктейли, кабаре-шоу и приватные зоны второго этажа.',
    image: '/images/bar.webp',
    alt: 'Бар и зал клуба для корпоративного мероприятия',
    guests: '400 м² · два этажа',
  },
  {
    id: 'bachelor',
    occasion: 'Мальчишник',
    index: '03',
    title: 'Мальчишники',
    text: 'Кабаре-шоу, Go-Go, «Крейзи-меню» и приватные комнаты второго этажа. Правила клуба — часть атмосферы: уважение к артистам и гостям.',
    image: '/images/gogo-bar.webp',
    alt: 'Go-Go-шоу в клубе 7 НЕБО',
    guests: 'шоу 22:00+',
  },
  {
    id: 'bachelorette',
    occasion: 'Девичник',
    index: '04',
    title: 'Девичники',
    text: 'Эстетика нео-барокко, караоке, авторские коктейли и шоу. Продолжить вечер можно в приватной комнате второго этажа — в своём кругу.',
    image: '/images/duo-doorway.webp',
    alt: 'Атмосфера девичника в 7 НЕБО',
    guests: 'караоке · приватно',
  },
  {
    id: 'vip',
    occasion: 'VIP-вечер',
    index: '05',
    title: 'VIP-вечера',
    text: 'Приватная зона второго этажа, персональное внимание команды и перформансы лично для вас. Количество приватных комнат ограничено — бронируйте заранее.',
    image: '/images/chillout.webp',
    alt: 'VIP-зона второго этажа клуба 7 НЕБО',
    guests: 'приватные комнаты',
  },
];

export const SECURITY_FEATURES = [
  {
    icon: 'shield',
    title: 'Профессиональная охрана',
    text: '6 аттестованных сотрудников с опытом работы в премиальных заведениях. Каждый прошёл специальное обучение по работе с гостями высокого статуса.',
  },
  {
    icon: 'scan',
    title: 'Входной контроль',
    text: 'Стационарные рамки-металлодетекторы и ручные металлодетекторы для дополнительного уровня проверки. Возможен досмотр личных вещей.',
  },
  {
    icon: 'camera',
    title: 'Видеонаблюдение 24/7',
    text: 'Более 30 камер по периметру: входная группа, коридоры, залы и служебные помещения. В приватных зонах камеры установлены только на входе и выходе.',
  },
  {
    icon: 'face',
    title: 'Фейс-контроль',
    text: 'Предварительная модерация гостей при бронировании и на входе. Вход — строго с 18 лет и при наличии документа, удостоверяющего личность.',
  },
  {
    icon: 'cpu',
    title: 'ИИ-мониторинг',
    text: 'Система искусственного интеллекта анализирует поведенческие паттерны и помогает предотвращать конфликтные ситуации до их возникновения.',
  },
  {
    icon: 'badge',
    title: 'Служба контроля качества',
    text: 'Стандарты безопасности закреплены в должностных инструкциях. Каждый сотрудник знает алгоритм действий в любой ситуации.',
  },
];

export const SECURITY_STATS = [
  { value: '6', label: 'аттестованных сотрудников охраны' },
  { value: '30+', label: 'камер видеонаблюдения 24/7' },
  { value: '18+', label: 'вход по документу, удостоверяющему личность' },
];

export const FALLBACK_EVENTS: ShowEvent[] = [
  {
    id: 'evt-lounge',
    title: 'Ужин и караоке',
    dateLabel: 'Ежедневно',
    time: '18:00 — 22:00',
    category: 'lounge',
    format: 'lounge',
    description:
      'Мягкий старт вечера: кухня, кальяны, авторский бар и караоке в основном зале в порядке очереди. В 21:30 ведущий объявляет о смене формата.',
    image: '/images/lounge.webp',
  },
  {
    id: 'evt-show',
    title: 'Кабаре-шоу',
    dateLabel: 'Ежедневно',
    time: '22:00+',
    category: 'show',
    format: 'show',
    description:
      'Театрализованное кабаре-шоу с костюмированными номерами, хореографией и живым вокалом. С 22:00 основной зал становится пространством сцены.',
    image: '/images/showgirls-floor.webp',
  },
  {
    id: 'evt-weekend',
    title: 'Шоу-событие выходных',
    dateLabel: 'Каждый выходной',
    time: '22:00+',
    category: 'weekend',
    format: 'show',
    description:
      'Каждый выходной — шоу-событие: атмосфера премьеры, полный зал и программа, ради которой возвращаются.',
    image: '/images/showgirls-chandelier.webp',
  },
  {
    id: 'evt-private',
    title: 'Приватный вечер в караоке-комнате',
    dateLabel: 'Ежедневно, по записи',
    time: '18:00+',
    category: 'private',
    format: 'private',
    description:
      'Приватная караоке-комната второго этажа: перформансы играют лично для вас. Количество комнат ограничено — бронируйте заранее.',
    image: '/images/chillout.webp',
  },
];

export const FALLBACK_GALLERY: GalleryItem[] = [
  ...INTERIOR_FALLBACK,
  {
    id: 'gal-show-floor',
    type: 'photo',
    url: '/images/showgirls-floor.webp',
    caption: 'Кабаре-шоу: костюмы, свет, хореография',
    category: 'show',
  },
  {
    id: 'gal-show-chandelier',
    type: 'photo',
    url: '/images/showgirls-chandelier.webp',
    caption: 'Сценические образы вечера',
    category: 'show',
  },
  {
    id: 'gal-duo',
    type: 'photo',
    url: '/images/duo-doorway.webp',
    caption: 'Театрализованные номера',
    category: 'show',
  },
  {
    id: 'gal-gogo',
    type: 'photo',
    url: '/images/gogo-solo.webp',
    caption: 'Go-Go: пластика и характер',
    category: 'show',
  },
];

export const FAQ_ITEMS = [
  {
    q: 'Как забронировать стол или комнату?',
    a: 'Заполните форму на сайте: выберите дату, время, формат, зону и количество гостей. Заявка поступит администратору. Бронирование считается подтверждённым только после проверки администратором — мы свяжемся с вами по указанному контакту.',
  },
  {
    q: 'Во сколько начинается шоу?',
    a: 'С 18:00 до 22:00 клуб работает в формате «Ужин и караоке»: кухня, бар, кальяны, караоке в порядке очереди. В 21:30 ведущий объявляет о смене формата, в 22:00 начинается «Кабаре». По выходным — шоу-события.',
  },
  {
    q: 'Можно ли прийти с компанией больше 8 человек?',
    a: 'Да. Клуб рассчитан на 60 гостей. Приватная караоке-комната — до 8 человек, для больших компаний подойдут основной зал, приватная зона или мероприятие с арендой пространства.',
  },
  {
    q: 'Какие правила входа и дресс-код?',
    a: 'Вход с 18 лет при наличии документа. Дресс-код — smart casual / evening casual, спортивная и пляжная одежда не допускаются. После 22:00 действует входной билет или депозит от 5 000 ₽ с гостя. Фото- и видеосъёмка в клубе запрещена. Полные правила — в разделе «Правила клуба».',
  },
];
