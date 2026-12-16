// Pure helpers and defaults for per-section Appearance customization (icons, fonts, texts,
// and the 5-item "Why choose Trend GR?" strip).

export const CUSTOMIZABLE_SECTIONS = [
  'banner',
  'trust',
  'categories',
  'bestSellers',
  'bogo',
  'newArrivals',
  'products',
  'flashDeals',
  'promoGift',
  'teaser',
];

export const SECTION_ICON_KEYS = [
  'none',
  'map-pin',
  'whatsapp',
  'package',
  'truck',
  'shield-check',
  'sparkles',
  'gift',
  'star',
  'heart',
  'zap',
  'clock',
  'award',
  'check-circle',
  'headphones',
  'tag',
  'flame',
  'crown',
  'shopping-bag',
  'lock',
  'globe',
  'thumbs-up',
  'percent',
  'phone-call',
];

export const DEFAULT_BANNER_COPY = {
  brand: {
    ar: 'trend gr',
    en: 'trend gr',
    de: 'trend gr',
    fr: 'trend gr',
    es: 'trend gr',
  },
  badge: {
    ar: 'أحدث المنتجات الرائجة',
    en: 'Latest Trending Products',
    de: 'Die neuesten Trendprodukte',
    fr: 'Derniers produits tendance',
    es: 'Últimos productos en tendencia',
  },
  subtitle: {
    ar: 'كل جديد ومميز في مكان واحد',
    en: 'Everything new and unique in one place',
    de: 'Alles Neue & Besondere an einem Ort',
    fr: 'Tout ce qui est nouveau et unique au même endroit',
    es: 'Todo lo nuevo y único en un solo lugar',
  },
};

export const DEFAULT_WHY_CHOOSE_TITLE = {
  ar: 'لماذا تختار Trend GR؟',
  en: 'Why choose Trend GR?',
  de: 'Warum Trend GR wählen?',
  fr: 'Pourquoi choisir Trend GR ?',
  es: '¿Por qué elegir Trend GR?',
};

// Exact 5-item showcase cloned from the reference design (ordered start -> end so
// RTL Arabic places Location rightmost -> WhatsApp -> Parcel -> Shipping -> Shield leftmost).
export const DEFAULT_WHY_CHOOSE_ITEMS = [
  {
    id: 'location',
    icon: 'map-pin',
    iconColor: '#b5179e',
    link: '/contact',
    text: {
      ar: 'Münsterstraße 11\n49525 Lengerich',
      en: 'Münsterstraße 11\n49525 Lengerich',
      de: 'Münsterstraße 11\n49525 Lengerich',
      fr: 'Münsterstraße 11\n49525 Lengerich',
      es: 'Münsterstraße 11\n49525 Lengerich',
    },
  },
  {
    id: 'whatsapp',
    icon: 'whatsapp',
    iconColor: '#25d366',
    link: 'whatsapp',
    text: {
      ar: 'للاستفسار\nتواصل معنا\nعبر الواتساب',
      en: 'Contact us\nvia WhatsApp',
      de: 'Kontakt\nper WhatsApp',
      fr: 'Contactez-nous\nsur WhatsApp',
      es: 'Contáctanos\npor WhatsApp',
    },
  },
  {
    id: 'single-parcel',
    icon: 'package',
    iconColor: '#5c0f7e',
    link: '/faq#shipping',
    text: {
      ar: 'جميع طلباتك\nبطرد واحد',
      en: 'All your orders\nin one parcel',
      de: 'Alle Bestellungen\nin einem Paket',
      fr: 'Toutes vos commandes\nen un colis',
      es: 'Todos tus pedidos\nen un paquete',
    },
  },
  {
    id: 'shipping',
    icon: 'truck',
    iconColor: '#5c0f7e',
    link: '/faq#shipping',
    text: {
      ar: 'شحن\nموثوق',
      en: 'Trusted\nshipping',
      de: 'Zuverlässiger\nVersand',
      fr: 'Livraison\nfiable',
      es: 'Envío\nconfiable',
    },
  },
  {
    id: 'inspection',
    icon: 'shield-check',
    iconColor: '#5c0f7e',
    link: '/about',
    text: {
      ar: 'فحص المنتجات\nفي الصين\nقبل الشحن',
      en: 'Products inspected\nin China before\nshipping',
      de: 'Produktprüfung\nin China\nvor Versand',
      fr: 'Produits vérifiés\nen Chine avant\nl’expédition',
      es: 'Inspección\nen China antes\ndel envío',
    },
  },
];

export const SAFE_FONT_RE = /^[A-Za-z0-9 ]{2,40}$/;

export function getSectionStyle(settings, sectionId) {
  const raw = settings?.sectionStyles?.[sectionId];
  return raw && typeof raw === 'object' ? raw : {};
}

export function pickLocalized(map, lang = 'en', fallback = '') {
  if (typeof map === 'string') return map.trim() || fallback;
  if (!map || typeof map !== 'object') return fallback;
  const code = String(lang || 'en').slice(0, 2).toLowerCase();
  const direct = typeof map[code] === 'string' ? map[code].trim() : '';
  if (direct) return direct;
  const en = typeof map.en === 'string' ? map.en.trim() : '';
  if (en) return en;
  const ar = typeof map.ar === 'string' ? map.ar.trim() : '';
  if (ar) return ar;
  for (const val of Object.values(map)) {
    if (typeof val === 'string' && val.trim()) return val.trim();
  }
  return fallback;
}

export function resolveSectionText(sectionStyle, field, lang = 'en', fallback = '') {
  const val = sectionStyle?.[field];
  if (typeof val === 'string' && val.trim()) return val.trim();
  if (val && typeof val === 'object') {
    const code = String(lang || 'en').slice(0, 2).toLowerCase();
    if (typeof val[code] === 'string' && val[code].trim()) return val[code].trim();
  }
  return fallback;
}

export function resolveWhyChooseItems(settings, lang = 'en') {
  const trustStyle = getSectionStyle(settings, 'trust');
  const customItems = Array.isArray(trustStyle.items) && trustStyle.items.length > 0
    ? trustStyle.items
    : null;
  const source = customItems || DEFAULT_WHY_CHOOSE_ITEMS;

  return source.map((item, idx) => {
    const fallbackDef = DEFAULT_WHY_CHOOSE_ITEMS[idx] || {};
    const text = pickLocalized(item.text, lang, pickLocalized(fallbackDef.text, lang, ''));
    const icon = SECTION_ICON_KEYS.includes(item.icon) ? item.icon : (fallbackDef.icon || 'shield-check');
    const iconColor = (typeof item.iconColor === 'string' && item.iconColor.trim())
      || (typeof trustStyle.iconColor === 'string' && trustStyle.iconColor.trim())
      || fallbackDef.iconColor
      || '#5c0f7e';
    return {
      id: item.id || `item-${idx}`,
      icon,
      iconColor,
      text,
      link: typeof item.link === 'string' ? item.link.trim() : (fallbackDef.link || ''),
    };
  });
}

export function getSectionFontFamily(sectionStyle, lang = 'en') {
  const font = typeof sectionStyle?.font === 'string' ? sectionStyle.font.trim() : '';
  if (!font || font === 'System' || !SAFE_FONT_RE.test(font)) return undefined;
  return lang === 'ar'
    ? `"${font}", "Noto Kufi Arabic", ui-sans-serif, system-ui, sans-serif`
    : `"${font}", ui-sans-serif, system-ui, sans-serif`;
}

export function getSectionWrapperStyle(sectionStyle, lang = 'en') {
  const style = {};
  const fontFamily = getSectionFontFamily(sectionStyle, lang);
  if (fontFamily) style.fontFamily = fontFamily;
  const scale = Number(sectionStyle?.fontScale);
  if (Number.isFinite(scale) && scale >= 80 && scale <= 130 && scale !== 100) {
    style['--sec-scale'] = `${scale / 100}`;
    style.fontSize = `${scale}%`;
  }
  if (typeof sectionStyle?.titleColor === 'string' && /^#[0-9a-f]{6}$/i.test(sectionStyle.titleColor)) {
    style['--sec-title-color'] = sectionStyle.titleColor;
  }
  if (typeof sectionStyle?.iconColor === 'string' && /^#[0-9a-f]{6}$/i.test(sectionStyle.iconColor)) {
    style['--sec-icon-color'] = sectionStyle.iconColor;
  }
  return style;
}

export function collectCustomSectionFonts(sectionStyles) {
  const fonts = new Set();
  if (!sectionStyles || typeof sectionStyles !== 'object') return [];
  for (const cfg of Object.values(sectionStyles)) {
    const f = typeof cfg?.font === 'string' ? cfg.font.trim() : '';
    if (f && f !== 'System' && SAFE_FONT_RE.test(f)) fonts.add(f);
  }
  return [...fonts];
}
