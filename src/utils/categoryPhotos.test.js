import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCategoryDisplayMode,
  getShopCategoryFilterStyle,
  extractProductImage,
  resolveCategoryImage,
  enrichCategoriesWithPhotos,
  getVisibleTopCategories,
  orderHomepageSections,
  buildCategoryPhotoMap,
  applyCachedPhotoMap,
} from './categoryPhotos.js';

test('getCategoryDisplayMode defaults to photo_filter and accepts valid modes', () => {
  assert.equal(getCategoryDisplayMode(undefined), 'photo_filter');
  assert.equal(getCategoryDisplayMode({ categoryDisplayMode: 'unknown' }), 'photo_filter');
  assert.equal(getCategoryDisplayMode({ categoryDisplayMode: 'photo_links' }), 'photo_links');
  assert.equal(getCategoryDisplayMode({ categoryDisplayMode: 'filter_bar' }), 'filter_bar');
});

test('getShopCategoryFilterStyle defaults to photo_circles and accepts classic', () => {
  assert.equal(getShopCategoryFilterStyle(undefined), 'photo_circles');
  assert.equal(getShopCategoryFilterStyle({ shopCategoryFilterStyle: 'classic' }), 'classic');
  assert.equal(getShopCategoryFilterStyle({ shopCategoryFilterStyle: 'invalid' }), 'photo_circles');
});

test('extractProductImage picks primary image, images[0], or thumbnail', () => {
  assert.equal(extractProductImage({ image: ' /media/a.jpg ' }), '/media/a.jpg');
  assert.equal(extractProductImage({ image: '', images: ['', '/media/b.jpg'] }), '/media/b.jpg');
  assert.equal(extractProductImage({ thumbnail: '/media/c.jpg' }), '/media/c.jpg');
  assert.equal(extractProductImage({}), '');
});

test('resolveCategoryImage prioritizes admin image, then direct product, then child category product', () => {
  const categories = [
    { id: 1, slug: 'beauty', parent_id: null, image: '/uploads/beauty.webp' },
    { id: 2, slug: 'electronics', parent_id: null, image: '' },
    { id: 3, slug: 'home', parent_id: null, image: '' },
    { id: 4, slug: 'kitchen-mixers', parent_id: 3, image: '' },
    { id: 5, slug: 'empty-cat', parent_id: null, image: '' },
  ];
  const products = [
    { id: 10, category: 'electronics', image: '/media/headphones.jpg' },
    { id: 11, category: 'kitchen-mixers', images: ['/media/blender.jpg'] },
  ];

  assert.equal(resolveCategoryImage(categories[0], categories, products), '/uploads/beauty.webp');
  assert.equal(resolveCategoryImage(categories[1], categories, products), '/media/headphones.jpg');
  assert.equal(resolveCategoryImage(categories[2], categories, products), '/media/blender.jpg');
  assert.equal(resolveCategoryImage(categories[4], categories, products), '');

  const enriched = enrichCategoriesWithPhotos(categories, products);
  assert.equal(enriched[1].image, '');
  assert.equal(enriched[1].resolvedImage, '/media/headphones.jpg');
  assert.equal(enriched[2].resolvedImage, '/media/blender.jpg');
});

test('getVisibleTopCategories keeps top-level categories with products (including via children) or active slug', () => {
  const categories = [
    { id: 1, slug: 'pets', parent_id: null, sort_order: 2, productCount: 0, name: { en: 'Pets' } },
    { id: 2, slug: 'dog-care', parent_id: 1, sort_order: 1, productCount: 4, name: { en: 'Dog Care' } },
    { id: 3, slug: 'beauty', parent_id: null, sort_order: 1, productCount: 9, name: { en: 'Beauty' } },
    { id: 4, slug: 'empty', parent_id: null, sort_order: 3, productCount: 0, name: { en: 'Empty' } },
  ];

  const visible = getVisibleTopCategories(categories, 'all');
  assert.deepEqual(visible.map((c) => c.slug), ['beauty', 'pets']);

  const withSelectedEmpty = getVisibleTopCategories(categories, 'empty');
  assert.deepEqual(withSelectedEmpty.map((c) => c.slug), ['beauty', 'pets', 'empty']);
});

test('orderHomepageSections moves legacy top categories below banner (and trust) in photo modes, but keeps order in filter_bar mode', () => {
  const legacySections = [
    { id: 'categories', enabled: true },
    { id: 'banner', enabled: true },
    { id: 'trust', enabled: true },
    { id: 'bestSellers', enabled: true },
  ];

  const photoOrdered = orderHomepageSections(legacySections, 'photo_filter');
  assert.deepEqual(photoOrdered.map((s) => s.id), ['banner', 'trust', 'categories', 'bestSellers']);

  const trustDisabled = [
    { id: 'categories', enabled: true },
    { id: 'banner', enabled: true },
    { id: 'trust', enabled: false },
    { id: 'bestSellers', enabled: true },
  ];
  const photoNoTrust = orderHomepageSections(trustDisabled, 'photo_links');
  assert.deepEqual(photoNoTrust.map((s) => s.id), ['banner', 'categories', 'trust', 'bestSellers']);

  const filterBarOrdered = orderHomepageSections(legacySections, 'filter_bar');
  assert.deepEqual(filterBarOrdered.map((s) => s.id), ['categories', 'banner', 'trust', 'bestSellers']);

  // Respects explicit custom placement if admin moved categories below bestSellers
  const customOrdered = [
    { id: 'banner', enabled: true },
    { id: 'bestSellers', enabled: true },
    { id: 'categories', enabled: true },
  ];
  assert.deepEqual(orderHomepageSections(customOrdered, 'photo_filter').map((s) => s.id), ['banner', 'bestSellers', 'categories']);
});

test('buildCategoryPhotoMap and applyCachedPhotoMap cache and rehydrate missing category images cleanly', () => {
  const categories = [
    { id: 1, slug: 'beauty', image: '/uploads/beauty.webp', resolvedImage: '/uploads/beauty.webp' },
    { id: 2, slug: 'electronics', image: '', resolvedImage: '/media/headphones.jpg' },
    { id: 3, slug: 'empty', image: '', resolvedImage: '' },
  ];

  const photoMap = buildCategoryPhotoMap(categories);
  assert.deepEqual(photoMap, {
    beauty: '/uploads/beauty.webp',
    electronics: '/media/headphones.jpg',
  });

  const fresh = [
    { id: 1, slug: 'beauty', image: '/uploads/new-beauty.webp' },
    { id: 2, slug: 'electronics', image: '' },
    { id: 3, slug: 'empty', image: '' },
  ];
  const hydrated = applyCachedPhotoMap(fresh, photoMap);
  assert.equal(hydrated[0].resolvedImage, '/uploads/new-beauty.webp');
  assert.equal(hydrated[1].resolvedImage, '/media/headphones.jpg');
  assert.equal(hydrated[2].resolvedImage, '');

  // Safe with empty/null map
  assert.equal(applyCachedPhotoMap(fresh, null)[1].resolvedImage, '');
});

