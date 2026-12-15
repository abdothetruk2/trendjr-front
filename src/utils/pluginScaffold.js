// Pure Plugin Scaffold Generator for Trend Gr developers.
// Generates ready-to-paste React frontend plugins, Express backend plugins,
// and live runtime window.TrendGr snippets for any requested feature.

export function sanitizePluginSlug(raw) {
  const slug = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return /^[a-z0-9]/.test(slug) ? slug : 'custom-feature';
}

export function generateFrontendPluginCode({
  name = 'custom-feature',
  title = 'Custom Feature',
  description = 'Extends Trend Gr storefront with custom UI and interactivity.',
  slot = 'home.afterHero',
  withAdminPage = true,
  withRoute = false,
} = {}) {
  const slug = sanitizePluginSlug(name);
  const safeTitle = String(title || slug).replace(/["\\]/g, '');
  const safeDesc = String(description || '').replace(/["\\]/g, '');
  const safeSlot = String(slot || 'home.afterHero').replace(/[^a-zA-Z0-9._-]/g, '');

  return `// Save as: src/plugins/${slug}/index.jsx
import React from 'react';
import {
  definePlugin,
  useCart,
  useToast,
  useLanguage,
  formatPrice,
  PageHeader,
  Panel,
} from '../sdk';

function StoreWidget({ config }) {
  const { count } = useCart();
  const toast = useToast();
  const { t } = useLanguage();

  return (
    <section className="container-page my-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary-200/80 bg-primary-50/70 px-5 py-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-primary-700">
            {config.badge || '${safeTitle}'}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-secondary">
            {config.message || '${safeDesc}'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => toast.success(\`\${t('nav.cart')}: \${count}\`)}
          className="btn-primary btn-sm rounded-xl"
        >
          {config.ctaLabel || 'Activate Offer'}
        </button>
      </div>
    </section>
  );
}
${withAdminPage ? `
function PluginAdminPage({ config }) {
  return (
    <div className="space-y-4">
      <PageHeader title="${safeTitle}" description="${safeDesc}" />
      <Panel title="Live Configuration">
        <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-emerald-300">
          {JSON.stringify(config, null, 2)}
        </pre>
      </Panel>
    </div>
  );
}
` : ''}
export default definePlugin({
  name: '${slug}',
  title: '${safeTitle}',
  description: '${safeDesc}',
  version: '1.0.0',
  author: 'Trend Gr Developer',
  enabledByDefault: true,
  settings: [
    { key: 'badge', label: 'Badge label', type: 'text', default: '${safeTitle}' },
    { key: 'message', label: 'Banner message', type: 'text', default: '${safeDesc}' },
    { key: 'ctaLabel', label: 'Button label', type: 'text', default: 'Explore Now' },
  ],
  slots: {
    '${safeSlot}': StoreWidget,
  },${withRoute ? `
  routes: [
    { path: '/${slug}', element: StoreWidget },
  ],` : ''}${withAdminPage ? `
  adminPage: PluginAdminPage,
  adminMenu: { label: '${safeTitle}', section: 'store' },` : ''}
});
`;
}

export function generateBackendPluginCode({
  name = 'custom-feature',
  title = 'Custom Feature',
  description = 'Server API routes and event hooks for Trend Gr.',
} = {}) {
  const slug = sanitizePluginSlug(name);
  const safeTitle = String(title || slug).replace(/["\\]/g, '');
  const safeDesc = String(description || '').replace(/["\\]/g, '');

  return `// Save as: backend/plugins/${slug}/index.js
module.exports = {
  name: "${slug}",
  title: "${safeTitle}",
  description: "${safeDesc}",
  version: "1.0.0",
  setup(api) {
    // Public route: GET /api/plugins/${slug}/status
    api.router.get("/status", async (req, res) => {
      const saved = await api.store.get("public.status", { active: true });
      res.json({ plugin: "${slug}", ...saved });
    });

    // Admin-only route: POST /api/admin/plugins/${slug}/api/update
    api.adminRouter.post("/update", async (req, res) => {
      const payload = { updatedAt: new Date().toISOString(), note: String(req.body?.note || "").slice(0, 200) };
      await api.store.set("public.status", payload);
      res.json(payload);
    });

    // React to store events (e.g., order.created)
    api.events.on("order.created", async (order) => {
      api.log.info("Order received in ${slug}", order?.id);
    });
  },
};
`;
}

export function generateRuntimePluginSnippet({
  name = 'custom-feature',
  slot = 'home.afterHero',
} = {}) {
  const slug = sanitizePluginSlug(name);
  const safeSlot = String(slot || 'home.afterHero').replace(/[^a-zA-Z0-9._-]/g, '');
  return `// Paste into Visual Editor -> Live Script Studio (runs instantly, zero rebuild!)
const { React, registerSlot } = window.TrendGr;

registerSlot('${safeSlot}', '${slug}', () =>
  React.createElement(
    'div',
    { className: 'container-page my-3' },
    React.createElement(
      'div',
      { className: 'rounded-2xl bg-secondary px-5 py-3 text-center text-xs font-bold text-white shadow-sm' },
      'Live Trend Gr Runtime Plugin (${slug}) active!'
    )
  )
);
return 'Registered live slot plugin: ${slug}';`;
}
