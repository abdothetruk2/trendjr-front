import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_WHY_CHOOSE_ITEMS,
  resolveWhyChooseItems,
  resolveSectionText,
  getSectionWrapperStyle,
  collectCustomSectionFonts,
} from './sectionStyles.js';

test('resolveWhyChooseItems returns exact 5 reference items in Arabic and English', () => {
  const arItems = resolveWhyChooseItems({}, 'ar');
  assert.equal(arItems.length, 5);
  assert.equal(arItems[0].icon, 'map-pin');
  assert.ok(arItems[0].text.includes('Münsterstraße 11'));
  assert.ok(arItems[0].text.includes('49525 Lengerich'));
  assert.equal(arItems[1].icon, 'whatsapp');
  assert.ok(arItems[1].text.includes('الواتساب'));
  assert.equal(arItems[2].icon, 'package');
  assert.ok(arItems[2].text.includes('بطرد واحد'));
  assert.equal(arItems[3].icon, 'truck');
  assert.ok(arItems[3].text.includes('شحن'));
  assert.equal(arItems[4].icon, 'shield-check');
  assert.ok(arItems[4].text.includes('الصين'));

  const enItems = resolveWhyChooseItems({}, 'en');
  assert.equal(enItems.length, DEFAULT_WHY_CHOOSE_ITEMS.length);
  assert.ok(enItems[1].text.includes('WhatsApp'));
  assert.ok(enItems[4].text.includes('China'));
});

test('resolveWhyChooseItems merges admin custom icons, colors, and localized texts', () => {
  const settings = {
    sectionStyles: {
      trust: {
        items: [
          { id: 'c1', icon: 'star', iconColor: '#ff0066', text: { en: 'Express Support', ar: 'دعم سريع' }, link: '/contact' },
        ],
      },
    },
  };
  const items = resolveWhyChooseItems(settings, 'ar');
  assert.equal(items.length, 1);
  assert.equal(items[0].icon, 'star');
  assert.equal(items[0].iconColor, '#ff0066');
  assert.equal(items[0].text, 'دعم سريع');
});

test('resolveSectionText, getSectionWrapperStyle, and collectCustomSectionFonts work cleanly', () => {
  const style = {
    font: 'Cairo',
    fontScale: 115,
    titleColor: '#4e0d6c',
    iconColor: '#8ac926',
    title: { ar: 'عنوان مخصص', en: 'Custom Heading' },
  };
  assert.equal(resolveSectionText(style, 'title', 'ar', 'Fallback'), 'عنوان مخصص');
  assert.equal(resolveSectionText(style, 'title', 'de', 'Fallback'), 'Fallback');

  const css = getSectionWrapperStyle(style, 'ar');
  assert.ok(css.fontFamily.includes('"Cairo"'));
  assert.equal(css.fontSize, '115%');
  assert.equal(css['--sec-title-color'], '#4e0d6c');
  assert.equal(css['--sec-icon-color'], '#8ac926');

  const fonts = collectCustomSectionFonts({
    banner: { font: 'Cairo' },
    trust: { font: 'Tajawal' },
    bogo: { font: 'System' },
    invalid: { font: 'Bad;Injection' },
  });
  assert.deepEqual(fonts, ['Cairo', 'Tajawal']);
});
