import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Field, Panel, Toggle } from './AdminUI';
import { ColorField, RangeField } from './SettingsForm';
import { FONT_CHOICES } from '../../settings/theme';
import { LANGUAGES } from '../../i18n/languages';
import SectionIcon from '../SectionIcon';
import {
  CUSTOMIZABLE_SECTIONS,
  DEFAULT_WHY_CHOOSE_ITEMS,
  SECTION_ICON_KEYS,
} from '../../utils/sectionStyles';

const SECTION_LABELS = {
  banner: 'Hero Banner',
  trust: 'Why choose Trend GR?',
  categories: 'Categories Row',
  bestSellers: 'Best Sellers',
  bogo: '1+1 Free Offer',
  newArrivals: 'New Arrivals',
  products: 'Latest Products',
  flashDeals: 'Flash Deals',
  promoGift: 'Free Gift Banner',
  teaser: 'Coming Soon / Teaser',
};

const TEXT_FIELD_HINTS = {
  banner: {
    title: 'Brand Wordmark (e.g. trend gr)',
    badge: 'Purple Pill Headline (e.g. أحدث المنتجات الرائجة)',
    subtitle: 'Tagline below pill (e.g. كل جديد ومميز في مكان واحد)',
  },
  trust: {
    title: 'Section Heading (e.g. لماذا تختار Trend GR؟)',
    badge: 'Optional Eyebrow Label',
    subtitle: 'Optional Subheading below title',
  },
  bogo: {
    title: 'Offer Headline',
    badge: 'Eyebrow Badge Text',
    subtitle: 'Offer Description',
  },
};

export default function SectionCustomizer({ value = {}, onChange, lang, onLangChange }) {
  const [selected, setSelected] = useState('banner');
  const current = value?.[selected] || {};

  const patchSection = (patch) => {
    onChange({
      ...value,
      [selected]: {
        ...current,
        ...patch,
      },
    });
  };

  const patchLocalized = (field, nextText) => {
    const prevObj = current[field] && typeof current[field] === 'object' ? current[field] : {};
    patchSection({
      [field]: {
        ...prevObj,
        [lang]: nextText,
      },
    });
  };

  const resetCurrentSection = () => {
    const next = { ...value };
    delete next[selected];
    onChange(next);
  };

  const labels = TEXT_FIELD_HINTS[selected] || {
    title: 'Section Heading',
    badge: 'Eyebrow / Badge Text',
    subtitle: 'Subtitle / Description',
  };

  // Items editor specifically for the "Why choose Trend GR?" strip
  const trustItems = Array.isArray(current.items) && current.items.length > 0
    ? current.items
    : DEFAULT_WHY_CHOOSE_ITEMS;

  const updateTrustItems = (nextItems) => patchSection({ items: nextItems });

  const updateTrustItem = (idx, patch) => {
    updateTrustItems(trustItems.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const updateTrustItemText = (idx, nextText) => {
    const item = trustItems[idx];
    const prevText = item?.text && typeof item.text === 'object' ? item.text : {};
    updateTrustItem(idx, { text: { ...prevText, [lang]: nextText } });
  };

  const moveTrustItem = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= trustItems.length) return;
    const copy = [...trustItems];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    updateTrustItems(copy);
  };

  const addTrustItem = () => {
    if (trustItems.length >= 6) return;
    updateTrustItems([
      ...trustItems,
      {
        id: `custom-${Date.now()}`,
        icon: 'star',
        iconColor: '#5c0f7e',
        link: '/about',
        text: {
          ar: 'ميزة جديدة',
          en: 'New guarantee',
          de: 'Neuer Vorteil',
        },
      },
    ]);
  };

  const removeTrustItem = (idx) => {
    if (trustItems.length <= 1) return;
    updateTrustItems(trustItems.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      <Panel
        title="Customize Any Section"
        description="Control icons, fonts, colors, and texts for every homepage section independently."
        bodyClassName="space-y-4 p-5"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Select Section">
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              className="input h-10 text-sm font-semibold"
              data-testid="section-customizer-select"
            >
              {CUSTOMIZABLE_SECTIONS.map((id) => (
                <option key={id} value={id}>
                  {SECTION_LABELS[id] || id}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Editing Language">
            <select
              value={lang}
              onChange={(e) => onLangChange(e.target.value)}
              className="input h-10 text-sm font-semibold"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Toggle
          checked={current.hidden === true}
          onChange={(hidden) => patchSection({ hidden })}
          label={`Hide "${SECTION_LABELS[selected]}"`}
          description="Temporarily hide this section from the storefront without losing its settings."
        />
      </Panel>

      <Panel title="Section Texts" bodyClassName="space-y-3.5 p-5">
        <Field label={labels.title}>
          <input
            value={typeof current.title === 'object' ? (current.title?.[lang] || '') : (current.title || '')}
            onChange={(e) => patchLocalized('title', e.target.value)}
            placeholder="Leave empty to use default"
            className="input text-sm"
            dir="auto"
          />
        </Field>

        <Field label={labels.badge}>
          <input
            value={typeof current.badge === 'object' ? (current.badge?.[lang] || '') : (current.badge || '')}
            onChange={(e) => patchLocalized('badge', e.target.value)}
            placeholder="Leave empty to use default"
            className="input text-sm"
            dir="auto"
          />
        </Field>

        <Field label={labels.subtitle}>
          <textarea
            rows={2}
            value={typeof current.subtitle === 'object' ? (current.subtitle?.[lang] || '') : (current.subtitle || '')}
            onChange={(e) => patchLocalized('subtitle', e.target.value)}
            placeholder="Leave empty to use default"
            className="input min-h-[64px] py-2 text-sm"
            dir="auto"
          />
        </Field>
      </Panel>

      <Panel title="Font & Typography" bodyClassName="space-y-4 p-5">
        <Field label="Section Font Family" hint="Any Google/Bunny font (e.g. Cairo, Tajawal, Plus Jakarta Sans, Playfair Display)">
          <input
            list="trendgr-section-fonts"
            value={current.font || ''}
            onChange={(e) => patchSection({ font: e.target.value.replace(/[^A-Za-z0-9 ]/g, '') })}
            placeholder="Inherit store theme font"
            className="input text-sm"
          />
          <datalist id="trendgr-section-fonts">
            {FONT_CHOICES.map((f) => <option key={f} value={f} />)}
          </datalist>
        </Field>

        <RangeField
          label="Section Text Scale"
          value={Number(current.fontScale) || 100}
          min={80}
          max={130}
          unit="%"
          onChange={(fontScale) => patchSection({ fontScale })}
        />

        <ColorField
          label="Heading / Text Color"
          value={current.titleColor || '#4e0d6c'}
          onChange={(titleColor) => patchSection({ titleColor })}
        />
      </Panel>

      <Panel title="Section Icon" bodyClassName="space-y-4 p-5">
        <div>
          <p className="mb-2 text-xs font-bold text-slate-600">Pick an Icon</p>
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
            {SECTION_ICON_KEYS.map((iconKey) => {
              const active = (current.icon || 'none') === iconKey;
              return (
                <button
                  key={iconKey}
                  type="button"
                  title={iconKey}
                  onClick={() => patchSection({ icon: iconKey })}
                  aria-pressed={active}
                  className={`grid h-9 w-full place-items-center rounded-xl border text-[10px] font-bold transition-colors ${
                    active
                      ? 'border-primary-500 bg-primary-50 text-primary-700 ring-1 ring-primary-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-primary-300 hover:bg-slate-50'
                  }`}
                >
                  {iconKey === 'none' ? (
                    <span>Off</span>
                  ) : (
                    <SectionIcon name={iconKey} size={18} color={active ? (current.iconColor || '#4e0d6c') : undefined} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <ColorField
            label="Icon / Accent Color"
            value={current.iconColor || '#5c0f7e'}
            onChange={(iconColor) => patchSection({ iconColor })}
          />
          <RangeField
            label="Icon Size"
            value={Number(current.iconSize) || 26}
            min={16}
            max={44}
            unit="px"
            onChange={(iconSize) => patchSection({ iconSize })}
          />
        </div>
      </Panel>

      {selected === 'trust' && (
        <Panel
          title="Why choose Trend GR? — Feature Columns"
          description="Edit each column's icon, icon color, text (multi-line supported), and link."
          actions={
            trustItems.length < 6 ? (
              <button type="button" onClick={addTrustItem} className="btn-outline btn-sm">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Item
              </button>
            ) : null
          }
          bodyClassName="space-y-3 p-4"
        >
          {trustItems.map((item, idx) => (
            <div key={item.id || idx} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SectionIcon name={item.icon || 'shield-check'} variant="feature" size={24} color={item.iconColor} />
                  <span className="text-xs font-extrabold text-secondary">Column #{idx + 1}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveTrustItem(idx, -1)}
                    disabled={idx === 0}
                    className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveTrustItem(idx, 1)}
                    disabled={idx === trustItems.length - 1}
                    className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeTrustItem(idx)}
                    disabled={trustItems.length <= 1}
                    className="grid h-7 w-7 place-items-center rounded-lg border border-rose-200 bg-white text-rose-600 disabled:opacity-40"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Icon">
                  <select
                    value={item.icon || 'shield-check'}
                    onChange={(e) => updateTrustItem(idx, { icon: e.target.value })}
                    className="input h-9 text-xs font-semibold"
                  >
                    {SECTION_ICON_KEYS.filter((k) => k !== 'none').map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </Field>

                <ColorField
                  label="Icon Color"
                  value={item.iconColor || '#5c0f7e'}
                  onChange={(iconColor) => updateTrustItem(idx, { iconColor })}
                />
              </div>

              <Field label={`Text (${lang.toUpperCase()})`} hint="Press Enter for line breaks">
                <textarea
                  rows={2}
                  dir="auto"
                  value={typeof item.text === 'object' ? (item.text?.[lang] || '') : (item.text || '')}
                  onChange={(e) => updateTrustItemText(idx, e.target.value)}
                  className="input min-h-[54px] py-1.5 text-xs"
                />
              </Field>

              <Field label="Link (use 'whatsapp', '/contact', '/faq#shipping', or https://...)">
                <input
                  value={item.link || ''}
                  onChange={(e) => updateTrustItem(idx, { link: e.target.value })}
                  className="input h-9 text-xs"
                />
              </Field>
            </div>
          ))}
        </Panel>
      )}

      <button
        type="button"
        onClick={resetCurrentSection}
        className="btn-outline btn-sm w-full text-slate-600"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset "{SECTION_LABELS[selected]}" to Default
      </button>
    </div>
  );
}
