import React, { Component } from 'react';
import { useSiteSettings } from '../settings/SiteSettingsContext';

// Frontend plugins: every folder in src/plugins/ with an index.jsx that default-exports
//   {
//     name: 'my-plugin',              // lowercase letters, digits, hyphens (same name as a backend plugin = one plugin)
//     title, description, version, author,
//     enabledByDefault: false,
//     settings: [{ key, label, type: 'text'|'textarea'|'url'|'color'|'number'|'boolean'|'select', default, help, options }],
//     slots: { 'store.top': MyComponent, ... },   // where it shows up (see SLOTS)
//     routes: [{ path: '/lookbook', element: Page }], // optional: whole store pages (header + footer around them)
//     adminPage: MyAdminComponent,                 // optional: its own page under Admin > Plugins
//     adminMenu: { label: 'Stats' },               // optional: link to that page in the admin sidebar
//   }
// Use definePlugin() from ./sdk for checks and defaults.
// Each slot component gets { config, ...props of that slot }.
// Turned on/off and configured in Admin > Plugins. Full guide: PLUGINS.md.

export const SLOTS = {
  'store.top': 'Above the store header (every page)',
  'store.bottom': 'Above the footer (every page)',
  'store.overlay': 'Floating over the store (e.g. chat buttons)',
  'home.afterHero': 'Homepage, under the banner',
  'product.afterBuy': 'Product page, under the buy buttons',
  'header.actions': 'Header, next to the wishlist and cart buttons',
  'cart.summary': 'Cart page, in the order summary (props: items, subtotal)',
  'footer.bottom': 'Footer, in the bottom line',
  'admin.dashboard': 'Admin dashboard, at the top',
};

// Folders starting with "_" (like _template) are skipped
const modules = import.meta.glob(['./*/index.jsx', '!./_*/index.jsx'], { eager: true });

export const FRONTEND_PLUGINS = Object.values(modules)
  .map((mod) => mod.default)
  .filter((plugin) => plugin && /^[a-z0-9][a-z0-9-]{0,48}$/.test(plugin.name || ''))
  .map((plugin) => ({ settings: [], slots: {}, routes: [], enabledByDefault: false, ...plugin }));

export function pluginConfig(plugin, saved) {
  const config = {};
  for (const field of plugin.settings || []) config[field.key] = field.default ?? (field.type === 'boolean' ? false : '');
  return { ...config, ...(saved?.config || {}) };
}

export function isPluginEnabled(plugin, state) {
  const saved = state?.[plugin.name];
  return typeof saved?.enabled === 'boolean' ? saved.enabled : Boolean(plugin.enabledByDefault);
}

// A broken plugin must never take the store down
class PluginBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.error(`Plugin "${this.props.name}" crashed:`, error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function PluginSlot({ name, ...props }) {
  const { settings } = useSiteSettings();
  const active = FRONTEND_PLUGINS.filter((plugin) => plugin.slots?.[name] && isPluginEnabled(plugin, settings.plugins));
  if (!active.length) return null;
  return active.map((plugin) => {
    const SlotComponent = plugin.slots[name];
    return (
      <PluginBoundary key={plugin.name} name={plugin.name}>
        <SlotComponent {...props} config={pluginConfig(plugin, settings.plugins?.[plugin.name])} />
      </PluginBoundary>
    );
  });
}

// A plugin page in the store: shown only while the plugin is on
export function PluginPage({ plugin, Component, NotFound }) {
  const { settings } = useSiteSettings();
  if (!isPluginEnabled(plugin, settings.plugins)) return NotFound ? <NotFound /> : null;
  return (
    <PluginBoundary name={plugin.name}>
      <Component config={pluginConfig(plugin, settings.plugins?.[plugin.name])} />
    </PluginBoundary>
  );
}

// Store routes of every plugin: [{ path, plugin, Component }]
export const PLUGIN_ROUTES = FRONTEND_PLUGINS.flatMap((plugin) =>
  (plugin.routes || []).filter((r) => r && r.path && r.element).map((r) => ({ path: r.path, plugin, Component: r.element })));
