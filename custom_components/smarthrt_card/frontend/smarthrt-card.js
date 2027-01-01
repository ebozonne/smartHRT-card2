/**
 * SmartHRT Card — Custom Lovelace Card for Home Assistant
 * Same file in the SmartHRT Card integration (smartHRT-card2, frontend/) and in the
 * legacy smartHRT-card dashboard plugin (dist/).
 * type: custom:smarthrt-card
 * prefix: room       # SmartHRT instance: prefix of its entity_ids (sensor.room_…), set by
 *                    # the visual editor. A device recreated with the same name is found again.
 * device_id: abc123  # alternative (2.0 configs): SmartHRT device id
 * name: Room         # optional (default: device name)
 * min_temp: 13       # optional, default 13 (display range only)
 * max_temp: 26       # optional, default 26 (display range only)
 * history_days: 10   # optional, expert chart window
 * alarm: true        # optional, ⏰ alarm link button (needs the smarthrt_card integration)
 * Fixed-duration recovery (water heater...): same card, `prefix` of its switch; the arc is the duration.
 */

// SmartHRT entities by (domain/translation_key) on the SmartHRT device: language
// independent (entity registry, frontend hass.entities). Suffix lookup is the fallback.
const SMARTHRT_TK = {
  sensor_state: 'sensor/state',
  sensor_temp_int: 'sensor/interior_temp',
  sensor_relay: 'sensor/recovery_start_timestamp',
  sensor_stop: 'sensor/recoverycalc_hour_timestamp',
  sensor_target: 'sensor/target_hour_timestamp',
  sensor_time_to: 'sensor/time_to_recovery',
  number_setpoint: 'number/setpoint',
  time_stop: 'time/recoverycalc_hour',
  time_target: 'time/target_hour',
  switch_enabled: 'switch/smartheating_mode',
  sensor_rcth: 'sensor/rcth_sensor',
  sensor_uwind: 'sensor/wind_speed',
  sensor_uwind_avg: 'sensor/wind_avg',
  number_rcth_lw: 'number/rcth_lw',
  number_rcth_hw: 'number/rcth_hw',
  number_relax: 'number/relaxation',
  switch_adaptive: 'switch/adaptive_mode',
};

const SMARTHRT_REQUIRED_KEYS = [
  'sensor_state', 'sensor_temp_int', 'sensor_relay', 'sensor_time_to',
  'label_time_to', 'number_setpoint', 'time_stop', 'time_target',
  'switch_enabled', 'sensor_rcth', 'sensor_uwind', 'number_rcth_lw',
  'number_rcth_hw', 'number_relax', 'switch_adaptive',
  'label_stop', 'label_relay', 'label_target', 'dialog_stop', 'dialog_target',
  'dialog_title', 'btn_cancel',
];

// Runtime fallback if translation files are unavailable.
const SMARTHRT_EN_FALLBACK = {
  sensor_state: 'machine_state',
  sensor_temp_int: 'interior_temperature',
  sensor_relay: 'recovery_start_time',
  sensor_time_to: 'time_to_recovery',
  label_time_to: 'Until start',
  number_setpoint: 'set_point',
  time_stop: 'heating_stop_hour',
  time_target: 'target_hour',
  switch_enabled: 'smart_heating_mode',
  sensor_rcth: 'rcth',
  sensor_uwind: 'wind_speed',
  sensor_uwind_avg: 'average_wind_4h',
  // Alarm link (smarthrt_card integration): UI hidden if the integration is absent
  label_alarm: 'Alarm',
  title_alarm: 'Target hour follows the phone\'s next alarm',
  label_alarm_source: 'Phone',
  label_alarm_none: 'None',
  number_rcth_lw: 'rcth_low_wind',
  number_rcth_hw: 'rcth_high_wind',
  number_relax: 'relaxation_factor',
  switch_adaptive: 'adaptive_mode',
  label_stop: 'Stop',
  label_relay: 'Start',
  label_target: 'Target',
  dialog_stop: 'Stop time',
  dialog_target: 'Target time',
  dialog_title: 'Edit time',
  btn_cancel: 'Cancel',
  label_loading: 'Loading…',
  label_no_history: 'No historical data',
  label_measured: 'Measured',
  label_model: 'Current model',
  title_details: 'RCth details',
  title_back: 'Back',
  title_expert: 'Expert mode',
  title_adaptive: 'Adaptive mode on/off',
  sensor_stop: 'heating_stop_hour',
  label_time_to_stop: 'Until stop',
  // Visual editor
  editor_device_id: 'SmartHRT instance',
  editor_name: 'Name',
  editor_min_temp: 'Min temperature',
  editor_max_temp: 'Max temperature',
  editor_history_days: 'Expert chart history (days)',
  editor_alarm: 'Alarm link button (⏰)',
  alert_heaters: 'Heaters to choose',
  alert_automation_off: 'Heating automation off',
  alert_open: 'Open the settings of the heating automation',
  alert_update: 'SmartHRT to update',
  alert_update_hint: 'SmartHRT entities not found: update SmartHRT, or enable its disabled entities',
  dur_error: 'Mean error',
  dur_now: 'wind only',
  dur_new: 'wind and duration',
  stop_recovery: 'Stop',
  stop_recovery_slide: 'Slide to stop the recovery',
  stop_recovery_title: 'Stop the recovery',
  why_hint: 'Computed by SmartHRT, compared with a calm night (forecast wind: {k} km/h)',
  title_automation: 'Heating automation',
  title_auto_disabled: 'Heating automation disabled: SmartHRT is on but nothing drives the heaters',
  title_auto_still_on: 'SmartHRT is off but its heating automation is still on: stops still apply. Switch SmartHRT on then off to align',
  editor_auto_title: 'Heating automation',
  editor_auto_mode: 'Automation',
  editor_auto_mode_smarthrt: 'SmartHRT automation (simple, recommended)',
  editor_auto_mode_custom: 'My own automation',
  editor_auto_mode_none: 'No automation',
  editor_auto_note_smarthrt: 'Creates the automation that drives the heaters from SmartHRT: stop at the heating stop hour, boost at the recovery, normal heating at the target hour.',
  editor_auto_note_custom: 'The card button opens your own automation.',
  editor_auto_note_none: 'No heating automation: SmartHRT only computes the hours, the heaters are driven elsewhere.',
  editor_auto_automation_entity: 'My automation',
  editor_auto_heater: 'Heaters (switch, pilot wire or thermostat)',
  editor_auto_heat_option: 'Pilot wire: normal',
  editor_auto_boost_option: 'Pilot wire: recovery (boost)',
  editor_auto_off_option: 'Pilot wire: stop',
  editor_auto_normal_preset: 'Thermostat preset: normal',
  editor_auto_boost_preset: 'Thermostat preset: recovery (boost)',
  editor_auto_preheat: 'Learning preheat before the stop hour (recommended)',
  editor_auto_preheat_minutes: 'Preheat duration',
  editor_auto_fitted: '⚠ The saved durations exceeded the heated period ({w} min). They are shortened here: update the automation to save them.',
  editor_auto_stop_after_target_minutes: 'Heating duration after the target hour',
  editor_auto_main_switch: 'Main heating switch (optional, e.g. season)',
  editor_auto_window_sensors: 'Window contacts (optional)',
  editor_auto_window_delay: 'Open longer than',
  editor_auto_main_switch_state: 'State that allows heating',
  editor_auto_create: 'Create the automation',
  panel_after: 'Heat after the target hour',
  panel_after_none: 'no: off at the target hour',
  panel_after_covered: 'already heated by the preheat',
  panel_until: 'until {h}',
  panel_until_stop: 'until the stop hour',
  panel_pre: 'Preheat before the stop',
  panel_pre_none: 'no: learning is less accurate',
  panel_from: 'from {h}, to learn well',
  panel_off: 'off',
  panel_preheat: 'preheat',
  panel_no: 'no',
  panel_heater_none: 'Choose the heaters',
  panel_season: 'Only if {n} = {s}',
  panel_season_none: 'No main heating switch',
  panel_window: 'open for more than {m} min: heating off',
  panel_window_none: 'No window contact',
  editor_auto_update: 'Update the automation',
  editor_auto_other_choice: 'This dashboard cannot be saved from the card: edit the card (✎) to change this choice.',
  editor_auto_save: 'Save',
  editor_auto_saved: 'Saved',
  editor_auto_exists: 'The heating automation of this room exists. Its options can be changed in the automation.',
  editor_auto_open: 'Open in the Home Assistant automation editor',
  editor_auto_admin: 'Only an administrator can set up the heating automation.',
  editor_auto_missing: 'SmartHRT entities not found for this device.',
  editor_auto_no_blueprint: 'Blueprint not found: update the SmartHRT Card integration, then restart Home Assistant.',
  editor_auto_error: 'Error:',
  help_auto_heater: 'Switch: on/off. Pilot wire: normal, boost (recovery) and stop options. Thermostat: heat mode on/off (optional presets). Several heaters: +.',
  help_auto_window_sensors: 'Window left open: the heaters stop and learning is paused for the current cycle. Heating resumes when it closes, if the room should be heated.',
  help_auto_preheat: 'Needed for learning: the room is in steady state at the stop hour, so SmartHRT measures a clean night temperature decay (RCth).',
  // Upgrade info shown when the card runs without the smarthrt_card integration
  title_info: 'New: alarm link — how to upgrade',
  info_title: 'SmartHRT Card is now an integration',
  info_intro: 'The new version adds the ⏰ alarm link (the target hour follows your phone\'s next alarm). It is installed as an integration that also provides this card.',
  info_step1: 'Press "Open in the Marketplace" (or Settings → Marketplace → Add from link: https://github.com/ebozonne/smartHRT-card2, type "Integration"), then install "SmartHRT Card 2".',
  info_step2: 'Restart Home Assistant, then press "Add the integration" (or Settings → Devices & services → Add integration → "SmartHRT Card").',
  info_step3: 'Marketplace: uninstall the old "SmartHRT Card" dashboard plugin, then reload the page. Your dashboards keep working unchanged.',
  info_dismiss: 'Do not show again',
  info_close: 'Close',
  info_link_hacs: 'Open in the Marketplace',
  info_link_add: 'Add the integration',
  info_link_github: 'Instructions on GitHub',
  // Cleanup info: integration installed, old dashboard plugin still installed
  title_cleanup: 'Old SmartHRT Card plugin still installed',
  cleanup_title: 'Remove the old SmartHRT Card plugin',
  cleanup_intro: 'The SmartHRT Card integration now provides this card. The old "SmartHRT Card" dashboard plugin is still installed: it is no longer needed and may load an outdated card.',
  cleanup_step1: 'Press "Open the old plugin in the Marketplace", then ⋮ → Uninstall.',
  cleanup_step2: 'Reload the page. Your dashboards keep working unchanged.',
  info_link_plugin: 'Open the old plugin in the Marketplace',
  editor_auto_preset_none: '— heat mode on/off only',
  tab_next: 'Next',
  title_next: 'Temperature expected until the target hour',
  next_wind: 'including {w} because of the wind',
  next_calm: 'of recovery',
  next_none: 'No recovery planned',
  next_running: 'target hour, recovery running',
  next_wait: 'Curve at the next calculation',
  act_learn: 'Learning',
  act_auto: 'Automation',
  act_details: 'Details',
  relax: 'Learning strength',
  coef_now: 'with the current wind ({k} km/h)',
  dur_short: 'short {h}h',
  dur_long: 'long {h}h',
  // Expert mode: error of each recovery
  title_perf: 'Error of each recovery',
  tab_perf: 'Recoveries',
  perf_early: 'setpoint reached early',
  perf_short: 'missing at the target hour',
  perf_target: 'target',
  perf_early_at: 'early, setpoint reached at {h}',
  perf_short_at: 'at the target hour',
  perf_ok: 'setpoint reached on time',
  perf_none: 'No complete recovery in the history',
  // Fixed-duration recovery (water heater...)
  fixed_waiting: 'Waiting',
  mode_disabled: 'Off',
  fixed_fault: 'No answer',
  fixed_retries: 'Switched on again after a drop',
  fixed_duration: 'Heating duration',
};

// My Home Assistant links (standard redirect service): open on the user's own instance.
const SMARTHRT_LINK_HACS = 'https://my.home-assistant.io/redirect/marketplace_repository/?owner=ebozonne&repository=smartHRT-card2&category=integration';
const SMARTHRT_LINK_ADD = 'https://my.home-assistant.io/redirect/config_flow_start/?domain=smarthrt_card';
const SMARTHRT_LINK_REPO = 'https://github.com/ebozonne/smartHRT-card2#readme';
const SMARTHRT_LINK_PLUGIN = 'https://my.home-assistant.io/redirect/marketplace_repository/?owner=ebozonne&repository=smartHRT-card&category=plugin';
const SMARTHRT_CLEANUP_DISMISS_KEY = 'smarthrt-card.cleanup-info-dismissed';

// Every copy of this module records where it was loaded from (before the define
// guard), so the integration's copy can tell that the legacy plugin is still loaded.
(window.__SMARTHRT_CARD_SOURCES = window.__SMARTHRT_CARD_SOURCES || []).push(import.meta.url);
const SMARTHRT_INTEGRATION_PATH = '/smarthrt_card_static/';
const smarthrtIsLegacyUrl = (u) => /smarthrt-card\.js/i.test(u) && !u.includes(SMARTHRT_INTEGRATION_PATH);
let SMARTHRT_LEGACY_RESOURCE = null; // null = unknown yet, then true/false (admin users only)
let SMARTHRT_LEGACY_CHECK = null;

/**
 * Error of each recovery, from the history of 4 entities ([{t, v}], chronological).
 * SmartHRT ends a recovery (heating_process → heating_on) at the setpoint OR at the target
 * hour, whichever comes first. So a recovery has one error only: minutes early (setpoint
 * reached before the target hour) or degrees missing at the target hour.
 */
function smarthrtRecoveries(states, temps, targets, setpoints) {
  const at = (series, t) => { let v = null; for (const p of series) { if (p.t > t) break; v = p.v; } return v; };
  const out = [];
  states.forEach((s, i) => {
    if (s.v !== 'heating_on' || states[i - 1]?.v !== 'heating_process') return;
    // The target sensor moves on to the next day at the very end of the recovery: read it just before
    const target = Date.parse(at(targets, s.t - 2000));
    const setpoint = at(setpoints, s.t);
    const temp = at(temps, s.t + 1000);
    if (!target || setpoint === null || temp === null) return;
    const early = Math.round((target - s.t) / 60000);
    const short = Math.max(0, Math.round((setpoint - temp) * 10) / 10);
    // Target moved, or recovery interrupted before the setpoint: not an error of SmartHRT
    if (early < -1 || early > 1440 || (early >= 1 && short > 0.1)) return;
    out.push({ t: s.t, target, setpoint, early: early >= 1 ? early : 0, short: early >= 1 ? 0 : short });
  });
  return out;
}

/**
 * Is the old smartHRT-card dashboard plugin still installed?
 * 1. Lovelace resources (readable by admins): catches any plugin version, even one
 *    that did not load because this module defined the card first.
 * 2. Fallback: another copy of this module was loaded from outside the integration.
 */
function smarthrtLegacyPluginPresent(hass) {
  if (!SMARTHRT_LEGACY_CHECK && hass?.callWS && hass.user?.is_admin) {
    SMARTHRT_LEGACY_CHECK = hass.callWS({ type: 'lovelace/resources' })
      .then((res) => { SMARTHRT_LEGACY_RESOURCE = res.some((x) => smarthrtIsLegacyUrl(x.url || '')); })
      .catch(() => { SMARTHRT_LEGACY_RESOURCE = false; });
  }
  return SMARTHRT_LEGACY_RESOURCE === true
    || window.__SMARTHRT_CARD_SOURCES.some(smarthrtIsLegacyUrl);
}

let SMARTHRT_KEYS = { ...SMARTHRT_EN_FALLBACK, mode_values: {} };
const SMARTHRT_INFO_DISMISS_KEY = 'smarthrt-card.upgrade-info-dismissed';
const SMARTHRT_TRANSLATION_CACHE = {};
const SMARTHRT_LANGS = ['de', 'en', 'es', 'fr', 'it'];
// Optional keys: present in translations/*.json but not required (older packs stay valid).
const SMARTHRT_OPTIONAL_KEYS = ['sensor_uwind_avg', 'sensor_stop'];
const SMARTHRT_ENTITY_SUFFIX_KEYS = [...SMARTHRT_REQUIRED_KEYS, ...SMARTHRT_OPTIONAL_KEYS].filter(
  (k) => /^(sensor|number|switch|select|time)_/.test(k),
);
let SMARTHRT_LANGS_PREFETCHED = false;
const SMARTHRT_MODE_VALUES_BASE = {
  'initializing':    { label: 'INIT',       color: '#78909c', icon: '○' },
  'heating_on':      { label: 'ON',         color: '#ef4444', icon: '●' },
  'detecting_lag':   { label: 'LAG',        color: '#f59e0b', icon: '◐' },
  'monitoring':      { label: 'MONITORING', color: '#3b82f6', icon: '◉' },
  'recovery':        { label: 'BOOST',      color: '#ef4444', icon: '●' },
  'heating_process': { label: 'BOOST',      color: '#ef4444', icon: '●' },
  'unknown':         { label: '?',          color: '#78909c', icon: '○' },
};

// Temperature color scale -10°C → 42°C
const TEMP_CS = [
  { t:-10, r:26,  g:26,  b:26  },
  { t: -3, r:220, g:208, b:255 },
  { t:  3, r:255, g:255, b:255 },
  { t: 10, r:193, g:232, b:255 },
  { t: 15, r:142, g:185, b:245 },
  { t: 17, r:161, g:214, b:178 },
  { t: 20, r:254, g:243, b:199 },
  { t: 25, r:255, g:179, b:138 },
  { t: 30, r:229, g:115, b:115 },
  { t: 35, r:94,  g:39,  b:26  },
  { t: 42, r:0,   g:0,   b:0   },
];
function tempToColor(temp) {
  const t = Math.max(-10, Math.min(42, temp));
  let lo = TEMP_CS[0], hi = TEMP_CS[TEMP_CS.length-1];
  for (let i = 0; i < TEMP_CS.length-1; i++) {
    if (t >= TEMP_CS[i].t && t <= TEMP_CS[i+1].t) { lo = TEMP_CS[i]; hi = TEMP_CS[i+1]; break; }
  }
  const f = lo.t === hi.t ? 0 : (t - lo.t) / (hi.t - lo.t);
  const rv = Math.round(lo.r + f*(hi.r-lo.r));
  const gv = Math.round(lo.g + f*(hi.g-lo.g));
  const bv = Math.round(lo.b + f*(hi.b-lo.b));
  return `#${rv.toString(16).padStart(2,'0')}${gv.toString(16).padStart(2,'0')}${bv.toString(16).padStart(2,'0')}`;
}

/** Fixed-duration recovery (smarthrt_card integration) of a device or of a prefix (switch.<prefix>):
 *  entities { device, smart, target_hour, duration }, or null. */
const smarthrtFixed = (hass, { device_id: dev, prefix }) => {
  const own = Object.values(hass?.entities || {}).filter((e) => e.platform === 'smarthrt_card' && e.translation_key?.startsWith('fixed_'));
  const main = own.find((e) => e.translation_key === 'fixed_smart' && (dev ? e.device_id === dev : e.entity_id === `switch.${prefix}`));
  return main ? Object.fromEntries([['device', main.device_id],
    ...own.filter((e) => e.device_id === main.device_id).map((e) => [e.translation_key.slice(6), e.entity_id])]) : null;
};
const SMARTHRT_FIXED_COLOR = '#ff8100';
const SMARTHRT_FIXED_HOURS = 12; // longest duration, end of the arc

class SmartHRTCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._hass = null;
    this._config = null;
    this._dragging = false;
    this._rendered = false;
    this._locked = true;
    this._dialogSuffix = null;
    this._svgReady = false;
    this._el = null;
    this._expertMode = false;
    this._activeLang = null;
    this._langApplySeq = 0;
    this._expertData = null; // cached history data
    this._perfData = null; // error of each recovery (null = loading)
    this._perfSel = null; // recovery picked on the chart (default: the last one)
    this._expertView = 'next'; // expert tab: 'next', 'perf' (recoveries), 'rcth' or 'rpth'
    this._svgId = 'shrt' + Math.random().toString(36).slice(2, 9); // unique SVG ids per card
    this._expertLoading = false;
    this._onMouseMove = (e) => this._onDrag(e);
    this._onTouchMove = (e) => this._onDrag(e);
    this._onMouseUp   = () => this._endDrag();
    this._onTouchEnd  = () => this._endDrag();
  }

  disconnectedCallback() {
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('touchmove', this._onTouchMove);
    window.removeEventListener('mouseup',   this._onMouseUp);
    window.removeEventListener('touchend',  this._onTouchEnd);
  }

  setConfig(config) {
    this._rawConfig = config;
    if (!config.device_id && !config.prefix) {
      throw new Error('SmartHRT Card: choose a SmartHRT instance ("prefix" of its entities, e.g. prefix: kitchen).');
    }
    const prefix = config.prefix || '';
    this._config = {
      device_id: config.device_id || null,
      prefix,
      // Explicit name, else device name (resolved later), else capitalized prefix.
      name:     config.name || '',
      min_temp: config.min_temp ?? 13,
      max_temp: config.max_temp ?? 26,
      // Expert chart: history window (days). The recorder keeps 10 days by default.
      history_days: Math.max(1, Math.min(60, Number(config.history_days) || 10)),
      alarm: config.alarm !== false,
      automation: config.automation, // heating automation: absent, automation.xxx or none
      show_upgrade_info: config.show_upgrade_info === true, // test switch for the (i) panel
    };
    this._devIndexCache = null;
    // Config changed after first render (visual editor preview): rebuild the front face.
    if (this._autoScreen && this._autoPanel) { this._autoPanel.automation = config.automation; return; } // saved from the screen: stay there
    if (this._rendered) { this._rendered = false; this._expertMode = false; this._autoScreen = false; if (this._hass) this.hass = this._hass; }
  }

  // ── Heating automation (expert mode button + in-card screen) ─────────
  // Card option `automation`: absent = SmartHRT blueprint automation,
  // automation.xxx = the user's own automation, none = no button.
  /** Climate entity of this instance: what the integration knows of its heaters (attributes `heating`, `automation`). */
  _climate() {
    const dev = this._deviceId();
    return dev && this._hass ? smarthrtClimate(this._hass, dev) : undefined;
  }

  /** Card option, else the choice stored in the integration. */
  _automationOption() { return this._config.automation ?? this._climate()?.attributes.automation ?? undefined; }

  _autoButtonVisible() {
    if (!this._hass?.services?.smarthrt_card) return false; // the integration provides the blueprint
    const { mode, entity } = smarthrtAutoMode(this._automationOption());
    if (this._hass.user?.is_admin && this._deviceId()) return true;
    if (mode === 'none') return false;
    if (mode === 'custom') return !!this._hass.states[entity];
    const dev = this._deviceId();
    return !!dev && (!!smarthrtFindAuto(this._hass, dev) || !!this._hass.user?.is_admin);
  }

  /** Entity id of the room heating automation (option `automation`, else the blueprint one), or null. */
  _linkedAutomation() {
    const { mode, entity } = smarthrtAutoMode(this._automationOption());
    if (mode === 'none') return null;
    if (mode === 'custom') return this._hass.states[entity] ? entity : null;
    const dev = this._deviceId();
    return dev ? (smarthrtFindAuto(this._hass, dev)?.entity_id || null) : null;
  }

  /** Tell the integration which automation is the room's (option `automation`), once per load. */
  async _syncAutomationLink(force = false) {
    if (this._fixed() || this._config.automation === undefined) return; // no option: the integration decides
    if (!this._hass?.services?.smarthrt_card?.link_automation) return;
    const { mode, entity } = smarthrtAutoMode(this._automationOption());
    const key = mode === 'custom' ? entity : mode === 'none' ? 'none' : '';
    if (!force && this._linkSent === key) return;
    const target = this._eid('switch_enabled');
    if (!target || !this._hass.states[target]) return;
    this._linkSent = key;
    try {
      await this._hass.callService('smarthrt_card', 'link_automation',
        key ? { target_entity: target, automation: key } : { target_entity: target });
    } catch (err) { this._linkSent = undefined; }
  }

  /** Write card options (e.g. automation) into the dashboard config (storage dashboards). */
  async _saveCardOptions(patch) {
    const urlPath = !this._hass.panelUrl || this._hass.panelUrl === 'lovelace' ? null : this._hass.panelUrl;
    const conf = await this._hass.callWS({ type: 'lovelace/config', url_path: urlPath });
    const target = JSON.stringify(this._rawConfig);
    const hits = [];
    const walk = (o) => {
      if (Array.isArray(o)) { o.forEach(walk); return; }
      if (!o || typeof o !== 'object') return;
      if (o.type === 'custom:smarthrt-card' && JSON.stringify(o) === target) hits.push(o);
      Object.values(o).forEach(walk);
    };
    walk(conf);
    if (hits.length !== 1) throw new Error('card not found');
    for (const [k, v] of Object.entries(patch)) { if (v === undefined) delete hits[0][k]; else hits[0][k] = v; }
    await this._hass.callWS({ type: 'lovelace/config/save', url_path: urlPath, config: conf });
  }

  _openAutomation() {
    const admin = !!this._hass.user?.is_admin;
    if (admin && this._deviceId()) { this._openAutoScreen(this._deviceId()); return; }
    const moreInfo = (eid) => this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: eid }, bubbles: true, composed: true }));
    const { mode, entity } = smarthrtAutoMode(this._automationOption());
    if (mode === 'custom') {
      const id = this._hass.states[entity]?.attributes?.id;
      if (admin && id) smarthrtNavigate(`/config/automation/edit/${id}`); else moreInfo(entity);
      return;
    }
    const dev = this._deviceId();
    if (!dev) return;
    const st = smarthrtFindAuto(this._hass, dev);
    if (st) {
      if (admin) smarthrtNavigate(`/config/automation/edit/${st.attributes.id}`); else moreInfo(st.entity_id);
      return;
    }
    if (admin) this._openAutoScreen(dev); // missing automation: creation screen
  }

  /** Configuration screen inside the card (normal page scroll, back arrow). */
  _openAutoScreen(dev) {
    this._autoScreen = true;
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        .as-inner { padding: 8px 12px 16px; color: var(--primary-text-color); }
        .as-head { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; }
        .as-back { background: none; border: none; cursor: pointer; color: var(--primary-text-color); padding: 4px; line-height: 0; }
        .as-title { font-size: 0.85em; font-weight: 700; text-transform: uppercase; color: var(--secondary-text-color); }
      </style>
      <ha-card><div class="as-inner">
        <div class="as-head">
          <button class="as-back" id="as-back" title="${this._tr('title_back')}"><ha-icon icon="mdi:arrow-left"></ha-icon></button>
          <span class="as-title">${smarthrtT('editor_auto_title')} — ${this._displayName()}</span>
        </div>
        <div id="as-body"></div>
      </div></ha-card>`;
    if (!this._autoPanel) {
      this._autoPanel = document.createElement('smarthrt-auto-panel');
      this._autoPanel.style.display = 'block';
      this._autoPanel.editable = true;
      this._autoPanel.addEventListener('smarthrt-automation-changed', async (ev) => {
        ev.stopPropagation();
        if (ev.detail.mode === 'custom' && !ev.detail.value) return; // wait for the automation choice
        try { // stored in the integration by the panel; an option of the card would win: removed
          if (this._config.automation !== undefined) await this._saveCardOptions({ automation: undefined });
          this._autoPanel.showMessage(`✔ ${smarthrtT('editor_auto_saved')}`);
        } catch (_) {
          this._autoPanel.showMessage(smarthrtT('editor_auto_other_choice'));
        }
      });
    }
    this._autoPanel.automation = this._automationOption();
    this._autoPanel.room = this._config.name;
    this._autoPanel.hass = this._hass;
    this._autoPanel.deviceId = dev;
    this.shadowRoot.getElementById('as-body').appendChild(this._autoPanel);
    this.shadowRoot.getElementById('as-back').addEventListener('click', () => this._closeAutoScreen());
    this.shadowRoot.addEventListener('smarthrt-close', () => { this._autoScreen = false; });
  }

  /** SmartHRT is there without what the card needs: version too old (its number is not reliable:
   *  several releases announce a wrong one), or entities disabled by the user. */
  _outdated() {
    const dev = !this._fixed() && this._hass.config?.state !== 'STARTING' && this._deviceId();
    return !!dev && ['sensor_state', 'switch_enabled', 'time_stop', 'time_target', 'number_setpoint'].some((k) => !this._devIndex()?.[SMARTHRT_TK[k]]);
  }

  /** SmartHRT computes, but nothing heats: said on the front face. */
  _updateAlert() {
    const old = this._outdated();
    const key = old ? 'alert_update' : { no_automation: 'alert_heaters', no_heater: 'alert_heaters', automation_off: 'alert_automation_off' }[!this._fixed() && this._climate()?.attributes.heating];
    this._el.alert.hidden = !key;
    if (key) this._el.alert.textContent = `⚠ ${this._tr(key)}`;
    this._el.alert.title = this._tr(old ? 'alert_update_hint' : 'alert_open');
    this._el.alert.disabled = !this._hass.user?.is_admin;
  }

  _closeAutoScreen() {
    this._autoScreen = false;
    if (this._expertMode) { this._renderExpert(); this._fetchExpertData(); }
    else { this._renderFront(); this._update(); }
  }

  // ── Fixed-duration recovery: same front face, the arc sets the duration ──
  _fixed() {
    const ents = this._hass?.entities;
    if (this._fixedCache?.ents !== ents || this._fixedCache.config !== this._config) {
      this._fixedCache = { ents, config: this._config, map: smarthrtFixed(this._hass, this._config) };
    }
    return this._fixedCache.map;
  }
  _fixedState(fixed, key) {
    const s = this._hass.states, sw = s[fixed.smart];
    switch (key) {
      case 'switch_enabled': return sw?.state ?? null;
      case 'number_setpoint': return String(parseFloat(s[fixed.duration]?.state) / 60); // hours
      case 'time_target': return s[fixed.target_hour]?.state ?? null;
      case 'sensor_relay': return sw?.attributes.start ?? null;
      case 'sensor_stop': return sw?.attributes.target ?? null;
      default: return null;
    }
  }
  /** What differs from a room: no temperature, drops of the heater instead. */
  _updateFixed(fixed, hours, isOn) {
    const a = this._hass.states[fixed.smart]?.attributes || {};
    const label = !isOn ? this._tr('mode_disabled') : a.heating ? this._modeInfo('heating_on').label : this._tr('fixed_waiting');
    const color = isOn ? (a.heating ? SMARTHRT_FIXED_COLOR : 'var(--secondary-text-color)') : 'rgba(128,128,128,0.45)';
    this._el.modeIcon.textContent = a.heating ? '●' : '○';
    this._el.modeLabel.textContent = label;
    this._el.modeIcon.style.color = this._el.modeLabel.style.color = color;
    const min = Math.round(hours * 60);
    this._el.tspVal.textContent = isNaN(min) ? '—' : `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}`;
    this._el.tspVal.title = this._tr('fixed_duration');
    this._el.tspUnit.textContent = '';
    this._el.curTemp.textContent = a.fault ? `⚠ ${this._tr('fixed_fault')}` : a.retries ? `↻ ${a.retries}` : '';
    this._el.curTemp.title = a.retries ? this._tr('fixed_retries') : '';
    if (!isOn) this._el.timeTo.textContent = '';
    this._drawArc(hours, NaN, isOn, { max: SMARTHRT_FIXED_HOURS, rim: isOn && a.heating ? SMARTHRT_FIXED_COLOR : '#546e7a' });
  }

  // ── SmartHRT instance resolution ─────────────────────────────────────
  /** SmartHRT device id: from the entity prefix (like the entity: of HA cards: a device
   *  recreated with the same name is found again), else from an explicit device_id. */
  _deviceId() {
    if (this._fixed()) return this._fixed().device;
    if (this._config.device_id) return this._config.device_id;
    const ents = this._hass?.entities;
    if (!ents) return null;
    const c = this._devIdCache;
    if (c && c.ents === ents && c.prefix === this._config.prefix) return c.dev;
    let dev = smarthrtDeviceFromPrefix(this._hass, this._config.prefix);
    if (!dev) { // fallback: state sensor by translated suffix
      const id = this._eidBySuffix('sensor_state');
      dev = ents[id]?.platform === 'smarthrt' ? ents[id].device_id : null;
    }
    this._devIdCache = { ents, prefix: this._config.prefix, dev };
    return dev;
  }

  /** Map "domain/translation_key" → entity_id for the SmartHRT device (cached). */
  _devIndex() {
    const ents = this._hass?.entities;
    const dev = this._deviceId();
    if (!ents || !dev) return null;
    const c = this._devIndexCache;
    if (c && c.ents === ents && c.dev === dev) return c.map;
    const map = {};
    for (const e of Object.values(ents)) {
      if (e.device_id !== dev || e.platform !== 'smarthrt' || !e.translation_key) continue;
      map[`${e.entity_id.split('.')[0]}/${e.translation_key}`] = e.entity_id;
    }
    this._devIndexCache = { ents, dev, map };
    return map;
  }

  _displayName() {
    if (this._config.name) return this._config.name;
    const dev = this._hass?.devices?.[this._deviceId()];
    if (dev) return dev.name_by_user || dev.name;
    const p = this._config.prefix;
    return p ? p.charAt(0).toUpperCase() + p.slice(1) : 'SmartHRT';
  }

  set hass(hass) {
    this._hass = hass;
    this._applyLanguageKeys();
    try {
      if (this._rendered && this._frontFixed !== !!this._fixed()) this._rendered = false; // registry just loaded
      if (!this._rendered) { this._render(); this._rendered = true; this._update(); }
      else this._update();
      this._syncAutomationLink(); // once per load (no-op when unchanged)
    } catch(e) {
      console.error('SmartHRT Card error:', e);
      this.shadowRoot.innerHTML = `<ha-card style="padding:12px;color:red;font-size:0.8em;">
        <b>SmartHRT Card error</b><br>${e.message}<br><pre>${e.stack}</pre></ha-card>`;
    }
  }

  _entityDomain(key) {
    if (key.startsWith('sensor')) return 'sensor';
    if (key.startsWith('number')) return 'number';
    if (key.startsWith('switch')) return 'switch';
    if (key.startsWith('select')) return 'select';
    return 'time';
  }

  _suffixCandidates(key) {
    const order = [];
    const uiLang = this._getHaLang();
    order.push(uiLang);
    if (uiLang !== 'en') order.push('en');
    SMARTHRT_LANGS.forEach((lang) => {
      if (!order.includes(lang)) order.push(lang);
    });

    const seen = new Set();
    const candidates = [];
    const trySuffix = (suffix) => {
      if (typeof suffix !== 'string' || !suffix || seen.has(suffix)) return;
      seen.add(suffix);
      candidates.push(suffix);
    };

    order.forEach((lang) => {
      const pack = SMARTHRT_TRANSLATION_CACHE[lang];
      if (pack) trySuffix(pack[key]);
    });
    trySuffix(SMARTHRT_KEYS[key]);
    trySuffix(SMARTHRT_EN_FALLBACK[key]);

    if (!candidates.length) {
      trySuffix(SMARTHRT_EN_FALLBACK[key] || key.replace(/^[^_]+_/, ''));
    }
    return candidates;
  }

  /** entity_id for a card key: by device + translation_key, else by translated suffix. */
  _eid(key) {
    const fixed = this._fixed();
    if (fixed) {
      return { switch_enabled: fixed.smart, sensor_state: fixed.smart, number_setpoint: fixed.duration, time_target: fixed.target_hour,
        sensor_temp_int: this._hass.states[fixed.smart]?.attributes.heater }[key];
    }
    const tk = SMARTHRT_TK[key];
    const byDevice = tk ? this._devIndex()?.[tk] : null;
    return byDevice || this._eidBySuffix(key);
  }

  _eidBySuffix(key) {
    const domain = this._entityDomain(key);
    const prefix = this._config.prefix;
    const candidates = this._suffixCandidates(key);
    const states = this._hass?.states;
    if (states) {
      for (const suffix of candidates) {
        const id = `${domain}.${prefix}_${suffix}`;
        if (states[id]) return id;
      }
    }
    return `${domain}.${prefix}_${candidates[0]}`;
  }
  _tr(key) { return SMARTHRT_KEYS[key] ?? SMARTHRT_EN_FALLBACK[key]; }
  _estate(key) { const fixed = this._fixed(); return fixed ? this._fixedState(fixed, key) : this._hass?.states[this._eid(key)]?.state ?? null; }
  _eattr(key, attr) { return this._hass?.states[this._eid(key)]?.attributes?.[attr] ?? null; }

  _getHaLang() {
    const raw = this._hass?.language
      || this._hass?.locale?.language
      || this._hass?.selectedLanguage
      || 'en';
    return String(raw).toLowerCase().split(/[_-]/)[0];
  }

  _buildModeValues(modeLabels) {
    const values = { ...SMARTHRT_MODE_VALUES_BASE };
    const labels = modeLabels || {};
    Object.keys(SMARTHRT_MODE_VALUES_BASE).forEach((canonical) => {
      const localized = labels[canonical];
      if (typeof localized === 'string' && localized.trim()) {
        values[localized.toLowerCase()] = SMARTHRT_MODE_VALUES_BASE[canonical];
      }
    });
    return values;
  }

  _isValidTranslationPayload(payload) {
    if (!payload || typeof payload !== 'object' || !payload.smarthrt_keys) return false;
    return SMARTHRT_REQUIRED_KEYS.every((k) => typeof payload.smarthrt_keys[k] === 'string');
  }

  async _loadLangKeys(lang) {
    if (SMARTHRT_TRANSLATION_CACHE[lang]) return SMARTHRT_TRANSLATION_CACHE[lang];
    const scriptUrl = new URL(import.meta.url);
    // Reuse the script's own query (?t=… dev cache-buster, ?hacstag=… with HACS) so
    // translation files are refreshed together with the card instead of staying cached.
    const url = new URL(`translations/${lang}.json${scriptUrl.search}`, scriptUrl).href;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`Cannot load ${url}`);
    const payload = await resp.json();
    if (!this._isValidTranslationPayload(payload)) {
      throw new Error(`Invalid translation payload for ${lang}`);
    }
    const pack = {
      ...payload.smarthrt_keys,
      mode_values: this._buildModeValues(payload.mode_values),
    };
    SMARTHRT_TRANSLATION_CACHE[lang] = pack;
    return pack;
  }

  _prefetchAllLangKeys() {
    if (SMARTHRT_LANGS_PREFETCHED) return;
    SMARTHRT_LANGS_PREFETCHED = true;
    SMARTHRT_LANGS.forEach((lang) => {
      this._loadLangKeys(lang).catch(() => {});
    });
  }

  _applyLanguageKeys() {
    const lang = this._getHaLang();
    if (this._activeLang === lang) return;
    this._activeLang = lang;
    const seq = ++this._langApplySeq;

    this._prefetchAllLangKeys();

    this._loadLangKeys(lang)
      .catch(() => this._loadLangKeys('en'))
      .catch(() => ({ ...SMARTHRT_EN_FALLBACK, mode_values: this._buildModeValues({}) }))
      .then((pack) => {
        if (seq !== this._langApplySeq) return;
        SMARTHRT_KEYS = pack;
        if (!this._rendered) return;
        // Drawn before its language was loaded: the fixed labels have to be drawn again
        if (this._frontKeys !== pack && !this._expertMode && !this._el.dialogOverlay.classList.contains('open')) this._render();
        this._update();
      });
  }

  // Light/dark only tunes shadows and the input color-scheme; text, grid and axis
  // colors come from the theme CSS variables. Official signal: hass.themes.darkMode.
  _isDark() {
    const dm = this._hass?.themes?.darkMode;
    if (typeof dm === 'boolean') return dm;
    // Fallback: luminance of the computed card background (any CSS color format).
    const probe = this.shadowRoot?.querySelector('ha-card') || this;
    const m = getComputedStyle(probe).backgroundColor.match(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/);
    if (!m) return false;
    const [r, g, b] = m.slice(1, 4).map(Number);
    return (r*0.299 + g*0.587 + b*0.114) < 128;
  }
  _hexToRgba(hex, a) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return m ? `rgba(${parseInt(m[1],16)},${parseInt(m[2],16)},${parseInt(m[3],16)},${a})` : `rgba(120,144,156,${a})`;
  }
  _datetimeToLocalHHMM(raw) {
    try {
      const dt = new Date(raw.replace(' ', 'T'));
      return new Intl.DateTimeFormat(undefined, { hour:'2-digit', minute:'2-digit', hour12:false }).format(dt);
    } catch(e) { return raw; }
  }
  _modeInfo(mode) {
    const key = (mode || '').toLowerCase();
    const info = SMARTHRT_KEYS.mode_values[key]
              || SMARTHRT_MODE_VALUES_BASE[key]
              || { label: mode||'—', color: '#78909c', icon: '○' };
    return { ...info, glow: this._hexToRgba(info.color, 0.3) };
  }
  /** State shown: the one of SmartHRT, except when it is switched off, or in its daytime state
   *  (heating_on) once the room automation said that it stopped the heaters. */
  _shownMode(isOn) {
    const state = this._estate('sensor_state');
    const label = !isOn ? 'mode_disabled' : state === 'heating_on' && this._climate()?.attributes.heating_reported === false ? 'fixed_waiting' : null;
    return label ? { label: this._tr(label), color: 'var(--secondary-text-color)', icon: '○' } : this._modeInfo(state);
  }
  _polarToXY(cx, cy, r, deg) {
    const rad = (deg-90) * Math.PI / 180;
    return { x: cx + r*Math.cos(rad), y: cy + r*Math.sin(rad) };
  }
  _arc(cx, cy, r, a1, a2) {
    const s = this._polarToXY(cx,cy,r,a1), e = this._polarToXY(cx,cy,r,a2);
    return `M${s.x.toFixed(2)} ${s.y.toFixed(2)} A${r} ${r} 0 ${a2-a1>180?1:0} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
  }
  _tempToAngle(t, mn, mx) {
    return -135 + Math.max(0, Math.min(1, (t-mn)/(mx-mn))) * 270;
  }

  // ── Expert mode: fetch history and build scatter pairs ───────────────
  /** History of the entities behind the error of each recovery. */
  async _fetchRecoveries() {
    const now = Date.now();
    const start = new Date(now - this._config.history_days * 86400000).toISOString();
    const ids = ['sensor_state', 'sensor_temp_int', 'sensor_target', 'number_setpoint'].map((k) => this._eid(k));
    const raw = await this._hass.callApi('GET', `history/period/${start}?end_time=${encodeURIComponent(new Date(now).toISOString())}`
      + `&filter_entity_id=${ids.join(',')}&significant_changes_only=0&minimal_response&no_attributes`);
    const [states, temps, targets, setpoints] = ids.map((id) => (raw.find((s) => s[0]?.entity_id === id) || [])
      .map((p) => ({ t: Date.parse(p.last_changed || p.last_updated), v: p.state })));
    const known = (s) => s.filter((p) => p.v !== 'unknown' && p.v !== 'unavailable');
    const nums = (s) => s.map((p) => ({ t: p.t, v: parseFloat(p.v) })).filter((p) => !isNaN(p.v));
    return smarthrtRecoveries(states, nums(temps), known(targets), nums(setpoints));
  }

  async _fetchExpertData() {
    this._expertLoading = true;
    this._renderExpert();
    const shown = () => this._expertMode && !this._autoScreen; // may be closed while loading
    this._fetchRecoveries()
      .catch((e) => { console.error('SmartHRT recoveries fetch error:', e); return []; })
      .then((d) => { this._perfData = d; if (shown()) this._renderExpert(); });
    try {
      const days  = this._config.history_days;
      const now   = Date.now();
      const start = new Date(now - days * 24 * 3600 * 1000).toISOString();
      const end   = new Date(now).toISOString();
      const rcthId     = this._eid('sensor_rcth');
      const windAvgId  = this._eid('sensor_uwind_avg');
      const windInstId = this._eid('sensor_uwind');
      // WITH attributes (no `no_attributes`): the real learning measurement of each
      // night is published in the `rcth_calculated` attribute of the RCth sensor,
      // and the sensor state itself may not change (attribute-only update).
      const url = `history/period/${start}?end_time=${encodeURIComponent(end)}`
        + `&filter_entity_id=${rcthId},${windAvgId},${windInstId}&significant_changes_only=0`;
      const raw = await this._hass.callApi('GET', url);

      // raw = [[{entity_id, state, attributes, last_updated}, ...], ...]
      const findSeries = (id) => raw.find(s => s.length && s[0].entity_id === id) || [];
      const rcthSeries = findSeries(rcthId);
      const toWindSeries = (series) => series
        .map(p => ({ t: new Date(p.last_updated || p.last_changed).getTime(), v: parseFloat(p.state) }))
        .filter(p => !isNaN(p.v));
      let windSeries = toWindSeries(findSeries(windAvgId));
      // Fallback if the 4h-average sensor is absent: instantaneous wind
      if (!windSeries.length) windSeries = toWindSeries(findSeries(windInstId));

      // The model learns RCth against the 4h-average wind (ADR-013). One point per
      // night = (average wind at calculation time, rcth_calculated).
      // Skipped: index 0 (initial state at window start, not an event in the window),
      // zero values (HA restart resets rcth_calculated and the wind sensors to 0).
      const pairs = [];
      let prevCalc = null;
      rcthSeries.forEach((rp, i) => {
        const calc = parseFloat(rp.attributes?.rcth_calculated);
        const isNew = !isNaN(calc) && calc > 0 && calc !== prevCalc;
        if (!isNaN(calc)) prevCalc = calc;
        if (i === 0 || !isNew) return;
        const t = new Date(rp.last_updated || rp.last_changed).getTime();
        let best = null; // last wind value at or before t
        for (const w of windSeries) {
          if (w.t <= t) best = w; else break; // series are chronological
        }
        if (best && best.v > 0) pairs.push({ u: best.v, rc: calc, t });
      });
      this._expertData = pairs;
    } catch(e) {
      console.error('SmartHRT expert fetch error:', e);
      this._expertData = [];
    }
    this._expertLoading = false;
    if (shown()) this._renderExpert();
  }

  // ── Toggle expert mode ───────────────────────────────────────────────
  _toggleExpert() {
    this._expertMode = !this._expertMode;
    if (this._expertMode) {
      // Mémoriser la hauteur exacte du recto avant de basculer
      const card = this.shadowRoot.querySelector('ha-card');
      this._frontHeight = card ? card.getBoundingClientRect().height : null;
      this._expertData = null;
      this._perfData = null;
      this._perfSel = null;
      this._renderExpert();
      this._fetchExpertData();
    } else {
      this._frontHeight = null;
      this._renderFront();
      this._update();
    }
    // Update gear icon state
    const gear = this.shadowRoot.getElementById('btn-expert');
    if (gear) gear.classList.toggle('active', this._expertMode);
  }

  _render() {
    this._renderFront();
  }

  // ── Front face render ────────────────────────────────────────────────
  _renderFront() {
    const dark = this._isDark();
    const fixed = !!this._fixed();
    this._frontFixed = fixed;
    this._frontKeys = SMARTHRT_KEYS;
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; container-type: inline-size; }
        ha-card { display: block; }
        .card-inner { overflow: hidden; padding: 6px 10px 10px; position: relative; }
        .thermo-wrap { position: relative; width: 160px; height: 160px; margin: 0 auto -5px; }
        .thermo-wrap.unlocked { cursor: grab; }
        .thermo-wrap.unlocked:active { cursor: grabbing; user-select: none; }
        .thermo-svg { position: absolute; top: 0; left: 0; }
        .thermo-center {
          position: absolute; top: 50%; left: 50%;
          transform: translate(-50%,-50%);
          text-align: center; pointer-events: none; width: 120px;
        }
        .mode-icon  { font-size: 1.1em; line-height: 1; margin-bottom: 2px; pointer-events: all; cursor: pointer; }
        .mode-label { font-size: 0.58em; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; margin-bottom: 5px; pointer-events: all; cursor: pointer; }
        .tsp-value  { font-size: 2em; font-weight: 300; line-height: 1; }
        .tsp-unit   { font-size: 0.45em; color: var(--secondary-text-color); vertical-align: super; }
        .current-temp { font-size: 0.8em; color: var(--secondary-text-color); margin-top: 4px; cursor: pointer; text-decoration: underline dotted; pointer-events: all; }
        .alert { display: block; width: 100%; margin-top: 6px; padding: 6px 8px; min-height: 32px; border: 1px solid var(--warning-color, #ff9800); border-radius: 8px; background: transparent; color: var(--primary-text-color); font: inherit; font-size: 0.8em; cursor: pointer; }
        .alert:disabled { cursor: default; } .alert[hidden] { display: none; }
        .switch-toggle { position: absolute; top: 6px; left: 6px; width: 34px; height: 20px; z-index: 10; cursor: pointer; }
        .switch-toggle input { opacity: 0; width: 0; height: 0; position: absolute; }
        .switch-track { position: absolute; inset: 0; border-radius: 20px; background: var(--divider-color); transition: background 0.25s; }
        .switch-toggle input:checked + .switch-track { background: var(--primary-color); }
        .switch-knob { position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%; background: white; transition: transform 0.25s; box-shadow: 0 1px 3px rgba(0,0,0,0.3); pointer-events: none; }
        .switch-toggle input:checked ~ .switch-knob { transform: translateX(14px); }
        .btn-expert {
          position: absolute; top: 4px; right: 6px; z-index: 10;
          background: none; border: none; cursor: pointer;
          font-size: 1.4em; color: var(--secondary-text-color);
          opacity: 0.45; padding: 2px; line-height: 1;
          transition: opacity 0.2s;
        }
        .btn-expert:hover { opacity: 0.9; }
        .btn-info { position: absolute; top: 6px; right: 34px; z-index: 10; width: 22px; height: 22px; border-radius: 50%; border: none; cursor: pointer; background: var(--primary-color); color: var(--text-primary-color, white); font: italic 700 13px/22px Georgia, serif; padding: 0; box-shadow: 0 0 0 3px rgba(3,169,244,0.25); animation: shrt-pulse 2.4s ease-in-out 3; }
        .btn-info[hidden] { display: none; }
        @keyframes shrt-pulse { 50% { box-shadow: 0 0 0 7px rgba(3,169,244,0); } }
        .info-box { text-align: left; max-width: 420px; user-select: text; -webkit-user-select: text; }
        .info-link { display: inline-block; margin-top: 6px; padding: 5px 12px; border-radius: 16px; background: var(--primary-color); color: var(--text-primary-color, white); text-decoration: none; font-size: 0.9em; font-weight: 600; }
        .info-link.secondary { background: transparent; color: var(--primary-color); border: 1px solid var(--primary-color); }
        .info-links { text-align: center; margin: 4px 0 12px; }
        .info-box h3 { text-align: center; }
        .info-box p, .info-box li { font-size: 0.9em; line-height: 1.4; }
        .info-box ol { padding-left: 1.2em; margin: 8px 0 14px; }
        .info-box li { margin-bottom: 6px; word-break: break-word; }
        .btn-expert.active { opacity: 1; color: var(--primary-color); }
        .controls-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 8px; }
        .card-title { font-size: 0.75em; font-weight: 700; text-transform: uppercase; color: var(--secondary-text-color); cursor: pointer; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .time-to-relay { font-size: 0.75em; color: var(--secondary-text-color); text-align: right; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; }
        .btn-group { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
        .adj-btn, .lock-btn { width: 32px; height: 32px; border-radius: 50%; border: 1px solid var(--divider-color); background: transparent; color: var(--secondary-text-color); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; }
        .lock-btn.locked   { border-color: var(--divider-color); filter: grayscale(0) brightness(1); background: var(--secondary-background-color); box-shadow: inset 0 2px 4px rgba(255,255,255,0.2), inset 0 -2px 4px rgba(0,0,0,0.35); }
        .lock-btn.unlocked { border-color: var(--divider-color); filter: grayscale(1) brightness(0.5); opacity: 0.6; }
        .adj-btn.active    { color: var(--primary-color); border-color: var(--divider-color); background: var(--secondary-background-color); box-shadow: inset 0 2px 4px rgba(255,255,255,0.2), inset 0 -2px 4px rgba(0,0,0,0.35); opacity: 0.85; }
        .adj-btn:disabled  { opacity: 0.35; cursor: default; color: var(--primary-text-color); }
        .time-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; }
        .time-block { background: var(--secondary-background-color); border: 1px solid var(--divider-color); border-radius: 10px; padding: 8px 10px; cursor: pointer; text-align: center; }
        .time-block.readonly { cursor: default; opacity: 0.35; }
        .time-block.dimmed { cursor: default; background: rgba(128,128,128,0.06); border-color: rgba(128,128,128,0.15); }
        .time-block.dimmed .time-block-label,
        .time-block.dimmed .time-block-value { color: rgba(128,128,128,0.45); }
        .time-block.dimmed .emoji { filter: grayscale(1) brightness(0.8) opacity(0.4); }
        .time-row { position: relative; }
        .time-block.stoppable { cursor: pointer; opacity: 1; border-color: var(--error-color, #db4437); }
        .time-block.stoppable .emoji { filter: none; }
        .time-block.stoppable .time-block-label { color: var(--error-color, #db4437); }
        .slide { position: absolute; inset: 0; z-index: 5; border-radius: 10px; overflow: hidden; display: flex; align-items: center; justify-content: center; padding: 0 12px 0 60px; background: var(--ha-card-background, var(--card-background-color, white)); border: 1px solid var(--error-color, #db4437); color: var(--primary-text-color); font-size: 0.85em; line-height: 1.2; text-align: center; user-select: none; -webkit-user-select: none; }
        .slide[hidden] { display: none; }
        .slide-fill { position: absolute; left: 0; top: 0; bottom: 0; width: 0; background: var(--error-color, #db4437); opacity: 0.25; pointer-events: none; }
        .slide-knob { position: absolute; left: 4px; top: 4px; bottom: 4px; width: 48px; padding: 0; border: none; border-radius: 8px; background: var(--error-color, #db4437); color: var(--text-primary-color, white); font-size: 1.4em; cursor: grab; touch-action: none; }
        .slide.back .slide-knob, .slide.back .slide-fill { transition: transform 0.2s, width 0.2s; }
        .time-block-label { font-size: 0.6em; font-weight: 600; color: var(--secondary-text-color); text-transform: uppercase; }
        .time-block-label .emoji { font-size: 1.9em; line-height: 1; display: block; margin-bottom: 2px; filter: grayscale(1) brightness(0.5); }
        .time-block-value { font-size: 1.2em; font-weight: 300; }
        .tick       { stroke: var(--divider-color); stroke-width: 1.5; }
        .tick-major { stroke: var(--secondary-text-color); stroke-width: 2; opacity: 0.4; }
        .dialog-overlay { display: none; position: fixed; inset: 0; z-index: 9999; background: rgba(0,0,0,0.7); align-items: center; justify-content: center; backdrop-filter: blur(2px); }
        .dialog-overlay.open { display: flex; }
        .dialog-box { background: var(--ha-card-background, var(--card-background-color, white)); border-radius: var(--ha-card-border-radius, 12px); border: 1px solid var(--divider-color); padding: 24px; min-width: 260px; text-align: center; color: var(--primary-text-color); box-shadow: 0 8px 25px rgba(0,0,0,0.5); }
        .dialog-box h3 { margin: 0 0 15px; font-size: 0.9em; text-transform: uppercase; color: var(--secondary-text-color); letter-spacing: 0.1em; }
        .dialog-box input { font-size: 2.5em; width: 100%; text-align: center; margin: 15px 0; border-radius: 10px; border: 1px solid var(--divider-color); background: var(--secondary-background-color); color: var(--primary-text-color); outline: none; padding: 10px 0; color-scheme: ${dark ? 'dark' : 'light'}; }
        .dialog-btns { display: flex; gap: 12px; justify-content: center; margin-top: 10px; }
        .dialog-alarm { display: flex; gap: 8px; align-items: center; justify-content: center; flex-wrap: wrap; }
        .dialog-alarm[hidden] { display: none; }
        .alarm-toggle { border: 1px solid var(--divider-color); background: transparent; color: var(--secondary-text-color); border-radius: 18px; padding: 6px 14px; cursor: pointer; font-size: 0.95em; filter: grayscale(1); opacity: 0.7; }
        .alarm-toggle.on { background: var(--primary-color); color: var(--text-primary-color, white); border-color: var(--primary-color); filter: none; opacity: 1; }
        .alarm-source { max-width: 100%; padding: 6px; border-radius: 8px; border: 1px solid var(--divider-color); background: var(--secondary-background-color); color: var(--primary-text-color); }
        .dialog-box input:disabled { opacity: 0.45; }
        .btn-ok     { background: var(--primary-color); color: var(--text-primary-color, white); border: none; padding: 10px 20px; border-radius: 8px; font-weight: bold; cursor: pointer; }
        .btn-cancel { background: var(--secondary-background-color); color: var(--primary-text-color); border: 1px solid var(--divider-color); padding: 10px 20px; border-radius: 8px; cursor: pointer; }
        @container (max-width: 219px) {
          .card-inner { padding: 4px 6px 8px; }
          .thermo-wrap { width: 130px; height: 130px; }
          .thermo-svg  { width: 130px; height: 130px; }
          .tsp-value   { font-size: 1.65em; }
          .current-temp { font-size: 0.7em; }
          .adj-btn, .lock-btn { width: 26px; height: 26px; font-size: 0.9em; }
          .btn-group { gap: 4px; }
          .controls-row { gap: 4px; }
          .card-title, .time-to-relay { font-size: 0.65em; }
          .time-block { padding: 5px 6px; }
          .time-block-label .emoji { font-size: 1.5em; }
          .time-block-value { font-size: 1em; }
          .time-row { gap: 4px; }
        }
      </style>
      <ha-card><div class="card-inner">
        <label class="switch-toggle" title="SmartHRT on/off">
          <input type="checkbox" id="switch-enabled" checked>
          <div class="switch-track"></div>
          <div class="switch-knob"></div>
        </label>
        <button class="btn-expert${this._expertMode ? ' active' : ''}" id="btn-expert" title="${this._tr('title_expert')}"${fixed ? ' hidden' : ''}>⚙</button>
        <button class="btn-info" id="btn-info" title="${this._tr('title_info')}" hidden>i</button>
        <div class="thermo-wrap locked" id="thermo-wrap">
          <svg class="thermo-svg" id="thermo-svg" width="160" height="160" viewBox="0 0 200 200"></svg>
          <div class="thermo-center">
            <div class="mode-icon" id="mode-icon">○</div>
            <div class="mode-label" id="mode-label">—</div>
            <div class="tsp-value"><span id="tsp-val">—</span><span class="tsp-unit" id="tsp-unit">°C</span></div>
            <div class="current-temp" id="current-temp"></div>
          </div>
        </div>
        <div class="controls-row">
          <div class="card-title" id="card-title">—</div>
          <div class="btn-group">
            <button class="adj-btn" id="btn-minus" disabled>−</button>
            <button class="lock-btn locked" id="btn-lock">🔒</button>
            <button class="adj-btn" id="btn-plus" disabled>+</button>
          </div>
          <div class="time-to-relay" id="time-to-relay"></div>
        </div>
        <div class="time-row"${fixed ? ' style="grid-template-columns:1fr 1fr"' : ''}>
          <div class="time-block" id="block-stop"${fixed ? ' style="display:none"' : ''}>
            <div class="time-block-label"><span class="emoji">⏹</span>${SMARTHRT_KEYS.label_stop}</div>
            <div class="time-block-value" id="val-stop">—</div>
          </div>
          <div class="time-block readonly" id="block-relay">
            <div class="time-block-label"><span class="emoji">🔥</span><span id="label-relay">${SMARTHRT_KEYS.label_relay}</span></div>
            <div class="time-block-value" id="val-relay">—</div>
          </div>
          <div class="time-block" id="block-target">
            <div class="time-block-label"><span class="emoji" id="target-emoji">🎯</span>${SMARTHRT_KEYS.label_target}</div>
            <div class="time-block-value" id="val-target">—</div>
          </div>
          <div class="slide" id="slide" hidden>
            <div class="slide-fill" id="slide-fill"></div>
            <span>${this._tr('stop_recovery_slide')}</span>
            <button class="slide-knob" id="slide-knob" aria-label="${this._tr('stop_recovery_slide')}">»</button>
          </div>
        </div>
        <button class="alert" id="alert" title="${this._tr('alert_open')}" hidden></button>
      </div></ha-card>
      <div class="dialog-overlay" id="info-overlay">
        <div class="dialog-box info-box">
          <h3 id="info-title"></h3>
          <p id="info-intro"></p>
          <ol id="info-steps"></ol>
          <div class="info-links"><a class="info-link secondary" id="info-link-github" target="_blank" rel="noopener" href="${SMARTHRT_LINK_REPO}"></a></div>
          <div class="dialog-btns">
            <button class="btn-cancel" id="info-dismiss"></button>
            <button class="btn-ok" id="info-close"></button>
          </div>
        </div>
      </div>
      <div class="dialog-overlay" id="dialog-overlay">
        <div class="dialog-box">
          <h3 id="dialog-title">${SMARTHRT_KEYS.dialog_title}</h3>
          <div class="dialog-alarm" id="dialog-alarm" hidden>
            <button class="alarm-toggle" id="alarm-toggle" type="button" title="${this._tr('title_alarm')}">⏰ ${this._tr('label_alarm')}</button>
            <select class="alarm-source" id="alarm-source" title="${this._tr('label_alarm_source')}"></select>
          </div>
          <input type="time" id="dialog-input">
          <div class="dialog-btns">
            <button class="btn-cancel" id="dialog-cancel">${SMARTHRT_KEYS.btn_cancel}</button>
            <button class="btn-ok" id="dialog-ok">OK</button>
          </div>
        </div>
      </div>`;

    this._svgReady = false;
    this._el = {
      wrap:          this.shadowRoot.getElementById('thermo-wrap'),
      svg:           this.shadowRoot.getElementById('thermo-svg'),
      modeIcon:      this.shadowRoot.getElementById('mode-icon'),
      modeLabel:     this.shadowRoot.getElementById('mode-label'),
      tspVal:        this.shadowRoot.getElementById('tsp-val'),
      tspUnit:       this.shadowRoot.getElementById('tsp-unit'),
      curTemp:       this.shadowRoot.getElementById('current-temp'),
      cardTitle:     this.shadowRoot.getElementById('card-title'),
      valStop:       this.shadowRoot.getElementById('val-stop'),
      valRelay:      this.shadowRoot.getElementById('val-relay'),
      valTarget:     this.shadowRoot.getElementById('val-target'),
      alert:         this.shadowRoot.getElementById('alert'),
      timeTo:        this.shadowRoot.getElementById('time-to-relay'),
      switchEl:      this.shadowRoot.getElementById('switch-enabled'),
      blockStop:     this.shadowRoot.getElementById('block-stop'),
      blockTarget:   this.shadowRoot.getElementById('block-target'),
      blockRelay:    this.shadowRoot.getElementById('block-relay'),
      labelRelay:    this.shadowRoot.getElementById('label-relay'),
      slide:         this.shadowRoot.getElementById('slide'),
      dialogOverlay: this.shadowRoot.getElementById('dialog-overlay'),
      dialogInput:   this.shadowRoot.getElementById('dialog-input'),
      dialogAlarm:   this.shadowRoot.getElementById('dialog-alarm'),
      alarmToggle:   this.shadowRoot.getElementById('alarm-toggle'),
      alarmSource:   this.shadowRoot.getElementById('alarm-source'),
      targetEmoji:   this.shadowRoot.getElementById('target-emoji'),
      btnInfo:       this.shadowRoot.getElementById('btn-info'),
      infoOverlay:   this.shadowRoot.getElementById('info-overlay'),
    };
    this._el.wrap.style.touchAction = 'auto';
    this._bindEventsFront();
  }

  // ── Expert chart: error of each recovery ────────────────────────────
  _duration(min) {
    const h = Math.floor(min / 60), m = min % 60;
    return h ? `${h} h${m ? ` ${String(m).padStart(2, '0')}` : ''}` : `${m} min`;
  }

  /** { last: summary line, chart: svg }. Up: minutes early. Down: degrees missing. */
  _perfFace(W, H) {
    const all = this._perfData || [];
    const lang = this._getHaLang();
    const unit = this._eattr('number_setpoint', 'unit_of_measurement') || '°C';
    const hm = (t) => new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit', hour12: false }).format(t);
    const day = (t) => new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric' }).format(t);
    const deg = (v) => `−${new Intl.NumberFormat(lang).format(v)} ${unit}`;
    const value = (r) => (r.early ? this._duration(r.early) : r.short ? deg(r.short) : '✔');
    const comment = (r) => (r.early ? this._tr('perf_early_at').replace('{h}', hm(r.t)) : this._tr(r.short ? 'perf_short_at' : 'perf_ok'));
    const sel = all.find((r) => r.t === this._perfSel) || all[all.length - 1];
    const last = sel ? `<small>${day(sel.target)} · ${this._tr('perf_target')} ${hm(sel.target)} · ${new Intl.NumberFormat(lang).format(sel.setpoint)} ${unit}</small>
      <div><strong>${value(sel)}</strong> <small>${comment(sel)}</small></div>` : '<small>&nbsp;</small><div><strong>—</strong></div>';

    const pad = { t: 16, r: 6, b: 30, l: 42 };
    const half = (H - pad.t - pad.b) / 2, zero = pad.t + half;
    const top = (v, steps) => steps.find((s) => s >= v) || Math.ceil(v);
    const maxE = top(Math.max(0, ...all.map((r) => r.early)), [60, 120, 240, 480, 960]);
    const maxS = top(Math.max(0, ...all.map((r) => r.short)), [1, 2, 4, 6, 10]);
    const up = (m) => zero - (m / maxE) * half, down = (c) => zero + (c / maxS) * half;
    const num = new Intl.NumberFormat(lang);
    const ticks = [[up(maxE), this._duration(maxE)], [up(maxE / 2), this._duration(maxE / 2)], [zero, '0'],
      [down(maxS / 2), `−${num.format(maxS / 2)} ${unit}`], [down(maxS), `−${num.format(maxS)} ${unit}`]];
    let g = `<rect x="${pad.l}" y="${up(15).toFixed(1)}" width="${W - pad.l - pad.r}" height="${(down(0.5) - up(15)).toFixed(1)}" class="ch-band"/>`;
    for (const [y, label] of ticks) {
      g += `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${W - pad.r}" y2="${y.toFixed(1)}" class="${y === zero ? 'ch-axis' : 'ch-grid'}"/>`
        + `<text x="${pad.l - 4}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9" class="ch-text">${label}</text>`;
    }
    g += `<text x="${pad.l}" y="${pad.t - 5}" font-size="9" font-weight="600" class="ch-title">▲${W < 190 ? '' : ` ${this._tr('perf_early')}`}</text>`
      + `<text x="${pad.l}" y="${H - pad.b + 11}" font-size="9" font-weight="600" class="ch-title">▼${W < 190 ? '' : ` ${this._tr('perf_short')}`}</text>`;
    const slot = (W - pad.l - pad.r) / Math.max(all.length, 1);
    const every = Math.ceil(all.length / Math.max(1, Math.floor((W - pad.l - pad.r) / 42))); // readable day labels
    all.forEach((r, i) => {
      const x = (pad.l + slot * (i + 0.5)).toFixed(1), y = (r.early ? up(r.early) : down(r.short)).toFixed(1);
      const op = (0.35 + 0.6 * (i + 1) / all.length).toFixed(2); // older = paler
      g += `<line x1="${x}" y1="${zero}" x2="${x}" y2="${y}" class="ch-stem"/>`
        + `<circle cx="${x}" cy="${y}" r="${r === sel ? 5 : 3.5}" class="ch-dot${r === sel ? ' sel' : ''}" opacity="${r === sel ? 1 : op}"/>`;
      if ((all.length - 1 - i) % every === 0) g += `<text x="${Math.min(x, W - 16)}" y="${H - 3}" text-anchor="middle" font-size="9" class="ch-text">${day(r.target)}</text>`;
      // Whole column = touch target
      g += `<rect x="${(pad.l + slot * i).toFixed(1)}" y="0" width="${slot.toFixed(1)}" height="${H}" class="ch-hit" data-t="${r.t}"><title>${day(r.target)} — ${value(r)} ${comment(r)}</title></rect>`;
    });
    if (!all.length) g += `<text x="${W / 2}" y="${zero - 8}" text-anchor="middle" font-size="10" class="ch-text">${this._tr(this._perfData ? 'perf_none' : 'label_loading')}</text>`;
    return { last, chart: `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${this._tr('title_perf')}">${g}</svg>` };
  }

  /** Values by duration published by SmartHRT, or null: {v: [[low/short, low/long], [high/short, high/long]], hours, points}. */
  _byDuration(coef) {
    const a = this._hass?.states[this._devIndex()?.[`sensor/${coef}_sensor`]]?.attributes;
    return Array.isArray(a?.by_duration) ? { v: a.by_duration, hours: a.by_duration_hours, points: a.by_duration_points || [] } : null;
  }

  _modelName() {
    return this._hass?.states[this._devIndex()?.['sensor/rcth_sensor']]?.attributes?.recovery_model;
  }

  /** What one tab shows: { last: headline, chart: svg }. */
  _expertFace(view, W, H) {
    return view === 'next' ? this._nextFace(W, H) : view === 'perf' ? this._perfFace(W, H) : this._windFace(view, W, H);
  }

  /** Temperature expected until the target hour, computed by SmartHRT ([[unix seconds, °C]]). */
  _nextFace(W, H) {
    const lang = this._getHaLang(), now = Date.now();
    const f = this._eattr('number_setpoint', 'unit_of_measurement') === '°F';
    const nf = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }), deg = (v) => `${nf.format(v)}°`;
    const hm = (t) => new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit', hour12: false }).format(t);
    const pts = (this._eattr('sensor_relay', 'curve') || []).map(([t, c]) => ({ t: t * 1000, v: f ? c * 1.8 + 32 : c }));
    const { total, wind, text } = this._recoveryWhy();
    const ready = pts.length > 1 && pts[pts.length - 1].t > now;
    const running = ['recovery', 'heating_process'].includes(this._estate('sensor_state')), end = Date.parse(this._estate('sensor_target'));
    const hint = wind >= 5 ? this._tr('why_hint').replace('{k}', this._eattr('sensor_relay', 'wind_kmh')) : '';
    const last = ready && total >= 5
      ? `<span title="${hint}"><strong>${text(total)}</strong> <small>${this._tr(wind >= 5 ? 'next_wind' : 'next_calm').replace('{w}', text(wind))}</small></span>`
      : running && !isNaN(end) ? `<strong>${hm(end)}</strong> <small>${this._tr('next_running')}</small>`
      : `<strong>—</strong> <small>${this._tr(!ready && total >= 5 ? 'next_wait' : 'next_none')}</small>`;
    if (!ready) return { last, chart: '' };

    const pad = { t: 22, r: 12, b: 18, l: 12 }, t0 = pts[0].t, t1 = pts[pts.length - 1].t;
    const lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(lo + 1, ...pts.map((p) => p.v));
    const px = (t) => pad.l + (t - t0) / (t1 - t0) * (W - pad.l - pad.r), py = (v) => pad.t + (hi - v) / (hi - lo) * (H - pad.t - pad.b - 18);
    const at = (t) => { const i = Math.max(1, pts.findIndex((p) => p.t >= t)), a = pts[i - 1], b = pts[i]; return a.v + (b.v - a.v) * (t - a.t) / (b.t - a.t); };
    const line = (p) => p.map((q, i) => `${i ? 'L' : 'M'}${px(q.t).toFixed(1)},${py(q.v).toFixed(1)}`).join('');
    const inside = (t) => t >= t0 && t <= t1;
    const relay = Date.parse(this._estate('sensor_relay')), target = Date.parse(this._estate('sensor_target'));
    const heat = total >= 5 && inside(relay) && inside(target) && relay < target;
    const mark = (t, c) => `<circle cx="${px(t).toFixed(1)}" cy="${py(at(t)).toFixed(1)}" r="4" class="nx-dot ${c}"/>`;
    const label = (x, y, anchor, s, c = 'ch-text') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-size="11" class="${c}">${s}</text>`;
    let g = `<path d="${line(pts)}L${px(t1).toFixed(1)},${H - pad.b}L${px(t0).toFixed(1)},${H - pad.b}Z" class="nx-area"/><path d="${line(pts)}" class="nx-line"/>`;
    if (heat) {
      const warm = [{ t: relay, v: at(relay) }, ...pts.filter((p) => p.t > relay && p.t < target), { t: target, v: at(target) }];
      const end = Math.min(px(target), W - 15); // hours never on top of each other
      g += `<path d="${line(warm)}" class="nx-line heat"/>${mark(relay, 'heat')}${mark(target, '')}`
        + label(px(relay), py(at(relay)) + 16, 'middle', deg(at(relay)), 'ch-title') + label(px(target), py(at(target)) - 9, 'middle', deg(at(target)), 'ch-title')
        + label(Math.min(px(relay), end - 34), H - 4, 'middle', hm(relay)) + label(end, H - 4, 'middle', hm(target));
    }
    const here = Math.max(now, t0);
    g += `<circle cx="${px(here).toFixed(1)}" cy="${py(at(here)).toFixed(1)}" r="4.5" class="nx-now"/>`;
    if (!heat || px(relay) - px(here) > 60) g += label(Math.max(2, px(here) - 6), py(at(here)) - 9, 'start', deg(at(here)), 'ch-title');
    if (!heat || px(relay) > 80) g += label(2, H - 4, 'start', hm(t0));
    pts.forEach((p, i) => {
      const x = px(p.t), next = pts[i + 1];
      if (next) g += `<rect x="${x.toFixed(1)}" y="0" width="${(px(next.t) - x).toFixed(1)}" height="${H}" fill="transparent"><title>${hm(p.t)} · ${deg(p.v)}</title></rect>`;
    });
    return { last, chart: `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${this._tr('title_next')}">${g}</svg>` };
  }

  /** RCth or RPth against the wind: what is learned (lines, squares at 10 and 60 km/h) and measured (dots). */
  _windFace(coef, W, H) {
    const lang = this._getHaLang(), unit = coef === 'rcth' ? 'h' : '°C', grid = this._byDuration(coef);
    const num = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
    const day = new Intl.DateTimeFormat(lang, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const lines = grid
      ? ['dur_long', 'dur_short'].map((key, i) => ({ c: i ? 'ch-short' : 'ch-long', y: grid.v.map((row) => row[1 - i]), label: this._tr(key).replace('{h}', num.format(grid.hours[1 - i])) }))
      : [{ c: 'ch-long', y: [parseFloat(this._estate('number_rcth_lw')) || 2, parseFloat(this._estate('number_rcth_hw')) || 1.2] }];
    const signed = (e) => `${e > 0 ? '+' : ''}${e.toFixed(1)}°C`;
    const middle = grid ? (grid.hours[0] + grid.hours[1]) / 2 : 0;
    const dots = grid
      ? grid.points.map((p, i, all) => ({ u: p.u, v: p.v, c: p.h < middle ? 'ch-short' : 'ch-long', op: 0.35 + 0.6 * (i + 1) / all.length,
        text: `${day.format(new Date(p.t * 1000))} · ${p.h.toFixed(1)} h, ${p.u.toFixed(0)} km/h → ${p.v.toFixed(0)} ${unit}\n${this._tr('dur_now')} ${signed(p.now)}, ${this._tr('dur_new')} ${signed(p.dur)}` }))
      : (this._expertData || []).map((p) => ({ u: p.u, v: p.rc, c: 'ch-long', op: 0.9 - 0.7 * Math.min(1, Math.max(0, (Date.now() - p.t) / 86400000) / this._config.history_days),
        text: `${this._tr('label_measured')} ${day.format(new Date(p.t))} · ${p.u.toFixed(1)} km/h → ${p.rc.toFixed(1)} h` }));

    // Now: 4h-average wind (what the model interpolates with), else the instantaneous wind
    const windNow = parseFloat(this._estate('sensor_uwind_avg')) || parseFloat(this._estate('sensor_uwind')) || null;
    const valueNow = parseFloat(this._hass?.states[this._devIndex()?.[`sensor/${coef}_sensor`]]?.state ?? (coef === 'rcth' ? this._estate('sensor_rcth') : null)) || null;
    const mean = (k) => (grid.points.reduce((s, p) => s + Math.abs(p[k]), 0) / grid.points.length).toFixed(2);
    const tip = grid?.points.length ? `${this._tr('dur_error')} (${grid.points.length}) : ${this._tr('dur_now')} ${mean('now')}°C · ${this._tr('dur_new')} ${mean('dur')}°C` : '';
    const last = `<span title="${tip}"><strong>${valueNow === null ? '—' : `${num.format(valueNow)} ${unit}`}</strong> <small>${windNow === null ? '' : this._tr('coef_now').replace('{k}', num.format(Math.round(windNow)))}</small></span>`;

    const pad = { t: 14, r: 8, b: 18, l: 34 };
    const uMax = Math.max(65, windNow || 0, ...dots.map((p) => p.u)) * 1.05, max = Math.max(valueNow || 0, ...lines.flatMap((l) => l.y), ...dots.map((p) => p.v)) * 1.1;
    const px = (u) => (pad.l + u / uMax * (W - pad.l - pad.r)).toFixed(1), py = (y) => (H - pad.b - y / max * (H - pad.t - pad.b)).toFixed(1);
    const mag = 10 ** Math.floor(Math.log10(max / 3)), step = Math.ceil(max / 3 / mag) * mag;
    let g = '';
    for (let y = 0; y <= max; y += step) g += `<line x1="${pad.l}" y1="${py(y)}" x2="${W - pad.r}" y2="${py(y)}" class="${y ? 'ch-grid' : 'ch-axis'}"/><text x="${pad.l - 5}" y="${+py(y) + 3}" text-anchor="end" font-size="10" class="ch-text">${num.format(y)}${y + step > max ? ` ${unit}` : ''}</text>`;
    for (const [u, s] of [[0, '0'], [10, '10'], [60, '60 km/h']]) g += `<text x="${px(u)}" y="${H - 4}" text-anchor="middle" font-size="10" class="ch-text">${s}</text>`;
    // Lines on top of each other: the second one is dashed, both colours stay visible
    const same = lines.length > 1 && lines[0].y.every((v, i) => Math.abs(py(v) - py(lines[1].y[i])) < 2);
    for (const { c, y } of lines) g += `<polyline points="${[[0, y[0]], [10, y[0]], [60, y[1]], [uMax, y[1]]].map(([u, v]) => `${px(u)},${py(v)}`).join(' ')}" class="ch-dur ${c}"${same && c === 'ch-short' ? ' stroke-dasharray="8 8"' : ''}/>`;
    dots.forEach((p, i) => { g += `<circle cx="${px(p.u)}" cy="${py(p.v)}" r="${i === dots.length - 1 ? 5 : 4}" class="ch-pt ${p.c}" opacity="${p.op.toFixed(2)}"><title>${p.text}</title></circle>`; });
    for (const { c, y } of lines) {
      [10, 60].forEach((u, i) => { g += `<rect x="${px(u) - 3.5}" y="${py(y[i]) - 3.5}" width="7" height="7" class="ch-pivot ${c}"><title>${u} km/h → ${num.format(y[i])} ${unit}</title></rect>`; });
    }
    if (!grid && windNow !== null && valueNow !== null) g += `<circle cx="${px(windNow)}" cy="${py(valueNow)}" r="6" class="ch-model"><title>${this._tr('label_model')} · ${windNow.toFixed(1)} km/h → ${valueNow.toFixed(1)} ${unit}</title></circle>`;
    // Name of each line on the line itself: the upper one above, the lower one below
    // (equal values: first one above), never on the axis
    const upper = lines.reduce((a, l) => (l.y[1] > a.y[1] ? l : a));
    lines.forEach((l) => { const { c, y, label } = l, v = +py(y[1]); if (label) g += `<text x="${W - pad.r}" y="${l === upper ? v - 7 : Math.min(v + 15, H - pad.b - 2)}" text-anchor="end" font-size="11" class="ch-name ${c}">${label}</text>`; });
    if (!dots.length) g += `<text x="${pad.l + 6}" y="${H - pad.b - 6}" font-size="10" class="ch-text">${this._tr(this._expertLoading && !grid ? 'label_loading' : 'label_no_history')}</text>`;
    return { last, chart: `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${coef === 'rcth' ? 'RCth' : 'RPth'}">${g}</svg>` };
  }

  // ── Expert face render ───────────────────────────────────────────────
  _renderExpert() {
    // Tabs that this SmartHRT can fill
    const tabs = [
      ...(Array.isArray(this._eattr('sensor_relay', 'curve')) ? [['next', this._tr('tab_next'), this._tr('title_next')]] : []),
      ['perf', this._tr('tab_perf'), this._tr('title_perf')], ['rcth', 'RCth', ''],
      ...(this._byDuration('rpth') ? [['rpth', 'RPth', '']] : []),
    ];
    const view = tabs.some(([v]) => v === this._expertView) ? this._expertView : tabs[0][0];

    const adaptiveOn = this._estate('switch_adaptive') === 'on';
    // SmartHRT on/off and its heating automation out of step:
    // on + automation off = nothing drives the heaters (red, blinking);
    // off + automation on = stops still apply (orange, e.g. after an upgrade).
    const autoId = this._linkedAutomation();
    const autoState = autoId ? this._hass.states[autoId]?.state : undefined;
    const smartState = this._estate('switch_enabled');
    const [autoClass, autoIcon, autoTitle] = smartState === 'on' && autoState === 'off' ? ['auto-off', 'mdi:robot-off', 'title_auto_disabled']
      : smartState === 'off' && autoState === 'on' ? ['auto-on', 'mdi:robot-confused', 'title_auto_still_on'] : ['', 'mdi:robot', 'title_automation'];
    // Learning strength: only the usual model of SmartHRT uses it
    const relaxVal = parseFloat(this._estate('number_relax'));
    const relax = view === 'rcth' && !this._byDuration('rcth') && this._modelName() !== 'kalman' && !isNaN(relaxVal);

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; container-type: inline-size; }
        ha-card { display: block; }
        /* Same height as the front face */
        .exp-inner { padding: 2px 10px 0; color: var(--primary-text-color); box-sizing: border-box; display: flex; flex-direction: column; }
        .exp-header { display: flex; align-items: center; flex-shrink: 0; }
        .exp-back { width: 36px; height: 36px; margin-left: -6px; padding: 0; border: none; background: none; color: var(--secondary-text-color); cursor: pointer; }
        .exp-title { font-size: 0.75em; font-weight: 700; text-transform: uppercase; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; min-width: 0; }
        /* Push buttons: same look as the lock of the front face */
        .exp-acts { display: flex; gap: 6px; flex-shrink: 0; }
        .exp-acts button { flex: 1 1 0; min-width: 0; height: 42px; padding: 0 2px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border: 1px solid var(--divider-color); border-radius: 10px; background: var(--secondary-background-color); box-shadow: inset 0 1px 1px rgba(255,255,255,0.08), inset 0 -1px 1px rgba(0,0,0,0.15); color: var(--secondary-text-color); font: inherit; cursor: pointer; }
        .exp-acts span { max-width: 100%; font-size: 0.72em; line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .exp-acts i { font-style: normal; line-height: 1; }
        .exp-acts ha-icon { --mdc-icon-size: 18px; flex-shrink: 0; }
        .exp-acts .off i, .exp-acts .grey i { filter: grayscale(1); opacity: 0.7; }
        .exp-acts .off { background: transparent; box-shadow: none; }
        .exp-acts .off span { opacity: 0.6; }
        .exp-acts .auto-off { color: var(--error-color, #db4437); } .exp-acts .auto-off ha-icon { animation: smarthrt-blink 1s steps(2, start) infinite; }
        @keyframes smarthrt-blink { to { visibility: hidden; } }
        .exp-acts .auto-on { color: var(--warning-color, #ff9800); }
        .exp-last { line-height: 1.25; margin: 6px 2px 2px; flex-shrink: 0; }
        .exp-last small { font-size: 0.75em; color: var(--secondary-text-color); }
        .exp-last strong { font-size: 1.4em; font-weight: 400; }
        .relax-row { display: flex; align-items: center; gap: 6px; flex-shrink: 0; font-size: 0.72em; color: var(--secondary-text-color); }
        .relax-slider { flex: 1; min-width: 0; accent-color: var(--primary-color); cursor: pointer; }
        .relax-slider:disabled { opacity: 0.3; cursor: default; }
        .chart-wrap { flex: 1; min-height: ${this._frontHeight ? 0 : 165}px; overflow: hidden; }
        .chart-wrap svg { display: block; }
        /* Tabs: at the bottom, edge to edge */
        .exp-tabs { display: flex; flex-shrink: 0; margin: 2px -10px 0; border-top: 1px solid var(--divider-color); }
        .exp-tabs button { flex: 1 1 auto; min-width: 0; height: 36px; padding: 0 4px; border: none; border-top: 2px solid transparent; margin-top: -1px; background: none; color: var(--secondary-text-color); font: inherit; font-size: 0.85em; white-space: nowrap; cursor: pointer; }
        .exp-tabs button.on { color: var(--primary-color); border-top-color: var(--primary-color); }
        /* Chart: HA theme variables only (readable in light and dark themes) */
        .ch-grid  { stroke: var(--divider-color); stroke-width: 1; }
        .ch-axis  { stroke: var(--secondary-text-color); stroke-width: 1; opacity: 0.5; }
        .ch-text  { fill: var(--secondary-text-color); }
        .ch-title { fill: var(--primary-text-color); }
        .ch-dot   { fill: var(--primary-color); stroke: none; }
        .ch-band  { fill: var(--success-color, #43a047); opacity: 0.16; }
        .ch-stem  { stroke: var(--primary-color); stroke-width: 2; opacity: 0.45; }
        .ch-dot.sel { stroke: var(--primary-text-color); stroke-width: 1.5; }
        .ch-hit   { fill: transparent; cursor: pointer; }
        .ch-short { --c: #eb6834; } .ch-long { --c: var(--primary-color); }
        .ch-dur { fill: none; stroke: var(--c); stroke-width: 2; }
        .ch-pivot { fill: var(--c); }
        .ch-pt { fill: var(--c); } .ch-pt, .ch-pivot { stroke: var(--ha-card-background, var(--card-background-color, transparent)); stroke-width: 1; }
        .ch-name { fill: var(--c); font-weight: 600; stroke: var(--ha-card-background, var(--card-background-color, transparent)); stroke-width: 3; paint-order: stroke; }
        .ch-model { fill: none; stroke: var(--primary-color); stroke-width: 2; }
        .nx-area { fill: var(--primary-color); opacity: 0.1; }
        .nx-line { fill: none; stroke: var(--primary-color); stroke-width: 2; } .nx-line.heat { stroke: #ef4444; stroke-width: 2.5; }
        .nx-dot { fill: var(--primary-color); } .nx-dot.heat { fill: #ef4444; }
        .nx-now { fill: var(--ha-card-background, var(--card-background-color, white)); stroke: var(--primary-color); stroke-width: 2; }
        @container (max-width: 235px) {
          .exp-acts span, .relax-row label { display: none; } .exp-acts button { height: 36px; }
          .exp-tabs button { font-size: 0.72em; padding: 0 1px; }
          .exp-last strong { font-size: 1.15em; }
        }
      </style>
      <ha-card style="${this._frontHeight ? `height:${this._frontHeight}px;box-sizing:border-box;overflow:hidden;` : ''}"><div class="exp-inner" style="${this._frontHeight ? 'height:100%;' : ''}">
        <div class="exp-header">
          <button class="exp-back" id="btn-expert" title="${this._tr('title_back')}"><ha-icon icon="mdi:arrow-left"></ha-icon></button>
          <span class="exp-title">${this._displayName()}</span>
        </div>
        <div class="exp-acts">
          <button id="btn-adaptive" class="${adaptiveOn ? '' : 'off'}" aria-pressed="${adaptiveOn}" title="${this._tr('title_adaptive')}"><i>🧠</i><span>${this._tr('act_learn')}</span></button>
          ${this._autoButtonVisible() ? `<button id="btn-auto" class="${autoClass}" title="${this._tr(autoTitle)}"><ha-icon icon="${autoIcon}"></ha-icon><span>${this._tr('act_auto')}</span></button>` : ''}
          <button id="btn-detail" class="grey" title="${this._tr('title_details')}"><i>📊</i><span>${this._tr('act_details')}</span></button>
        </div>
        <div class="exp-last">${this._expertFace(view, 240, 120).last}</div>
        ${relax ? `<div class="relax-row" title="${this._tr('relax')}"><label for="relax-slider">${this._tr('relax')}</label>
          <input class="relax-slider" id="relax-slider" type="range" min="0" max="2" step="0.05" value="${relaxVal.toFixed(2)}"${adaptiveOn ? '' : ' disabled'}>
          <b id="relax-val">${relaxVal.toFixed(2)}</b></div>` : ''}
        <div class="chart-wrap" id="chart"></div>
        <div class="exp-tabs">${tabs.map(([v, name, title]) => `<button data-view="${v}" class="${v === view ? 'on' : ''}" aria-pressed="${v === view}" title="${title}">${name}</button>`).join('')}</div>
      </div></ha-card>`;

    // The chart takes the room left by the rest of the face
    const $ = (id) => this.shadowRoot.getElementById(id), chart = $('chart');
    // measured once laid out (ha-card draws its content a moment later), then at each resize
    const draw = () => {
      const w = chart.clientWidth, h = chart.clientHeight;
      if (w && (w !== draw.w || h !== draw.h)) chart.innerHTML = this._expertFace(view, Math.max(120, draw.w = w), Math.max(70, draw.h = h)).chart;
    };
    this._chartSize?.disconnect();
    this._chartSize = new ResizeObserver(draw);
    this._chartSize.observe(chart);
    draw();

    $('btn-expert').addEventListener('click', () => this._toggleExpert());
    this.shadowRoot.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
      this._expertView = b.dataset.view;
      this._renderExpert();
    }));
    chart.addEventListener('click', (e) => {
      const hit = e.target.closest('.ch-hit');
      if (!hit) return;
      this._perfSel = Number(hit.dataset.t);
      this._renderExpert();
    });
    $('btn-auto')?.addEventListener('click', () => this._openAutomation());
    $('btn-detail').addEventListener('click', () => {
      const deviceId = this._deviceId() || this._hass.entities?.[this._eid('sensor_state')]?.device_id;
      history.pushState(null, '', deviceId ? `/config/devices/device/${deviceId}` : '/config/integrations/integration/smarthrt');
      window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
    });
    $('btn-adaptive').addEventListener('click', () => {
      this._hass.callService('switch', adaptiveOn ? 'turn_off' : 'turn_on', { entity_id: this._eid('switch_adaptive') });
    });
    $('relax-slider')?.addEventListener('input', (e) => { $('relax-val').textContent = parseFloat(e.target.value).toFixed(2); });
    $('relax-slider')?.addEventListener('change', (e) => {
      this._hass.callService('number', 'set_value', { entity_id: this._eid('number_relax'), value: parseFloat(e.target.value) });
    });
  }

  // ── Front events ─────────────────────────────────────────────────────
  _bindEventsFront() {
    const r = this.shadowRoot;
    const fireMoreInfo = (key) => () => this.dispatchEvent(new CustomEvent('hass-more-info', {
      detail: { entityId: this._eid(key) }, bubbles: true, composed: true,
    }));
    r.getElementById('card-title').addEventListener('click',   fireMoreInfo('sensor_state'));
    r.getElementById('current-temp').addEventListener('click', fireMoreInfo('sensor_temp_int'));
    r.getElementById('mode-icon').addEventListener('click',    fireMoreInfo('sensor_state'));
    r.getElementById('mode-label').addEventListener('click',   fireMoreInfo('sensor_state'));
    r.getElementById('btn-lock').addEventListener('click',  () => this._toggleLock());
    r.getElementById('btn-plus').addEventListener('click',  () => this._adjustTemp( 0.5));
    r.getElementById('btn-minus').addEventListener('click', () => this._adjustTemp(-0.5));
    r.getElementById('block-stop').addEventListener('click', () =>
      this._openDialog(SMARTHRT_KEYS.dialog_stop, 'time_stop', this._el.valStop.textContent));
    r.getElementById('block-target').addEventListener('click', () =>
      this._openDialog(SMARTHRT_KEYS.dialog_target, 'time_target', this._el.valTarget.textContent));
    this._bindSlide();
    // Typed by the user since the dialog opened: only then OK writes the hour.
    for (const ev of ['input', 'change'])
      this._el.dialogInput.addEventListener(ev, () => { this._dialogDirty = true; });
    this._el.alarmToggle.addEventListener('click', () => {
      const link = this._alarmLink();
      if (!link.switchId) {
        // First press: the integration creates the "SmartHRT alarm <room>" link (enabled)
        // The service returns once the link entities exist; refresh the dialog then
        // (and again shortly after, when their states have reached the browser).
        this._el.alarmToggle.disabled = true;
        this._hass.callService('smarthrt_card', 'link_alarm', { target_entity: this._eid('time_target') })
          .finally(() => {
            this._el.alarmToggle.disabled = false;
            this._alarmLinkCache = null;
            this._syncAlarmDialog();
            setTimeout(() => { this._alarmLinkCache = null; this._syncAlarmDialog(); }, 800);
          });
        return;
      }
      this._hass.callService('switch', this._alarmFollowOn() ? 'turn_off' : 'turn_on', { entity_id: link.switchId });
    });
    this._el.alarmSource.addEventListener('change', (e) => {
      const link = this._alarmLink();
      if (link.selectId) this._hass.callService('select', 'select_option', { entity_id: link.selectId, option: e.target.value });
    });
    this._el.btnInfo.addEventListener('click', () => this._openInfo());
    r.getElementById('info-close').addEventListener('click', () => this._el.infoOverlay.classList.remove('open'));
    r.getElementById('info-dismiss').addEventListener('click', () => {
      const key = this._infoMode() === 'cleanup' ? SMARTHRT_CLEANUP_DISMISS_KEY : SMARTHRT_INFO_DISMISS_KEY;
      try { localStorage.setItem(key, '1'); } catch (e) { /* private mode */ }
      this._el.infoOverlay.classList.remove('open');
      this._update();
    });
    r.getElementById('dialog-cancel').addEventListener('click', () => this._closeDialog());
    r.getElementById('dialog-ok').addEventListener('click',     () => this._confirmDialog());
    r.getElementById('btn-expert').addEventListener('click',    () => this._toggleExpert());
    this._el.alert.addEventListener('click', () => (this._outdated() ? smarthrtNavigate(`/config/devices/device/${this._deviceId()}`) : this._openAutoScreen(this._deviceId())));
    // SmartHRT on/off: the integration enables / disables the room heating automation
    // with it (room_link.py), whatever switches it (card, scripts, voice).
    this._el.switchEl.addEventListener('change', async (e) => {
      const on = e.target.checked;
      await this._syncAutomationLink(true);
      this._hass.callService('switch', on ? 'turn_on' : 'turn_off', {
        entity_id: this._eid('switch_enabled'),
      });
    });
    this._el.wrap.addEventListener('mousedown',  (e) => { if (!this._locked) { e.preventDefault(); this._startDrag(e); } });
    this._el.wrap.addEventListener('touchstart', (e) => { if (!this._locked) this._startDrag(e); }, { passive: true });
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('touchmove', this._onTouchMove);
    window.removeEventListener('mouseup',   this._onMouseUp);
    window.removeEventListener('touchend',  this._onTouchEnd);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('touchmove', this._onTouchMove, { passive: true });
    window.addEventListener('mouseup',   this._onMouseUp);
    window.addEventListener('touchend',  this._onTouchEnd);
  }

  // ── Stop the recovery in progress: tap on 🔥, then slide to confirm ──
  /** A recovery is heating, and the integration knows how to stop it. */
  _recoveryStoppable() {
    const fixed = this._fixed();
    return (fixed ? this._hass.states[fixed.smart]?.attributes.heating === true : ['recovery', 'heating_process'].includes(this._estate('sensor_state')))
      && this._estate('switch_enabled') !== 'off' && !!this._hass?.services?.smarthrt_card?.heating_now;
  }
  _closeSlide() { clearTimeout(this._slideTimer); if (this._el?.slide) this._el.slide.hidden = true; }
  _bindSlide() {
    const slide = this._el.slide, knob = this.shadowRoot.getElementById('slide-knob'), fill = this.shadowRoot.getElementById('slide-fill');
    let x0 = null, x = 0;
    const room = () => slide.clientWidth - knob.offsetWidth - 8;
    const move = (v) => { x = Math.max(0, Math.min(room(), v)); knob.style.transform = `translateX(${x}px)`; fill.style.width = `${x ? x + knob.offsetWidth + 8 : 0}px`; };
    const wait = () => { clearTimeout(this._slideTimer); this._slideTimer = setTimeout(() => this._closeSlide(), 6000); }; // not used: back to the hours
    const release = () => {
      x0 = null;
      if (x >= room() * 0.95) { this._closeSlide(); this._stopRecovery(); return; }
      slide.classList.add('back'); move(0); wait();
    };
    this._el.blockRelay.addEventListener('click', () => {
      if (!this._recoveryStoppable()) return;
      slide.hidden = false; slide.classList.remove('back'); move(0); wait(); knob.focus({ preventScroll: true });
    });
    knob.addEventListener('pointerdown', (e) => { x0 = e.clientX; slide.classList.remove('back'); clearTimeout(this._slideTimer); knob.setPointerCapture?.(e.pointerId); });
    knob.addEventListener('pointermove', (e) => { if (x0 !== null) move(e.clientX - x0); });
    knob.addEventListener('pointerup', () => { if (x0 !== null) release(); });
    knob.addEventListener('pointercancel', () => { if (x0 !== null) { x = 0; release(); } });
    knob.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { this._closeSlide(); return; }
      if (e.key !== 'ArrowRight') return;
      e.preventDefault(); slide.classList.remove('back'); move(x + room() / 5); wait();
      if (x >= room() * 0.95) release();
    });
  }
  _stopRecovery() {
    if (this._recoveryStoppable()) this._hass.callService('smarthrt_card', 'heating_now', { target_entity: this._eid('sensor_state'), action: 'stop_recovery' });
  }

  _toggleLock() {
    this._locked = !this._locked;
    const wrap    = this._el.wrap;
    const btnPlus = this.shadowRoot.getElementById('btn-plus');
    const btnMinus= this.shadowRoot.getElementById('btn-minus');
    const btnLock = this.shadowRoot.getElementById('btn-lock');
    wrap.className = `thermo-wrap ${this._locked ? 'locked' : 'unlocked'}`;
    wrap.style.touchAction = this._locked ? 'auto' : 'none';
    btnPlus.disabled   = this._locked;
    btnMinus.disabled  = this._locked;
    btnPlus.className  = this._locked ? 'adj-btn' : 'adj-btn active';
    btnMinus.className = this._locked ? 'adj-btn' : 'adj-btn active';
    btnLock.textContent = this._locked ? '🔒' : '🔓';
    btnLock.className   = `lock-btn ${this._locked ? 'locked' : 'unlocked'}`;
    this._update();
  }

  _openDialog(title, key, currentVal) {
    this._dialogSuffix = key;
    this._dialogDirty = false;
    this.shadowRoot.getElementById('dialog-title').textContent = title;
    this._el.dialogInput.value = (currentVal && currentVal !== '—') ? currentVal.trim() : '';
    this._el.dialogOverlay.classList.add('open');
    this._syncAlarmDialog();
  }
  _closeDialog()   { this._el.dialogOverlay.classList.remove('open'); this._dialogSuffix = null; }

  // ── ⓘ info: 'upgrade' = plugin without the integration → install SmartHRT Card 2;
  //            'cleanup' = integration installed but the old plugin still loaded → remove it.
  _infoMode() {
    if (this._config.show_upgrade_info) return 'upgrade';
    if (!this._alarmAvailable()) return this._config.alarm ? 'upgrade' : null;
    return smarthrtLegacyPluginPresent(this._hass) ? 'cleanup' : null;
  }
  _showUpgradeInfo() {
    const mode = this._infoMode();
    if (!mode) return false;
    if (this._config.show_upgrade_info) return true;
    const key = mode === 'cleanup' ? SMARTHRT_CLEANUP_DISMISS_KEY : SMARTHRT_INFO_DISMISS_KEY;
    try { return localStorage.getItem(key) !== '1'; } catch (e) { return true; }
  }
  _openInfo() {
    const r = this.shadowRoot;
    const set = (id, key) => { r.getElementById(id).textContent = this._tr(key); };
    const cleanup = this._infoMode() === 'cleanup';
    set('info-title', cleanup ? 'cleanup_title' : 'info_title');
    set('info-intro', cleanup ? 'cleanup_intro' : 'info_intro');
    set('info-dismiss', 'info_dismiss'); set('info-close', 'info_close'); set('info-link-github', 'info_link_github');
    const steps = cleanup
      ? [['cleanup_step1', SMARTHRT_LINK_PLUGIN, 'info_link_plugin'], ['cleanup_step2']]
      : [['info_step1', SMARTHRT_LINK_HACS, 'info_link_hacs'], ['info_step2', SMARTHRT_LINK_ADD, 'info_link_add'], ['info_step3']];
    const ol = r.getElementById('info-steps');
    ol.replaceChildren(...steps.map(([textKey, href, linkKey]) => {
      const li = document.createElement('li');
      li.append(this._tr(textKey));
      if (href) {
        const a = Object.assign(document.createElement('a'), { className: 'info-link', href, target: '_blank', rel: 'noopener', textContent: this._tr(linkKey) });
        li.append(document.createElement('br'), a);
      }
      return li;
    }));
    this._el.btnInfo.title = this._tr(cleanup ? 'title_cleanup' : 'title_info');
    this._el.infoOverlay.classList.add('open');
  }

  // ── Alarm option (smarthrt_card integration) ─────────────────────────
  /** Integration installed = its link_alarm service exists. */
  _alarmAvailable() { return !!this._hass?.services?.smarthrt_card?.link_alarm; }

  /**
   * Find this card's alarm link entities: the integration tags them with
   * `smarthrt_target_entity` = our time target entity (language independent).
   * Cached; rescanned when a cached entity disappears or none was found.
   */
  _alarmLink() {
    const states = this._hass?.states || {};
    const target = this._eid('time_target');
    const c = this._alarmLinkCache;
    const n = Object.keys(states).length;
    // Reuse the cache while the found entity still exists; when no link was found,
    // rescan as soon as entities are added (link just created by the ⏰ button).
    if (c && c.target === target && (c.switchId ? !!states[c.switchId] : c.n === n)) return c;
    let switchId = null, selectId = null;
    for (const [id, st] of Object.entries(states)) {
      if (st.attributes?.smarthrt_target_entity !== target) continue;
      if (id.startsWith('switch.')) switchId = id;
      else if (id.startsWith('select.')) selectId = id;
    }
    this._alarmLinkCache = { target, switchId, selectId, n };
    return this._alarmLinkCache;
  }
  _alarmFollowOn() {
    const { switchId } = this._alarmLink();
    return !!switchId && this._hass.states[switchId]?.state === 'on';
  }

  /** Show/refresh the ⏰ row of the target dialog; hidden without the integration. */
  _syncAlarmDialog() {
    const el = this._el;
    if (!el?.dialogAlarm) return;
    const show = this._dialogSuffix === 'time_target' && this._config.alarm && this._alarmAvailable() && !this._fixed();
    el.dialogAlarm.hidden = !show;
    el.dialogInput.disabled = show && this._alarmFollowOn();
    if (!show) return;
    const on = this._alarmFollowOn();
    el.alarmToggle.classList.toggle('on', on);
    el.alarmToggle.textContent = `⏰ ${this._tr('label_alarm')}`;
    el.alarmToggle.title = this._tr('title_alarm');
    el.alarmSource.title = this._tr('label_alarm_source');
    const { selectId } = this._alarmLink();
    const sel = selectId ? this._hass.states[selectId] : null;
    const opts = sel?.attributes?.options || [];
    const cur = sel?.state;
    const fn = (id) => id === 'none' ? this._tr('label_alarm_none')
      : (this._hass.states[id]?.attributes?.friendly_name || id);
    const sig = JSON.stringify([opts, cur, this._activeLang]);
    if (el.alarmSource.dataset.sig !== sig) { // rebuild only when needed (keeps focus)
      el.alarmSource.dataset.sig = sig;
      el.alarmSource.innerHTML = opts.map((o) =>
        `<option value="${o}"${o === cur ? ' selected' : ''}>${fn(o)}</option>`).join('');
    }
    el.alarmSource.hidden = !on || !sel;
    // Show the live target hour (set by the integration: alarm, or default hour when
    // the link is switched off) as long as the user has not typed another one.
    if (on || !this._dialogDirty) el.dialogInput.value = (this._estate('time_target') || '').slice(0, 5);
  }

  _confirmDialog() {
    const val = this._el.dialogInput.value;
    if (this._dialogSuffix === 'time_target' && this._config.alarm && this._alarmAvailable() && this._alarmFollowOn()) {
      this._closeDialog(); // target driven by the alarm: nothing to write
      return;
    }
    // Unchanged field: nothing to write (a stale value would overwrite the hour
    // just restored by the integration, and become the new default hour).
    if (val && this._dialogSuffix && this._dialogDirty) {
      this._hass.callService('time', 'set_value', {
        entity_id: this._eid(this._dialogSuffix), time: val,
      });
    }
    this._closeDialog();
  }

  _startDrag(e) { this._dragging = true; this._onDrag(e); }
  _endDrag()    { this._dragging = false; }
  _onDrag(e) {
    if (!this._dragging || this._locked) return;
    const { left, top, width, height } = this._el.wrap.getBoundingClientRect();
    const pt = e.touches ? e.touches[0] : e;
    let ang = Math.atan2(pt.clientY-(top+height/2), pt.clientX-(left+width/2)) * 180/Math.PI + 90;
    if (ang > 180) ang -= 360;
    if (ang < -180) ang += 360;
    if (ang < -135 || ang > 135) return;
    const { min_temp:mn, max_temp:mx } = this._range();
    this._setTemp(Math.round((mn + ((ang+135)/270)*(mx-mn)) * 2) / 2);
  }

  _range() { return this._fixed() ? { min_temp: 0, max_temp: SMARTHRT_FIXED_HOURS } : this._config; }
  _setTemp(value) {
    if (this._fixed()) value = Math.max(0.5, value) * 60; // hours → minutes
    this._hass.callService('number', 'set_value', { entity_id: this._eid('number_setpoint'), value });
  }
  _adjustTemp(delta) {
    const cur = parseFloat(this._estate('number_setpoint'));
    const { min_temp:mn, max_temp:mx } = this._range();
    if (!isNaN(cur)) this._setTemp(Math.max(mn, Math.min(mx, cur+delta)));
  }

  _update() {
    if (!this._hass) return;
    if (this._autoScreen) { if (this._autoPanel) this._autoPanel.hass = this._hass; return; }
    if (this._expertMode) { this._renderExpert(); return; }
    if (!this._el) return;

    this._el.cardTitle.textContent = this._displayName();
    this._updateAlert();

    const switchState = this._estate('switch_enabled');
    const isOn = (switchState !== 'off');
    this._el.switchEl.checked = isOn;

    const mode = this._shownMode(isOn);
    this._el.modeIcon.textContent  = mode.icon;
    this._el.modeLabel.textContent = mode.label;

    const tsp = parseFloat(this._estate('number_setpoint'));
    this._el.tspVal.textContent = isNaN(tsp) ? '—' : tsp.toFixed(1);

    const dimColor = 'rgba(128,128,128,0.45)';
    this._el.modeIcon.style.color   = isOn ? mode.color : dimColor;
    this._el.modeLabel.style.color  = isOn ? mode.color : dimColor;
    this._el.tspVal.style.color     = isOn ? ''          : dimColor;
    this._el.tspUnit.style.color    = isOn ? 'var(--secondary-text-color)' : dimColor;

    this._el.blockStop.classList.toggle('dimmed',   !isOn);
    this._el.blockTarget.classList.toggle('dimmed', !isOn);

    const cur  = parseFloat(this._estate('sensor_temp_int'));
    const unit = this._eattr('sensor_temp_int', 'unit_of_measurement') || '°C';
    this._el.tspUnit.textContent = unit;
    this._el.curTemp.textContent = isNaN(cur) ? '' : `🌡 ${cur.toFixed(1)}${unit}`;

    const relay = this._estate('sensor_relay');
    this._el.valRelay.textContent = (relay && relay !== 'unknown' && relay !== 'unavailable')
      ? this._datetimeToLocalHHMM(relay) : '—';

    const stoppable = this._recoveryStoppable();
    this._el.blockRelay.classList.toggle('stoppable', stoppable);
    this._el.blockRelay.classList.toggle('readonly', !stoppable);
    this._el.blockRelay.title = stoppable ? this._tr('stop_recovery_title') : '';
    this._el.labelRelay.textContent = stoppable ? this._tr('stop_recovery') : SMARTHRT_KEYS.label_relay;
    if (!stoppable) this._closeSlide();

    // Next event countdown, from SmartHRT timestamp sensors: during the day the next
    // event is the heating stop, at night the recovery start. (SmartHRT's own
    // time_to_recovery stays at 0 all day: the next recovery is only computed at stop.)
    const nowMs = Date.now();
    const future = (key) => {
      const raw = this._estate(key);
      const t = raw ? new Date(raw).getTime() : NaN;
      return !isNaN(t) && t > nowMs ? t : null;
    };
    const tRelay = future('sensor_relay');
    const tStop  = future('sensor_stop');
    let next = null;
    if (tRelay && (!tStop || tRelay <= tStop)) next = { t: tRelay, label: this._tr('label_time_to') };
    else if (tStop) next = { t: tStop, label: this._tr('label_time_to_stop') };
    if (next) {
      const mins = Math.round((next.t - nowMs) / 60000);
      const h = Math.floor(mins / 60), m = mins % 60;
      const timeVal = h > 0 ? `${h}h${m > 0 ? String(m).padStart(2, '0') : ''}` : `${m}min`;
      this._el.timeTo.innerHTML =
        `<span style="font-size:0.75em;opacity:0.7;display:block">${next.label}</span>`
        + `<span style="font-size:1.1em;font-weight:500">${timeVal}</span>`;
    } else {
      this._el.timeTo.textContent = '';
    }

    const stop   = this._estate('time_stop');
    const target = this._estate('time_target');
    this._el.valStop.textContent   = stop   ? stop.slice(0,5)   : '—';
    this._el.valTarget.textContent = target ? target.slice(0,5) : '—';
    // ⏰ instead of 🎯 when the target hour follows the phone alarm
    const following = this._config.alarm && this._alarmAvailable() && this._alarmFollowOn();
    this._el.btnInfo.hidden = !this._showUpgradeInfo();
    this._el.targetEmoji.textContent = following ? '⏰' : '🎯';
    this._el.targetEmoji.style.filter = (following && isOn) ? 'none' : ''; // colored when active
    this._el.blockTarget.title = following ? this._tr('title_alarm') : '';
    if (this._el.dialogOverlay.classList.contains('open')) this._syncAlarmDialog();

    if (this._fixed()) this._updateFixed(this._fixed(), tsp, isOn);
    else this._drawArc(tsp, cur, isOn);
  }

  /** Length of the recovery and share of the wind (min, to 5 min), computed by SmartHRT; 0 with older versions. */
  _recoveryWhy() {
    const round5 = (key) => Math.round((Number(this._eattr('sensor_relay', key)) || 0) / 5) * 5;
    const text = (min) => min < 60 ? `${min}min` : `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}`;
    return { total: this._fixed() ? 0 : round5('duration_minutes'), wind: round5('wind_minutes'), text };
  }

  /** Why this recovery hour, under the three times. */
  _drawArc(tsp, curTemp, isOn = true, fixed = null) {
    const svg = this._el?.svg || this.shadowRoot.getElementById('thermo-svg');
    const cx = 100, cy = 100, r = 85, p = this._svgId; // unique per card instance (SVG ids)
    const svgNS = 'http://www.w3.org/2000/svg';
    const mn = fixed ? 0 : this._config.min_temp, mx = fixed ? fixed.max : this._config.max_temp;
    const arcColor = !isOn ? 'rgba(128,128,128,0.2)' : (isNaN(tsp) ? '#546e7a' : fixed ? SMARTHRT_FIXED_COLOR : tempToColor(tsp));
    const rimColor = fixed ? fixed.rim : isNaN(curTemp) ? '#546e7a' : tempToColor(curTemp);
    const dark = this._isDark();

    if (!this._svgReady) {
      this._svgReady = true;
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      const defs = document.createElementNS(svgNS, 'defs');

      const grad = document.createElementNS(svgNS, 'radialGradient');
      grad.setAttribute('id', `tg_${p}`);
      grad.setAttribute('cx', '50%'); grad.setAttribute('cy', '50%'); grad.setAttribute('r', '50%');
      [['0%','0'],['70%','0'],['100%','0.5']].forEach(([offset, opacity]) => {
        const s = document.createElementNS(svgNS, 'stop');
        s.setAttribute('offset', offset);
        s.setAttribute('stop-color', rimColor);
        s.setAttribute('stop-opacity', opacity);
        grad.appendChild(s);
      });
      defs.appendChild(grad);

      const fKnob = document.createElementNS(svgNS, 'filter');
      fKnob.setAttribute('id', `fk_${p}`);
      fKnob.setAttribute('x','-80%'); fKnob.setAttribute('y','-80%');
      fKnob.setAttribute('width','260%'); fKnob.setAttribute('height','260%');
      fKnob.innerHTML = `<feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="${dark?'rgba(0,0,0,0.7)':'rgba(0,0,0,0.4)'}"/>`;
      defs.appendChild(fKnob);

      const fArc = document.createElementNS(svgNS, 'filter');
      fArc.setAttribute('id', `fa_${p}`);
      fArc.setAttribute('x','-10%'); fArc.setAttribute('y','-10%');
      fArc.setAttribute('width','120%'); fArc.setAttribute('height','120%');
      fArc.innerHTML = `<feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="${dark?'rgba(0,0,0,0.6)':'rgba(0,0,0,0.3)'}"/>`;
      defs.appendChild(fArc);

      const clip = document.createElementNS(svgNS, 'clipPath');
      clip.setAttribute('id', `dc_${p}`);
      const cc = document.createElementNS(svgNS, 'circle');
      cc.setAttribute('cx', cx); cc.setAttribute('cy', cy); cc.setAttribute('r', '75');
      clip.appendChild(cc);
      defs.appendChild(clip);
      svg.appendChild(defs);

      const base = document.createElementNS(svgNS, 'circle');
      base.setAttribute('cx', cx); base.setAttribute('cy', cy); base.setAttribute('r', '75');
      base.setAttribute('fill', dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)');
      base.setAttribute('stroke', dark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)');
      base.setAttribute('stroke-width', '0.75');
      svg.appendChild(base);

      const gradCircle = document.createElementNS(svgNS, 'circle');
      gradCircle.setAttribute('cx', cx); gradCircle.setAttribute('cy', cy); gradCircle.setAttribute('r', '75');
      gradCircle.setAttribute('fill', `url(#tg_${p})`);
      svg.appendChild(gradCircle);

      [{ dy:6,sw:4,op:dark?0.45:0.18 },{ dy:7,sw:6,op:dark?0.25:0.10 },{ dy:8,sw:9,op:dark?0.12:0.05 }]
        .forEach(({ dy, sw, op }) => {
          const c = document.createElementNS(svgNS, 'circle');
          c.setAttribute('cx', cx); c.setAttribute('cy', String(cy+dy)); c.setAttribute('r', String(75+dy));
          c.setAttribute('fill','none'); c.setAttribute('stroke', `rgba(0,0,0,${op})`);
          c.setAttribute('stroke-width', String(sw)); c.setAttribute('clip-path', `url(#dc_${p})`);
          svg.appendChild(c);
        });

      const tickGroup = document.createElementNS(svgNS, 'g');
      let ticks = '';
      for (let i = 0; i <= 30; i++) {
        const ang = -135 + (i/30)*270, major = i%5 === 0;
        const p1 = this._polarToXY(cx, cy, r+2, ang);
        const p2 = this._polarToXY(cx, cy, r+(major?12:7), ang);
        ticks += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" class="${major?'tick-major':'tick'}"/>`;
      }
      tickGroup.innerHTML = ticks;
      svg.appendChild(tickGroup);

      const track = document.createElementNS(svgNS, 'path');
      track.setAttribute('d', this._arc(cx, cy, r, -135, 135));
      track.setAttribute('stroke', 'rgba(128,128,128,0.15)');
      track.setAttribute('stroke-width', '5');
      track.setAttribute('fill', 'none');
      track.setAttribute('stroke-linecap', 'round');
      svg.appendChild(track);

      const fg = document.createElementNS(svgNS, 'g');
      fg.setAttribute('id', `svg-fg_${p}`);
      svg.appendChild(fg);
    }

    const gradEl = svg.querySelector(`#tg_${p}`);
    if (gradEl) gradEl.querySelectorAll('stop').forEach(s => s.setAttribute('stop-color', rimColor));

    const fgEl = svg.querySelector(`#svg-fg_${p}`);
    if (fgEl) {
      let activePath = '', knob = '';
      if (!isNaN(tsp)) {
        const a = this._tempToAngle(tsp, mn, mx);
        activePath = `<path d="${this._arc(cx,cy,r,-135,a)}" stroke="${arcColor}" stroke-width="5" fill="none" stroke-linecap="round" filter="url(#fa_${p})"/>`;
        const kp = this._polarToXY(cx, cy, r, a);
        knob = `<circle cx="${kp.x}" cy="${kp.y}" r="6" fill="${arcColor}" stroke="white" stroke-width="2" filter="url(#fk_${p})"/>`;
      }
      fgEl.innerHTML = activePath + knob;
    }
  }

  get subscribedEntities() {
    if (!this._config) return [];
    return SMARTHRT_ENTITY_SUFFIX_KEYS.map((k) => this._eid(k));
  }

  static getConfigElement() { return document.createElement('smarthrt-card-editor'); }

  /** Card picker default: the first SmartHRT device found, else the first fixed-duration recovery. */
  static getStubConfig(hass) {
    const e = Object.values(hass?.entities || {}).find((x) => x.platform === 'smarthrt' && x.device_id);
    if (!e) {
      const fixed = Object.values(hass?.entities || {}).find((x) => x.platform === 'smarthrt_card' && x.translation_key === 'fixed_smart' && x.device_id);
      return fixed ? { device_id: fixed.device_id } : { prefix: '' };
    }
    const p = smarthrtDevicePrefix(hass, e.device_id);
    return p ? { prefix: p } : { device_id: e.device_id };
  }
  getCardSize() { return 4; }
}

// ── Heating automation (blueprint smarthrt_card/smarthrt_heating.yaml) ─
// Card option `automation:` (in the card YAML):
//   absent / smarthrt = automation created from the blueprint, entities filled in here;
//   automation.xxx    = the user's own automation (the card button opens it);
//   none              = no heating automation (no button).
// The panel is shared by the visual editor (choice + create/update) and the card's
// configuration screen (create only).
const SMARTHRT_BLUEPRINT_PATH = 'smarthrt_card/smarthrt_heating.yaml';
const SMARTHRT_AUTOMATION_ICON = 'mdi:thermostat-auto';
const smarthrtT = (key) => SMARTHRT_KEYS[key] ?? SMARTHRT_EN_FALLBACK[key] ?? key;
/** Entity_id prefix of a SmartHRT device: common start of its entity ids (sensor.sdb_rcth… → "sdb"). */
const smarthrtDevicePrefix = (hass, dev) => {
  const ids = Object.values(hass?.entities || {})
    .filter((e) => e.platform === 'smarthrt' && e.device_id === dev)
    .map((e) => e.entity_id.split('.')[1]);
  if (ids.length < 2) return null;
  let p = ids[0];
  for (const id of ids) while (p && !id.startsWith(p)) p = p.slice(0, -1);
  const i = p.lastIndexOf('_'); // cut on a word boundary
  return i > 0 ? p.slice(0, i) : null;
};
/** SmartHRT device whose entity prefix is exactly `prefix` (recreated device = same prefix). */
const smarthrtDeviceFromPrefix = (hass, prefix) => {
  if (!prefix) return null;
  const devs = new Set(Object.values(hass?.entities || {})
    .filter((e) => e.platform === 'smarthrt' && e.device_id && e.entity_id.split('.')[1].startsWith(`${prefix}_`))
    .map((e) => e.device_id));
  for (const d of devs) if (smarthrtDevicePrefix(hass, d) === prefix) return d;
  return null;
};
/** Automation id for a new room automation: by entity prefix (survives a recreated device). */
const smarthrtAutoId = (hass, dev) => `smarthrt_heating_${smarthrtDevicePrefix(hass, dev) || dev}`;
/** State of the room's blueprint automation (prefix id, or the device id of 2.1.0 betas), or undefined. */
const smarthrtFindAuto = (hass, dev) => {
  const ids = [smarthrtAutoId(hass, dev), `smarthrt_heating_${dev}`];
  return Object.values(hass?.states || {})
    .find((s) => s.entity_id.startsWith('automation.') && ids.includes(s.attributes?.id));
};
/** Climate entity made by the integration for a SmartHRT device. */
const smarthrtClimate = (hass, dev) => {
  const e = Object.values(hass.entities || {}).find((x) => x.platform === 'smarthrt_card' && x.device_id === dev && x.entity_id.startsWith('climate.'));
  return e && hass.states[e.entity_id];
};
/** Open a Home Assistant page in the current window (standard for cards). */
const smarthrtNavigate = (path) => {
  window.history.pushState(null, '', path);
  window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
};
/** Card option `automation` → { mode, entity }. */
const smarthrtAutoMode = (value) => {
  if (value === 'none' || value === false) return { mode: 'none', entity: null };
  if (typeof value === 'string' && value.startsWith('automation.')) return { mode: 'custom', entity: value };
  return { mode: 'smarthrt', entity: null };
};
const SMARTHRT_AUTO_DEFAULTS = { preheat: true, preheat_minutes: 30, stop_after_target: true, stop_after_target_minutes: 5,
  heat_option: 'comfort', boost_option: 'comfort', off_option: 'frost_protection', normal_preset: '', boost_preset: '',
  main_switch_state: 'on', window_delay: 5 };

/** Minutes heated after the target hour and before the stop hour (only when both matter). */
const smarthrtDurations = (d) => (d.preheat && d.stop_after_target ? Number(d.preheat_minutes) || 0 : 0) + (d.stop_after_target ? Number(d.stop_after_target_minutes) || 0 : 0);

class SmartHRTAutoPanel extends HTMLElement {
  set hass(hass) { this._hass = hass; this._language(); this._render(); }
  set deviceId(dev) { if (dev !== this._dev) { this._dev = dev; this._loadedId = null; this._scanned = null; this._scanId = null; } this._render(); }
  set room(room) { this._room = room; }
  /** true in the visual editor: shows the automation choice (written to the card YAML). */
  set editable(v) { this._editable = !!v; }
  set automation(value) {
    const m = smarthrtAutoMode(value);
    if (!this._data) this._initData();
    this._data.mode = m.mode;
    this._data.automation_entity = m.entity || undefined;
  }

  /** The choice belongs to the instance: stored in the integration, for every card. */
  async _link(value) {
    const target = this._entities()?.smart_switch;
    if (value === null || !target) return; // own automation not chosen yet
    try {
      await this._hass.callService('smarthrt_card', 'link_automation', { target_entity: target, ...(value ? { automation: value } : {}) });
    } catch (err) { this.showMessage(`${smarthrtT('editor_auto_error')} ${err?.message || err}`); }
  }

  /** Alone on a page (orchestrator card), nothing else has loaded the language yet. */
  _language() {
    const card = SmartHRTCard.prototype, lang = card._getHaLang.call(this);
    if (this._lang === lang) return;
    this._lang = lang;
    card._loadLangKeys(lang).then((pack) => { SMARTHRT_KEYS = pack; this._render(true); }).catch(() => {});
  }

  showMessage(text) { if (this._msg) this._msg.textContent = text; }

  _initData() { this._data = { mode: 'smarthrt', ...SMARTHRT_AUTO_DEFAULTS }; }

  _entities() {
    const ents = Object.values(this._hass.entities || {})
      .filter((e) => e.device_id === this._dev && e.platform === 'smarthrt');
    const find = (domain, tk) => ents.find((e) => e.translation_key === tk && e.entity_id.startsWith(`${domain}.`))?.entity_id;
    const out = {
      stop_sensor: find('sensor', 'recoverycalc_hour_timestamp'),
      target_sensor: find('sensor', 'target_hour_timestamp'),
      state_sensor: find('sensor', 'state'),
      smart_switch: find('switch', 'smartheating_mode'),
      adaptive_switch: find('switch', 'adaptive_mode'),
    };
    return Object.values(out).every(Boolean) ? out : null;
  }

  _heaters() { return [].concat(this._data.heater || []).filter(Boolean); }

  /** The room automation: by id, else found by its SmartHRT state sensor (see _scan). */
  _autoState() {
    return smarthrtFindAuto(this._hass, this._dev) || (this._scanId ? Object.values(this._hass.states)
      .find((s) => s.entity_id.startsWith('automation.') && s.attributes?.id === this._scanId) : undefined);
  }

  /** Automation of this room under another id (e.g. created before the device was recreated):
   *  same SmartHRT state sensor in its blueprint inputs. Avoids creating a duplicate. */
  async _scan() {
    if (this._scanned === this._dev) return;
    this._scanned = this._dev;
    const ents = this._entities();
    if (!ents) return;
    const cands = Object.values(this._hass.states).filter((s) => s.entity_id.startsWith('automation.')
      && String(s.attributes?.id || '').startsWith('smarthrt_heating_'));
    for (const s of cands) {
      try {
        const cfg = await this._hass.callApi('GET', `config/automation/config/${s.attributes.id}`);
        if (cfg?.use_blueprint?.input?.state_sensor === ents.state_sensor) {
          this._scanId = s.attributes.id;
          this._sig = null;
          this._render();
          return;
        }
      } catch (_) { /* not readable: skip */ }
    }
  }

  /** Existing blueprint automation → form values (to correct it with "Update"). */
  async _loadExisting() {
    const id = this._autoState()?.attributes?.id;
    if (!id || this._loadedId === id) return;
    this._loadedId = id;
    try {
      const cfg = await this._hass.callApi('GET', `config/automation/config/${id}`);
      this._existingCfg = cfg;
      const inp = cfg?.use_blueprint?.input || {};
      const keep = { mode: this._data.mode, automation_entity: this._data.automation_entity };
      this._data = { ...SMARTHRT_AUTO_DEFAULTS, ...inp, ...keep, heater: [].concat(inp.heater || []).filter(Boolean) };
      this._sig = null;
      this._render();
    } catch (_) { this._existingCfg = null; }
  }

  _schema(part) {
    const d = this._data;
    const num = (min, max, step) => ({ number: { min, max, step, mode: 'box', unit_of_measurement: 'min' } });
    const list = (eid, attr) => (this._hass.states[eid]?.attributes?.[attr] || []).map((o) => ({ value: o, label: o }));
    const pick = (o) => (o.length ? { select: { options: o, mode: 'dropdown', custom_value: true } } : { text: {} });
    if (part === 'mode') {
      return [
        { name: 'mode', selector: { select: { mode: 'list', options: [
          { value: 'smarthrt', label: smarthrtT('editor_auto_mode_smarthrt') },
          { value: 'custom', label: smarthrtT('editor_auto_mode_custom') },
          { value: 'none', label: smarthrtT('editor_auto_mode_none') },
        ] } } },
        ...(d.mode === 'custom' ? [{ name: 'automation_entity', selector: { entity: { domain: 'automation' } } }] : []),
      ];
    }
    if (part === 'hours') { // hours not known (yet): plain numbers
      return [
        { name: 'preheat', selector: { boolean: {} } },
        ...(d.preheat ? [{ name: 'preheat_minutes', selector: num(5, 180, 5) }] : []),
        ...(d.stop_after_target ? [{ name: 'stop_after_target_minutes', selector: num(0, 1435, 1) }] : []),
      ];
    }
    if (part === 'season') {
      const o = /^(input_)?select\./.test(d.main_switch) ? list(d.main_switch, 'options') : [];
      return [{ name: 'main_switch', selector: { entity: {} } }, ...(d.main_switch ? [{ name: 'main_switch_state', selector: pick(o) }] : [])];
    }
    if (part === 'window') {
      return [
        { name: 'window_sensors', selector: { entity: { multiple: true, filter: { domain: 'binary_sensor', device_class: ['window', 'door', 'opening', 'garage_door'] } } } },
        ...(d.window_sensors?.length ? [{ name: 'window_delay', selector: num(1, 60, 1) }] : []),
      ];
    }
    const schema = [{ name: 'heater', required: true, selector: { entity: { multiple: true, domain: ['switch', 'input_boolean', 'select', 'climate'] } } }];
    const hs = this._heaters();
    const sel = hs.find((e) => e.startsWith('select.'));
    if (sel) {
      const o = list(sel, 'options');
      schema.push({ type: 'grid', name: '', schema: ['heat_option', 'boost_option', 'off_option'].map((name) => ({ name, selector: pick(o) })) });
    }
    const clim = hs.find((e) => e.startsWith('climate.'));
    const presets = clim ? list(clim, 'preset_modes') : [];
    if (presets.length) {
      // Empty preset = only switch the heat mode on/off (most floor heatings)
      const o = { select: { mode: 'dropdown', options: [{ value: '', label: smarthrtT('editor_auto_preset_none') }, ...presets] } };
      schema.push({ type: 'grid', name: '', schema: ['normal_preset', 'boost_preset'].map((name) => ({ name, selector: o })) });
    }
    return schema;
  }

  /** One line per setting: what it does now. Its form opens below. */
  _summary(part) {
    const d = this._data, name = (e) => this._hass.states[e]?.attributes?.friendly_name || e;
    const value = (e, v) => { const s = this._hass.states[e]; return (s && this._hass.formatEntityState?.(s, v)) || v; };
    if (part === 'mode') return [smarthrtT(`editor_auto_mode_${d.mode}`).replace(/ *\(.*\)$/, ''), ''];
    if (part === 'season') {
      return [d.main_switch ? smarthrtT('panel_season').replace('{n}', name(d.main_switch)).replace('{s}', value(d.main_switch, d.main_switch_state)) : smarthrtT('panel_season_none'), ''];
    }
    if (part === 'window') {
      const w = [].concat(d.window_sensors || []).filter(Boolean);
      return [w.length ? w.map(name).join(', ') : smarthrtT('panel_window_none'), w.length ? smarthrtT('panel_window').replace('{m}', d.window_delay) : ''];
    }
    const hs = this._heaters(), sel = hs.find((e) => e.startsWith('select.'));
    return [hs.length ? hs.map(name).join(', ') : smarthrtT('panel_heater_none'), sel ? `${value(sel, d.boost_option)} → ${value(sel, d.off_option)}` : ''];
  }

  _build() {
    if (!this._data) this._initData();
    const row = (part, icon) => `<div class="ap-sec" data-s="${part}"><button type="button" class="ap-row" aria-expanded="false"><i>${icon}</i><span class="ap-n"><span></span><small></small></span><ha-icon icon="mdi:chevron-down"></ha-icon></button><div class="ap-form" hidden></div></div>`;
    const step = (key, icon) => `<div class="ap-row" data-k="${key}"><i>${icon}</i><span class="ap-n"><span></span><small></small></span>
      <span class="ap-step"><button type="button" data-by="-1">−</button><b></b><button type="button" data-by="1">+</button></span></div>`;
    this.innerHTML = `<style>
      .ap { color: var(--primary-text-color); }
      .ap [hidden] { display: none !important; }
      .ap-note { font-size: .9em; color: var(--secondary-text-color); margin-bottom: 8px; }
      .ap-row { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 46px; box-sizing: border-box; padding: 4px 0; border: 0; border-top: 1px solid var(--divider-color); background: none; color: inherit; font: inherit; text-align: left; }
      button.ap-row { cursor: pointer; }
      .ap-row > i { font-style: normal; width: 24px; text-align: center; flex: none; }
      .ap-row > ha-icon { color: var(--secondary-text-color); --mdc-icon-size: 20px; flex: none; transition: transform .15s; }
      .ap-row[aria-expanded=true] > ha-icon { transform: rotate(180deg); }
      .ap-n { flex: 1; min-width: 0; line-height: 1.25; overflow-wrap: anywhere; }
      .ap small { display: block; color: var(--secondary-text-color); font-size: .85em; margin-top: 1px; }
      .ap-form { padding: 4px 0 12px; }
      .ap-hours { border-top: 1px solid var(--divider-color); padding-top: 8px; }
      .ap-ends { display: flex; justify-content: space-between; font-size: .9em; }
      .ap-day { display: flex; gap: 2px; height: 28px; margin: 4px 0; font-size: .85em; }
      .ap-day span { min-width: 54px; flex-shrink: 1; display: flex; align-items: center; justify-content: center; border-radius: 5px; overflow: hidden; white-space: nowrap; background: var(--secondary-background-color); color: var(--secondary-text-color); }
      .ap-day .heat { background: #ff8100; color: #1a1a1a; font-weight: 600; } .ap-day .pre { background: #b85a00; color: #fff; font-weight: 600; }
      .ap-hours .ap-row:nth-of-type(3) { border-top: 0; }
      .ap-step { display: flex; align-items: center; flex: none; border: 1px solid var(--divider-color); border-radius: 10px; overflow: hidden; }
      .ap-step button { width: 40px; height: 38px; padding: 0; border: 0; background: var(--secondary-background-color); color: var(--primary-text-color); font-size: 1.3em; line-height: 1; cursor: pointer; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
      .ap-step button:disabled { opacity: .3; cursor: default; }
      .ap-step b { min-width: 66px; text-align: center; font-weight: 500; font-size: .95em; font-variant-numeric: tabular-nums; }
      .ap-go { width: 100%; height: 42px; margin-top: 12px; border: 0; border-radius: 10px; cursor: pointer; background: var(--primary-color); color: var(--text-primary-color, white); font: inherit; font-weight: 600; }
      .ap-link { display: block; margin: 10px auto 0; padding: 4px; border: 0; background: none; color: var(--secondary-text-color); font: inherit; font-size: .9em; text-decoration: underline; cursor: pointer; }
      .ap-msg, .ap-warn { margin-top: 8px; font-size: .9em; color: var(--secondary-text-color); } .ap-warn { color: var(--warning-color, #ff9800); margin: 4px 0; }
      .ap-msg:empty, .ap-warn:empty { display: none; }
      </style><div class="ap"><div class="ap-note"></div>${row('mode', '🤖')}<div class="ap-body">${row('heater', '♨️')}
      <div class="ap-hours"><div class="ap-ends"><span></span><span></span></div><div class="ap-day" role="img"></div>${step('stop_after_target', '🎯')}${step('preheat', '🧠')}<div class="ap-warn"></div></div>
      <div class="ap-form" data-f="hours"></div>${row('season', '❄️')}${row('window', '🪟')}
      <button type="button" class="ap-go"></button></div><button type="button" class="ap-link"></button><div class="ap-msg" role="status"></div></div>`;
    const $ = (s) => this.querySelector(s);
    this._msg = $('.ap-msg');
    this._btn = $('.ap-go');
    this._btn.addEventListener('click', () => this._submit());
    this._open = $('.ap-link');
    this._open.addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('smarthrt-close', { bubbles: true, composed: true }));
      const id = this._autoState()?.attributes?.id;
      if (id) smarthrtNavigate(`/config/automation/edit/${id}`);
    });
    const changed = (ev) => {
      ev.stopPropagation();
      const before = `${this._data.mode}|${this._data.automation_entity || ''}`;
      this._data = { ...this._data, ...ev.detail.value };
      this._msg.textContent = '';
      const after = `${this._data.mode}|${this._data.automation_entity || ''}`;
      if (before !== after) {
        // Choice → card YAML option `automation` (handled by the visual editor)
        const value = this._data.mode === 'none' ? 'none'
          : this._data.mode === 'custom' ? (this._data.automation_entity || null) : undefined;
        this._link(value);
        this.dispatchEvent(new CustomEvent('smarthrt-automation-changed', { detail: { value, mode: this._data.mode }, bubbles: true, composed: true }));
      }
      this._render(true);
    };
    this._forms = {};
    this._opened = new Set();
    for (const part of ['mode', 'heater', 'hours', 'season', 'window']) {
      const form = this._forms[part] = document.createElement('ha-form');
      form.computeLabel = (s) => smarthrtT(`editor_auto_${s.name}`);
      form.computeHelper = (s) => SMARTHRT_KEYS[`help_auto_${s.name}`] ?? SMARTHRT_EN_FALLBACK[`help_auto_${s.name}`];
      form.addEventListener('value-changed', changed);
      $(part === 'hours' ? '[data-f=hours]' : `[data-s=${part}] .ap-form`).append(form);
      $(`[data-s=${part}] .ap-row`)?.addEventListener('click', () => {
        if (!this._opened.delete(part)) this._opened.add(part);
        this._render(true);
      });
    }
    for (const b of this.querySelectorAll('.ap-step button')) {
      const key = b.closest('[data-k]').dataset.k, by = Number(b.dataset.by);
      let timer = null, held = false;
      const stop = () => { clearTimeout(timer); timer = null; };
      b.addEventListener('pointerdown', () => { // kept pressed: goes on
        held = false;
        const again = () => { held = true; this._step(key, by); timer = b.disabled ? null : setTimeout(again, 150); };
        timer = setTimeout(again, 500);
      });
      for (const end of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(end, stop);
      b.addEventListener('click', () => { if (!held) this._step(key, by); held = false; });
    }
  }

  _render(force = false) {
    if (!this._hass || !this._dev) return;
    if (!this._forms) this._build();
    const $ = (s) => this.querySelector(s), d = this._data;
    const existing = this._autoState();
    const admin = !!this._hass.user?.is_admin;
    const ents = this._entities();
    if (existing && admin && d.mode === 'smarthrt') this._loadExisting();
    if (!existing && admin && d.mode === 'smarthrt' && ents) this._scan();
    if (!existing) this._loadedId = null;
    // Form: create (missing), or correct (existing) from the visual editor only.
    const showForm = admin && !!ents && d.mode === 'smarthrt';
    const note = !admin ? 'editor_auto_admin' : d.mode === 'smarthrt' && !ents ? 'editor_auto_missing'
      : d.mode === 'smarthrt' && existing ? '' : `editor_auto_note_${d.mode}`;
    const win = showForm ? this._window() : null;
    const loading = existing && this._loadedId && !this._existingCfg;
    const sig = `${this._dev}|${existing?.entity_id}|${admin}|${!!ents}|${d.mode}|${this._editable}|${!!win}`;
    const redraw = force || this._sig !== sig;
    this._sig = sig;
    $('.ap-note').textContent = note ? smarthrtT(note) : '';
    $('.ap-note').hidden = !note;
    $('.ap-body').hidden = !showForm;
    $('[data-s=mode]').hidden = !admin || !this._editable;
    $('.ap-hours').hidden = !win;
    $('[data-f=hours]').hidden = !!win;
    this._open.textContent = smarthrtT('editor_auto_open');
    this._open.hidden = !(d.mode === 'smarthrt' && existing && admin);
    this._btn.textContent = smarthrtT(existing ? 'editor_auto_update' : 'editor_auto_create');
    for (const part of ['mode', 'heater', 'season', 'window']) {
      const sec = $(`[data-s=${part}]`), [text, more] = this._summary(part);
      // Nothing chosen yet: open at once
      const open = this._opened.has(part) || (part === 'mode' && d.mode !== 'smarthrt') || (part === 'heater' && !loading && !this._heaters().length);
      sec.querySelector('.ap-row').setAttribute('aria-expanded', open);
      sec.querySelector('.ap-form').hidden = !open;
      sec.querySelector('.ap-n span').textContent = text;
      sec.querySelector('.ap-n small').textContent = more;
      sec.querySelector('.ap-n small').hidden = !more;
    }
    if (admin) {
      for (const [part, form] of Object.entries(this._forms)) {
        if (redraw) form.schema = this._schema(part);
        form.hass = this._hass;
        form.data = d;
      }
    }
    if (win) { this._fit(win.length); this._drawHours(win); }
    const inp = this._existingCfg?.use_blueprint?.input;
    const saved = existing && inp ? smarthrtDurations({ ...SMARTHRT_AUTO_DEFAULTS, ...inp }) : 0;
    $('.ap-warn').textContent = win && saved > win.length ? smarthrtT('editor_auto_fitted').replace('{w}', win.length) : '';
  }

  // ── Heated hours, from the target hour to the stop hour ──────────────
  /** Heated period { start, length } in minutes, across midnight; null if the hours are not known. */
  _window() {
    const ents = this._entities();
    const mins = (eid) => {
      const v = this._hass.states[eid]?.state;
      const t = v ? new Date(v) : null;
      return t && !isNaN(t) ? t.getHours() * 60 + t.getMinutes() : null;
    };
    const start = mins(ents?.target_sensor), stop = mins(ents?.stop_sensor);
    if (start === null || stop === null) return null;
    const length = (stop - start + 1440) % 1440;
    return length >= 5 ? { start, length } : null;
  }

  /** Durations kept inside the period. The preheat goes first (learning). */
  _fit(length) {
    const d = this._data;
    const pre = Math.max(5, Math.min(Number(d.preheat_minutes) || 0, 180, length));
    let after = Math.max(0, Math.min(Number(d.stop_after_target_minutes) || 0, length));
    if (d.preheat && d.stop_after_target) after = Math.min(after, length - pre);
    if (pre !== d.preheat_minutes || after !== d.stop_after_target_minutes) this._data = { ...d, preheat_minutes: pre, stop_after_target_minutes: after };
  }

  /** One press on − or +. The two durations never overlap; the heating after the target that reaches the preheat goes on until the stop. */
  _step(key, by) {
    const win = this._window();
    if (!win) return;
    const d = this._data, pre = d.preheat ? d.preheat_minutes : 0, all = !d.stop_after_target, after = all ? win.length - pre : d.stop_after_target_minutes;
    const steps = key === 'preheat' ? [15, 30, 45, 60, 90, 120, 150, 180] : [5, 10, 15, 20, 30, 45, 60, 90, 120, 150, 180, ...Array.from({ length: 21 }, (_, i) => 240 + 60 * i)];
    const move = (now, max) => (by > 0 ? Math.min(max, steps.find((v) => v > now) ?? max) : steps.filter((v) => v < now).pop() ?? 0);
    if (key === 'preheat') {
      const v = move(pre, this._maxPreheat(win.length));
      this._data = { ...d, preheat: v > 0, ...(v > 0 ? { preheat_minutes: Math.max(5, v) } : {}) };
    } else {
      const max = win.length - pre, v = move(after, max);
      this._data = { ...d, stop_after_target: v < max || !max, stop_after_target_minutes: v };
    }
    this._msg.textContent = '';
    this._render();
  }

  /** The preheat can always be switched on: at least 5 minutes, taken from the heating after the target if needed (see _fit). */
  _maxPreheat(length) {
    const d = this._data;
    return Math.min(180, Math.max(5, length - (d.stop_after_target ? d.stop_after_target_minutes : 0)));
  }

  _drawHours(win) {
    const d = this._data, $ = (s) => this.querySelector(s), L = win.length;
    const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    const long = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`);
    const pre = d.preheat ? d.preheat_minutes : 0, all = !d.stop_after_target, after = all ? L - pre : d.stop_after_target_minutes, off = L - pre - after;
    const ends = this.querySelectorAll('.ap-ends span');
    ends[0].textContent = `🎯 ${clock(win.start)}`;
    ends[1].textContent = `${clock(win.start + L)} ⏹️`;
    const parts = [['heat', after, long(after)], ['', off, smarthrtT('panel_off')], ['pre', pre, pre > L / 2 ? `${smarthrtT('panel_preheat')} ${long(pre)}` : long(pre)]].filter(([, n]) => n > 0);
    $('.ap-day').innerHTML = parts.map(([c, n, text]) => `<span class="${c}" style="flex-grow:${n}">${text}</span>`).join('');
    $('.ap-day').setAttribute('aria-label', parts.map(([, , text]) => text).join(', '));
    const row = (key, label, more, value, less, plus, title = '') => {
      const r = $(`[data-k=${key}]`);
      r.title = title;
      r.querySelector('.ap-n span').textContent = label;
      r.querySelector('.ap-n small').textContent = more;
      r.querySelector('b').textContent = value;
      for (const [by, can] of [[-1, less], [1, plus]]) {
        const b = r.querySelector(`[data-by="${by}"]`);
        b.disabled = !can;
        b.setAttribute('aria-label', `${label} ${by > 0 ? '+' : '−'}`);
      }
    };
    row('stop_after_target', smarthrtT('panel_after'),
      all ? smarthrtT('panel_until_stop') : after ? smarthrtT('panel_until').replace('{h}', clock(win.start + after)) : smarthrtT(pre === L ? 'panel_after_covered' : 'panel_after_none'),
      after ? long(after) : smarthrtT('panel_no'), after > 0, !all && after < L - pre);
    row('preheat', smarthrtT('panel_pre'), pre ? smarthrtT('panel_from').replace('{h}', clock(win.start + L - pre)) : smarthrtT('panel_pre_none'),
      pre ? long(pre) : smarthrtT('panel_no'), pre > 0, pre < this._maxPreheat(L), smarthrtT('help_auto_preheat'));
  }

  async _submit() {
    this._btn.disabled = true;
    try {
      await this._write();
      this._render(); // durations saved: no more warning
      this._msg.textContent = `✔ ${smarthrtT('editor_auto_saved')}`;
    } catch (err) {
      this._msg.textContent = `${smarthrtT('editor_auto_error')} ${err?.message || err?.body?.message || err}`;
    } finally {
      this._btn.disabled = false;
    }
  }

  /** Create the automation, or rewrite the existing one (same id, alias kept). */
  async _write() {
    const ents = this._entities();
    const d = this._data;
    const heaters = this._heaters();
    if (!ents) throw new Error(smarthrtT('editor_auto_missing'));
    if (!heaters.length) throw new Error(smarthrtT('editor_auto_heater'));
    const bps = await this._hass.callWS({ type: 'blueprint/list', domain: 'automation' });
    if (!bps?.[SMARTHRT_BLUEPRINT_PATH] || bps[SMARTHRT_BLUEPRINT_PATH].error) throw new Error(smarthrtT('editor_auto_no_blueprint'));
    const input = { ...ents, heater: heaters, preheat: !!d.preheat, preheat_minutes: d.preheat_minutes,
      stop_after_target: !!d.stop_after_target, stop_after_target_minutes: d.stop_after_target_minutes };
    if (heaters.some((e) => e.startsWith('select.'))) Object.assign(input, { heat_option: d.heat_option, boost_option: d.boost_option, off_option: d.off_option });
    if (heaters.some((e) => e.startsWith('climate.'))) Object.assign(input, { normal_preset: d.normal_preset || '', boost_preset: d.boost_preset || '' });
    if (d.main_switch) Object.assign(input, { main_switch: d.main_switch, main_switch_state: d.main_switch_state });
    const windows = [].concat(d.window_sensors || []).filter(Boolean);
    if (windows.length) Object.assign(input, { window_sensors: windows, window_delay: d.window_delay });
    const existing = this._autoState();
    const autoId = existing?.attributes?.id || smarthrtAutoId(this._hass, this._dev);
    const devEntry = this._hass.devices?.[this._dev];
    const room = this._room || devEntry?.name_by_user || devEntry?.name || this._dev;
    const base = existing && this._existingCfg ? this._existingCfg : {
      alias: `SmartHRT – ${room}`,
      description: 'SmartHRT heating automation, created by the SmartHRT card.',
    };
    await this._hass.callApi('POST', `config/automation/config/${autoId}`, {
      ...base, use_blueprint: { path: SMARTHRT_BLUEPRINT_PATH, input },
    });
    this._existingCfg = { ...base, use_blueprint: { path: SMARTHRT_BLUEPRINT_PATH, input } };
    if (!existing) this._setIcon(); // automations have no icon in their config: set it on the entity
  }

  async _setIcon(tries = 20) {
    const st = this._autoState();
    if (!st) { if (tries > 0) setTimeout(() => this._setIcon(tries - 1), 500); return; }
    try {
      await this._hass.callWS({ type: 'config/entity_registry/update', entity_id: st.entity_id, icon: SMARTHRT_AUTOMATION_ICON });
    } catch (_) { /* cosmetic only */ }
  }
}

// ── Visual editor (Lovelace card editor, built on HA's <ha-form>) ─────
const SMARTHRT_EDITOR_DEFAULTS = { min_temp: 13, max_temp: 26, history_days: 10, alarm: true };

class SmartHRTCardEditor extends HTMLElement {
  setConfig(config) { this._config = { ...config }; this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }

  _schema(fixed) {
    const num = (min, max, step, unit) => ({ number: { min, max, step, mode: 'box', ...(unit ? { unit_of_measurement: unit } : {}) } });
    return [
      { name: 'device_id', required: true, selector: { device: { filter: [{ integration: 'smarthrt' }, { integration: 'smarthrt_card', model: 'Fixed-duration recovery' }] } } },
      { name: 'name', selector: { text: {} } },
      ...(fixed ? [] : [
      { type: 'grid', name: '', schema: [
        { name: 'min_temp', selector: num(5, 30, 0.5, '°C') },
        { name: 'max_temp', selector: num(10, 35, 0.5, '°C') },
      ] },
      { name: 'history_days', selector: num(1, 60, 1) },
      { name: 'alarm', selector: { boolean: {} } },
      ]),
    ];
  }

  /** YAML prefix → SmartHRT device, so the device picker shows the right instance. */
  _deviceFromPrefix(prefix) {
    return smarthrtFixed(this._hass, { prefix })?.device || smarthrtDeviceFromPrefix(this._hass, prefix) || undefined;
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => smarthrtT(`editor_${s.name}`);
      this._form.addEventListener('value-changed', (ev) => this._changed(ev));
      this._autoTitle = document.createElement('div');
      this._autoTitle.style.cssText = 'margin-top:24px;padding-top:16px;border-top:1px solid var(--divider-color);font-weight:600;margin-bottom:4px;';
      this._panel = document.createElement('smarthrt-auto-panel');
      this._panel.style.display = 'block';
      this._panel.editable = true;
      this._panel.addEventListener('smarthrt-automation-changed', (ev) => {
        ev.stopPropagation();
        if (this._config.automation === undefined) return; // stored in the integration by the panel
        const { automation, ...cfg } = this._config; // the option of the card would win
        this._emit(cfg);
      });
      this.append(this._form, this._autoTitle, this._panel);
    }
    this._form.hass = this._hass;
    const data = {
      ...SMARTHRT_EDITOR_DEFAULTS,
      ...this._config,
      device_id: this._config.device_id || this._deviceFromPrefix(this._config.prefix),
    };
    const fixed = !!smarthrtFixed(this._hass, { device_id: data.device_id });
    this._form.schema = this._schema(fixed);
    this._form.data = data;
    // Only with the smarthrt_card integration (it provides the blueprint).
    const show = !fixed && !!data.device_id && !!this._hass.services?.smarthrt_card;
    this._autoTitle.style.display = show ? '' : 'none';
    this._panel.style.display = show ? 'block' : 'none';
    if (show) {
      this._autoTitle.textContent = smarthrtT('editor_auto_title');
      if (!this._panelInit) { this._panelInit = true; this._panel.automation = this._config.automation ?? smarthrtClimate(this._hass, data.device_id)?.attributes.automation; }
      this._panel.room = this._config.name;
      this._panel.hass = this._hass;
      this._panel.deviceId = data.device_id;
    }
  }

  _emit(cfg) {
    this._config = cfg;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: cfg }, bubbles: true, composed: true }));
  }

  _changed(ev) {
    ev.stopPropagation();
    let cfg = { ...this._config, ...ev.detail.value };
    // Picked device → written as its entity prefix (found again if the device is recreated)
    const fixed = cfg.device_id && smarthrtFixed(this._hass, { device_id: cfg.device_id });
    const p = fixed ? fixed.smart.split('.')[1] : cfg.device_id && smarthrtDevicePrefix(this._hass, cfg.device_id);
    if (p && this._deviceFromPrefix(p) === cfg.device_id) {
      const { type, device_id, prefix, ...rest } = cfg;
      cfg = { type, prefix: p, ...rest };
    } else if (cfg.device_id) delete cfg.prefix;
    if (!cfg.name) delete cfg.name;
    for (const [k, v] of Object.entries(SMARTHRT_EDITOR_DEFAULTS)) if (cfg[k] === v) delete cfg[k]; // short YAML
    this._emit(cfg);
  }
}

// Guard: the module may be loaded twice (integration + an old Lovelace resource):
// define and register in the card picker only once.
if (!customElements.get('smarthrt-card')) {
  customElements.define('smarthrt-card', SmartHRTCard);
  customElements.define('smarthrt-card-editor', SmartHRTCardEditor);
  customElements.define('smarthrt-auto-panel', SmartHRTAutoPanel);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'smarthrt-card', name: 'SmartHRT Card', get description() { const t = { en: 'SmartHRT thermostat and heating recovery', fr: 'Thermostat et relance du chauffage SmartHRT', de: 'SmartHRT-Thermostat und Aufheizen', es: 'Termostato y arranque de la calefacción SmartHRT', it: 'Termostato e riavvio del riscaldamento SmartHRT' }; return t[(document.querySelector('home-assistant')?.hass?.language || 'en').split('-')[0]] || t.en; }, preview: true, documentationURL: 'https://github.com/ebozonne/smartHRT-card2',
    // Proposed by Home Assistant when an entity of a SmartHRT instance is picked for a new card
    getEntitySuggestion: (hass, id) => {
      const e = hass.entities?.[id];
      const fixed = e?.platform === 'smarthrt_card' && smarthrtFixed(hass, { device_id: e.device_id });
      if (fixed) return { config: { type: 'custom:smarthrt-card', prefix: fixed.smart.split('.')[1] } };
      if (e?.platform !== 'smarthrt' || !e.device_id) return null;
      const prefix = smarthrtDevicePrefix(hass, e.device_id);
      return { config: { type: 'custom:smarthrt-card', ...(prefix ? { prefix } : { device_id: e.device_id }) } };
    } });
  // Other cards and the dashboard: separate files, same cache-buster (absent from the old dashboard plugin)
  for (const file of ['smarthrt-orchestrator-card.js', 'smarthrt-dashboard.js']) {
    import(new URL(`${file}${new URL(import.meta.url).search}`, import.meta.url).href).catch(() => {});
  }
}
