// Structured Data (Schema.org JSON-LD) builders for Home, Collection/Category, Product, and FAQ pages.

function cleanBase(base) {
  return String(base || 'https://www.trend-gr.de').replace(/\/+$/, '');
}

export function buildHomeSchema({ base, siteName = 'trend-gr', lang = 'en', settings = {} } = {}) {
  const origin = cleanBase(base);
  const store = settings.store || {};
  const social = Object.values(settings.social || {}).filter((u) => typeof u === 'string' && /^https:\/\//i.test(u));

  return [
    {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: siteName,
      url: `${origin}/`,
      ...(social.length ? { sameAs: social } : {}),
      ...(store.email ? { email: store.email } : {}),
      ...(store.phone ? { telephone: store.phone } : {}),
    },
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      name: siteName,
      url: `${origin}/`,
      inLanguage: lang,
      publisher: { '@id': `${origin}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${origin}/search?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

export function buildCollectionSchema({
  base,
  title = '',
  description = '',
  path = '/shop',
  homeLabel = 'Home',
  lang = 'en',
} = {}) {
  const origin = cleanBase(base);
  const url = `${origin}${path.startsWith('/') ? path : `/${path}`}`;
  return [
    {
      '@type': 'CollectionPage',
      '@id': `${url}#collection`,
      name: title,
      description,
      url,
      inLanguage: lang,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: homeLabel, item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: title || 'Shop', item: url },
      ],
    },
  ];
}

export function buildProductSchema({
  base,
  siteName = 'trend-gr',
  product = {},
  view = {},
  description = '',
  images = [],
  currency = 'EUR',
  shippingFee = 0,
  deliveryMin = 2,
  deliveryMax = 4,
  homeLabel = 'Home',
  categoryLabel = '',
  categorySlug = '',
} = {}) {
  const origin = cleanBase(base);
  const url = `${origin}${view.url || `/product/${product.id || ''}`}`;
  const price = Number(view.price ?? product.price);
  const imgUrls = (Array.isArray(images) ? images : [])
    .map((img) => (typeof img === 'string' ? img : img?.src || img?.fallbackSrc || ''))
    .filter(Boolean)
    .map((src) => (src.startsWith('http') ? src : `${origin}${src.startsWith('/') ? src : `/${src}`}`));

  const crumbs = [
    { '@type': 'ListItem', position: 1, name: homeLabel, item: `${origin}/` },
    ...(categorySlug && categoryLabel
      ? [{ '@type': 'ListItem', position: 2, name: categoryLabel, item: `${origin}/category/${encodeURIComponent(categorySlug)}` }]
      : []),
    { '@type': 'ListItem', position: categorySlug && categoryLabel ? 3 : 2, name: view.title || 'Product' },
  ];

  return [
    {
      '@type': 'Product',
      '@id': `${url}#product`,
      name: view.title || '',
      url,
      ...(imgUrls.length ? { image: imgUrls } : {}),
      ...(description ? { description: String(description).slice(0, 5000) } : {}),
      ...(product.sku ? { sku: product.sku } : {}),
      ...(view.brand ? { brand: { '@type': 'Brand', name: view.brand } } : {}),
      ...(view.rating > 0 && view.reviews > 0 ? {
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: Number(view.rating).toFixed(1),
          reviewCount: Number(view.reviews),
          bestRating: '5',
          worstRating: '1',
        },
      } : {}),
      ...(Number.isFinite(price) && price > 0 ? {
        offers: {
          '@type': 'Offer',
          url,
          price: price.toFixed(2),
          priceCurrency: currency,
          availability: view.inStock !== false ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@type': 'Organization', name: siteName },
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: { '@type': 'MonetaryAmount', value: String(shippingFee), currency },
            shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'DE' },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
              transitTime: { '@type': 'QuantitativeValue', minValue: deliveryMin, maxValue: deliveryMax, unitCode: 'DAY' },
            },
          },
        },
      } : {}),
    },
    { '@type': 'BreadcrumbList', itemListElement: crumbs },
  ];
}

export function buildFaqSchema({ base, title = 'FAQ', homeLabel = 'Home', items = [] } = {}) {
  const origin = cleanBase(base);
  const valid = (Array.isArray(items) ? items : []).filter((it) => it?.question && it?.answer);
  return [
    {
      '@type': 'FAQPage',
      '@id': `${origin}/faq#faq`,
      name: title,
      mainEntity: valid.map((it) => ({
        '@type': 'Question',
        name: it.question,
        acceptedAnswer: { '@type': 'Answer', text: it.answer },
      })),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: homeLabel, item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: title, item: `${origin}/faq` },
      ],
    },
  ];
}
