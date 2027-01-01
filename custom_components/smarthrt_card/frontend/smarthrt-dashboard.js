/**
 * SmartHRT dashboard: orchestrator and one card per SmartHRT instance or fixed-duration
 * recovery, always up to date (generated when the page opens and when devices change).
 * Loaded by smarthrt-card.js. Settings → Dashboards → Add dashboard → SmartHRT, or in YAML:
 *
 * strategy:
 *   type: custom:smarthrt
 */
(() => {
const TAG = 'll-strategy-dashboard-smarthrt';

class SmartHRTDashboard extends HTMLElement {
  static getCreateSuggestions() { return { title: 'SmartHRT', icon: 'mdi:home-thermometer' }; }

  static async generate(_config, hass) {
    const entities = Object.values(hass.entities || {});
    const name = (dev) => hass.devices?.[dev]?.name_by_user || hass.devices?.[dev]?.name || dev;
    const devices = (platform, key) => [...new Set(entities.filter((e) => e.platform === platform && e.translation_key === key && e.device_id).map((e) => e.device_id))]
      .sort((a, b) => name(a).localeCompare(name(b)));
    const instances = [...devices('smarthrt', 'smartheating_mode'), ...devices('smarthrt_card', 'fixed_smart')];
    // Orchestrator not set up yet: only useful to those who can open its settings
    const first = devices('smarthrt_card', 'house_mode').length || hass.user?.is_admin ? [{ type: 'custom:smarthrt-orchestrator-card' }] : [];
    const sections = [first, ...instances.map((device_id) => [{ type: 'custom:smarthrt-card', device_id }])]
      .filter((cards) => cards.length).map((cards) => ({ type: 'grid', cards }));
    return { views: [{ title: 'SmartHRT', path: 'smarthrt', type: 'sections', max_columns: 4, sections }] };
  }
}

/**
 * Content of the dialog opened from a climate entity of the integration, on Home Assistant's own
 * dashboards: the matching SmartHRT card (attribute `custom_ui_more_info` of the entity).
 */
class SmartHRTMoreInfo extends HTMLElement {
  set hass(hass) { this._hass = hass; this._update(); }
  set stateObj(stateObj) { this._stateObj = stateObj; this._update(); }

  _update() {
    const type = this._stateObj?.attributes.smarthrt_card, id = this._stateObj?.entity_id;
    const device_id = this._hass?.entities?.[id]?.device_id;
    if (!type || (type === 'smarthrt-card' && !device_id)) return;
    if (this._id !== id) {
      this._id = id;
      this._card = document.createElement(type);
      this._card.hass = this._hass;
      this._card.setConfig(type === 'smarthrt-card' ? { device_id } : {});
      this.style.display = 'block';
      this.replaceChildren(this._card);
    }
    this._card.hass = this._hass;
  }
}
if (!customElements.get('smarthrt-more-info')) customElements.define('smarthrt-more-info', SmartHRTMoreInfo);

if (!customElements.get(TAG)) {
  customElements.define(TAG, SmartHRTDashboard);
  window.customStrategies = window.customStrategies || [];
  window.customStrategies.push({ type: 'smarthrt', strategyType: 'dashboard', name: 'SmartHRT', get description() { const t = { en: 'All the SmartHRT cards, kept up to date', fr: 'Toutes les cartes SmartHRT, toujours à jour', de: 'Alle SmartHRT-Karten, immer aktuell', es: 'Todas las tarjetas SmartHRT, siempre al día', it: 'Tutte le schede SmartHRT, sempre aggiornate' }; return t[(document.querySelector('home-assistant')?.hass?.language || 'en').split('-')[0]] || t.en; }, documentationURL: 'https://github.com/ebozonne/smartHRT-card2' });
}
})();
