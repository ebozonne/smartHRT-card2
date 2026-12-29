/**
 * SmartHRT Orchestrator Card — modes, return date and typical week of the heating.
 * Loaded by smarthrt-card.js (SmartHRT Card integration), no Lovelace resource to add.
 * Front: slider with one position per mode, return date, evening, optional toggles.
 * ⚙ (administrators): typical week and SmartHRT instances of each mode; creates or
 * updates the automation based on the blueprint smarthrt_card/smarthrt_orchestrator.yaml.
 * The mode, the return date and the evening switch are entities of the integration, created from ⚙.
 *
 * type: custom:smarthrt-orchestrator-card
 * name: Heating                       # optional
 * toggles: [switch.fireplace]         # optional
 * orchestrator: automation.xxx        # optional, only with several orchestrators (default: the first)
 * The mode, the return date and the evening button are those of the orchestrator: nothing to declare.
 */
(() => {
const BLUEPRINT = 'smarthrt_card/smarthrt_orchestrator.yaml';
const NEW_ID = 'smarthrt_orchestrator';
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const MAX_MODES = 4; // modes of the blueprint
// Home Assistant's own assistants: nothing is configured twice
const ADD = { add_smarthrt: '/config/integrations/dashboard/add?domain=smarthrt', add_fixed: '/config/integrations/integration/smarthrt_card' };
const FIX = { no_automation: 'fix_heaters', no_heater: 'fix_heaters', automation_off: 'fix_off' }; // `heating` attribute of a climate entity
const COLORS = ['var(--primary-color)', 'var(--success-color, #43a047)', 'var(--warning-color, #ffa600)', 'var(--error-color, #db4437)'];

const TEXT = {
  en: {
    orchestrator: 'Orchestrator',
    days_left: 'Days left after today', back: 'Typical week from', less: 'One day less', more: 'One day more', pick: 'Choose the date',
    settings: 'Settings', setup: 'Open ⚙ to choose the modes and the SmartHRT instances.', ask_admin: 'Not configured: ask an administrator.',
    disabled: 'The orchestrator automation is off: modes do not control the heating.', unavailable: 'Mode selector unavailable',
    mode_entity: 'Mode selector', return_date: 'Date of return to the typical week (optional)', toggles: 'Extra buttons (optional)', name: 'Title (optional)',
    week: 'Typical week', week_help: 'Tap a day to change its mode.', rooms: 'SmartHRT on in each mode', none: 'no mode',
    rooms_help: 'A mode without any SmartHRT switches them all off.', save: 'Save', create: 'Create the automation', open: 'Open the automation',
    saved: 'Saved. Applied at the next mode change or stop hour.', error: 'Error:', too_many: 'Four modes at most can have days or SmartHRT instances.',
    no_blueprint: 'Blueprint not found: reload the SmartHRT Card integration.', no_smarthrt: 'No SmartHRT instance found.', unknown: 'not in the mode selector',
    create_modes: 'Create the modes', builtin: 'Use the built-in entities', builtin_help: 'The mode and the return date become entities of the integration: no helper needed.', add_mode: 'Add a mode', remove_mode: 'Remove this mode', mode_name: 'Name of the mode', builtin_failed: 'Built-in entities not created: ', default_modes: '🏢 WORK|🏠 HOME|✈️ AWAY', new_mode: 'New mode',
    evening: 'Evening', evening_help: 'Stop hour postponed to 23:59 for these SmartHRT instances, until the next morning.',
    absences: 'Absences', until_back: 'until the return date', absence_help: 'An absence is never a day of the typical week: it lasts until the return date, then the typical week resumes.', all_off: 'all off', add_absence: 'Add an absence', new_absence: 'New absence', rooms_away: 'SmartHRT kept on during this absence', enabled: 'Enabled',
    evening_idle: 'No SmartHRT of the evening is on now (e.g. absence).', evening_none: 'Evening: choose the SmartHRT instances in ⚙.',
    recoveries: 'Recoveries', add_recovery: 'Add a recovery', add_smarthrt: 'Up to a temperature (SmartHRT)', add_fixed: 'For a fixed time, e.g. water heater', fix_heaters: 'heaters to choose', fix_off: 'automation off', fix_many: '{n} recoveries to finish setting up', save_first: 'Save your changes first.', go_back: 'Back',
  },
  fr: {
    orchestrator: 'Orchestrateur',
    days_left: 'Jours restants après aujourd’hui', back: 'Semaine type dès', less: 'Un jour de moins', more: 'Un jour de plus', pick: 'Choisir la date',
    settings: 'Réglages', setup: 'Ouvrir ⚙ pour choisir les modes et les SmartHRT.', ask_admin: 'Non configuré : demander à un administrateur.',
    disabled: 'L’automatisation de l’orchestrateur est désactivée : les modes ne pilotent pas le chauffage.', unavailable: 'Sélecteur de mode indisponible',
    mode_entity: 'Sélecteur de mode', return_date: 'Date de retour à la semaine type (facultatif)', toggles: 'Boutons en plus (facultatif)', name: 'Titre (facultatif)',
    week: 'Semaine type', week_help: 'Toucher un jour pour changer son mode.', rooms: 'SmartHRT actifs dans chaque mode', none: 'aucun mode',
    rooms_help: 'Un mode sans SmartHRT les éteint tous.', save: 'Enregistrer', create: 'Créer l’automatisation', open: 'Ouvrir l’automatisation',
    saved: 'Enregistré. Appliqué au prochain changement de mode ou à la prochaine heure de coupure.', error: 'Erreur :', too_many: 'Quatre modes au plus peuvent avoir des jours ou des SmartHRT.',
    no_blueprint: 'Blueprint introuvable : recharger l’intégration SmartHRT Card.', no_smarthrt: 'Aucune instance SmartHRT trouvée.', unknown: 'absent du sélecteur de mode',
    create_modes: 'Créer les modes', builtin: 'Utiliser les entités intégrées', builtin_help: 'Le mode et la date de retour deviennent des entités de l’intégration : plus besoin de helpers.', add_mode: 'Ajouter un mode', remove_mode: 'Supprimer ce mode', mode_name: 'Nom du mode', builtin_failed: 'Entités intégrées non créées : ', default_modes: '🏢 TRAVAIL|🏠 MAISON|✈️ ABSENT', new_mode: 'Nouveau mode',
    evening: 'Soirée', evening_help: 'Coupure repoussée à 23:59 pour ces SmartHRT, jusqu’au lendemain matin.',
    absences: 'Absences', until_back: 'jusqu’à la date de retour', absence_help: 'Une absence n’est jamais un jour de la semaine type : elle dure jusqu’à la date de retour, puis la semaine type reprend.', all_off: 'tout éteint', add_absence: 'Ajouter une absence', new_absence: 'Nouvelle absence', rooms_away: 'SmartHRT gardés pendant cette absence', enabled: 'Activé',
    evening_idle: 'Aucun SmartHRT de Soirée n’est actif en ce moment (absence, par exemple).', evening_none: 'Soirée : choisir les SmartHRT dans ⚙.',
    recoveries: 'Relances', add_recovery: 'Ajouter une relance', add_smarthrt: 'Jusqu’à une température (SmartHRT)', add_fixed: 'À durée fixe, ex. chauffe-eau', fix_heaters: 'radiateurs à choisir', fix_off: 'automatisation coupée', fix_many: '{n} relances à finir de configurer', save_first: 'Enregistrez d’abord vos modifications.', go_back: 'Retour',
  },
  de: {
    orchestrator: 'Orchestrator',
    days_left: 'Verbleibende Tage nach heute', back: 'Normale Woche ab', less: 'Ein Tag weniger', more: 'Ein Tag mehr', pick: 'Datum wählen',
    settings: 'Einstellungen', setup: '⚙ öffnen, um Modi und SmartHRT-Instanzen zu wählen.', ask_admin: 'Nicht eingerichtet: bitte einen Administrator fragen.',
    disabled: 'Die Orchestrator-Automatisierung ist aus: Die Modi steuern die Heizung nicht.', unavailable: 'Modusauswahl nicht verfügbar',
    mode_entity: 'Modusauswahl', return_date: 'Datum der Rückkehr zur normalen Woche (optional)', toggles: 'Zusätzliche Tasten (optional)', name: 'Titel (optional)',
    week: 'Normale Woche', week_help: 'Einen Tag antippen, um seinen Modus zu ändern.', rooms: 'Aktive SmartHRT je Modus', none: 'kein Modus',
    rooms_help: 'Ein Modus ohne SmartHRT schaltet alle aus.', save: 'Speichern', create: 'Automatisierung erstellen', open: 'Automatisierung öffnen',
    saved: 'Gespeichert. Gilt ab dem nächsten Moduswechsel oder der nächsten Abschaltzeit.', error: 'Fehler:', too_many: 'Höchstens vier Modi können Tage oder SmartHRT-Instanzen haben.',
    no_blueprint: 'Blueprint nicht gefunden: Integration SmartHRT Card neu laden.', no_smarthrt: 'Keine SmartHRT-Instanz gefunden.', unknown: 'nicht in der Modusauswahl',
    create_modes: 'Modi erstellen', builtin: 'Integrierte Entitäten verwenden', builtin_help: 'Modus und Rückkehrdatum werden Entitäten der Integration: keine Helfer nötig.', add_mode: 'Modus hinzufügen', remove_mode: 'Diesen Modus entfernen', mode_name: 'Name des Modus', builtin_failed: 'Integrierte Entitäten nicht erstellt: ', default_modes: '🏢 ARBEIT|🏠 ZUHAUSE|✈️ ABWESEND', new_mode: 'Neuer Modus',
    evening: 'Abend', evening_help: 'Abschaltung dieser SmartHRT auf 23:59 verschoben, bis zum nächsten Morgen.',
    absences: 'Abwesenheiten', until_back: 'bis zum Rückkehrdatum', absence_help: 'Eine Abwesenheit ist nie ein Tag der typischen Woche: Sie dauert bis zum Rückkehrdatum, danach gilt wieder die typische Woche.', all_off: 'alles aus', add_absence: 'Abwesenheit hinzufügen', new_absence: 'Neue Abwesenheit', rooms_away: 'SmartHRT, die während dieser Abwesenheit an bleiben', enabled: 'Aktiviert',
    evening_idle: 'Derzeit ist kein SmartHRT des Abends an (z. B. Abwesenheit).', evening_none: 'Abend: die SmartHRT in ⚙ wählen.',
    recoveries: 'Aufheizungen', add_recovery: 'Aufheizung hinzufügen', add_smarthrt: 'Bis zu einer Temperatur (SmartHRT)', add_fixed: 'Mit fester Dauer, z. B. Warmwasserbereiter', fix_heaters: 'Heizkörper wählen', fix_off: 'Automatisierung aus', fix_many: '{n} Aufheizungen fertig einrichten', save_first: 'Zuerst die Änderungen speichern.', go_back: 'Zurück',
  },
  es: {
    orchestrator: 'Orquestador',
    days_left: 'Días restantes después de hoy', back: 'Semana tipo desde el', less: 'Un día menos', more: 'Un día más', pick: 'Elegir la fecha',
    settings: 'Ajustes', setup: 'Abrir ⚙ para elegir los modos y los SmartHRT.', ask_admin: 'Sin configurar: consultar a un administrador.',
    disabled: 'La automatización del orquestador está desactivada: los modos no controlan la calefacción.', unavailable: 'Selector de modo no disponible',
    mode_entity: 'Selector de modo', return_date: 'Fecha de vuelta a la semana tipo (opcional)', toggles: 'Botones adicionales (opcional)', name: 'Título (opcional)',
    week: 'Semana tipo', week_help: 'Tocar un día para cambiar su modo.', rooms: 'SmartHRT activos en cada modo', none: 'ningún modo',
    rooms_help: 'Un modo sin SmartHRT los apaga todos.', save: 'Guardar', create: 'Crear la automatización', open: 'Abrir la automatización',
    saved: 'Guardado. Se aplica en el próximo cambio de modo o en la próxima hora de corte.', error: 'Error:', too_many: 'Como máximo cuatro modos pueden tener días o SmartHRT.',
    no_blueprint: 'Blueprint no encontrado: recargar la integración SmartHRT Card.', no_smarthrt: 'No se encontró ninguna instancia SmartHRT.', unknown: 'no está en el selector de modo',
    create_modes: 'Crear los modos', builtin: 'Usar las entidades integradas', builtin_help: 'El modo y la fecha de vuelta pasan a ser entidades de la integración: sin ayudantes.', add_mode: 'Añadir un modo', remove_mode: 'Eliminar este modo', mode_name: 'Nombre del modo', builtin_failed: 'Entidades integradas no creadas: ', default_modes: '🏢 TRABAJO|🏠 CASA|✈️ AUSENTE', new_mode: 'Nuevo modo',
    evening: 'Velada', evening_help: 'Corte retrasado a las 23:59 para estos SmartHRT, hasta la mañana siguiente.',
    absences: 'Ausencias', until_back: 'hasta la fecha de regreso', absence_help: 'Una ausencia nunca es un día de la semana tipo: dura hasta la fecha de regreso y luego vuelve la semana tipo.', all_off: 'todo apagado', add_absence: 'Añadir una ausencia', new_absence: 'Nueva ausencia', rooms_away: 'SmartHRT que siguen activos durante esta ausencia', enabled: 'Activado',
    evening_idle: 'Ningún SmartHRT de la velada está activo ahora (por ejemplo, ausencia).', evening_none: 'Velada: elija los SmartHRT en ⚙.',
    recoveries: 'Recuperaciones', add_recovery: 'Añadir una recuperación', add_smarthrt: 'Hasta una temperatura (SmartHRT)', add_fixed: 'De duración fija, p. ej. termo eléctrico', fix_heaters: 'elegir los radiadores', fix_off: 'automatización desactivada', fix_many: '{n} recuperaciones por terminar de configurar', save_first: 'Guarde primero los cambios.', go_back: 'Volver',
  },
  it: {
    orchestrator: 'Orchestratore',
    days_left: 'Giorni rimanenti dopo oggi', back: 'Settimana tipo dal', less: 'Un giorno in meno', more: 'Un giorno in più', pick: 'Scegliere la data',
    settings: 'Impostazioni', setup: 'Aprire ⚙ per scegliere le modalità e gli SmartHRT.', ask_admin: 'Non configurato: chiedere a un amministratore.',
    disabled: 'L’automazione dell’orchestratore è disattivata: le modalità non controllano il riscaldamento.', unavailable: 'Selettore di modalità non disponibile',
    mode_entity: 'Selettore di modalità', return_date: 'Data di ritorno alla settimana tipo (facoltativa)', toggles: 'Pulsanti aggiuntivi (facoltativi)', name: 'Titolo (facoltativo)',
    week: 'Settimana tipo', week_help: 'Toccare un giorno per cambiarne la modalità.', rooms: 'SmartHRT attivi in ogni modalità', none: 'nessuna modalità',
    rooms_help: 'Una modalità senza SmartHRT li spegne tutti.', save: 'Salva', create: 'Crea l’automazione', open: 'Apri l’automazione',
    saved: 'Salvato. Applicato al prossimo cambio di modalità o alla prossima ora di spegnimento.', error: 'Errore:', too_many: 'Al massimo quattro modalità possono avere giorni o SmartHRT.',
    no_blueprint: 'Blueprint non trovato: ricaricare l’integrazione SmartHRT Card.', no_smarthrt: 'Nessuna istanza SmartHRT trovata.', unknown: 'assente dal selettore di modalità',
    create_modes: 'Creare le modalità', builtin: 'Usare le entità integrate', builtin_help: 'La modalità e la data di ritorno diventano entità dell’integrazione: nessun aiutante necessario.', add_mode: 'Aggiungere una modalità', remove_mode: 'Rimuovere questa modalità', mode_name: 'Nome della modalità', builtin_failed: 'Entità integrate non create: ', default_modes: '🏢 LAVORO|🏠 CASA|✈️ ASSENTE', new_mode: 'Nuova modalità',
    evening: 'Serata', evening_help: 'Arresto rinviato alle 23:59 per questi SmartHRT, fino al mattino dopo.',
    absences: 'Assenze', until_back: 'fino alla data di ritorno', absence_help: 'Un’assenza non è mai un giorno della settimana tipo: dura fino alla data di ritorno, poi riprende la settimana tipo.', all_off: 'tutto spento', add_absence: 'Aggiungi un’assenza', new_absence: 'Nuova assenza', rooms_away: 'SmartHRT mantenuti durante questa assenza', enabled: 'Attivo',
    evening_idle: 'Nessuno SmartHRT della serata è attivo ora (ad esempio, assenza).', evening_none: 'Serata: scegliere gli SmartHRT in ⚙.',
    recoveries: 'Riscaldamenti', add_recovery: 'Aggiungere un riscaldamento', add_smarthrt: 'Fino a una temperatura (SmartHRT)', add_fixed: 'A durata fissa, ad es. scaldabagno', fix_heaters: 'scegliere i radiatori', fix_off: 'automazione disattivata', fix_many: '{n} riscaldamenti da completare', save_first: 'Salvare prima le modifiche.', go_back: 'Indietro',
  },
};

const langOf = (hass) => String(hass?.locale?.language || hass?.language || 'en').toLowerCase();
const tr = (hass, key) => (TEXT[langOf(hass).split(/[_-]/)[0]] || TEXT.en)[key];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const list = (v) => [].concat(v ?? []).filter(Boolean);
/** "🏢 WORK" → { icon: "🏢", label: "WORK" } */
const splitMode = (name) => {
  const m = /^(\p{Extended_Pictographic}\S*)\s+(.+)$/u.exec(name);
  return m ? { icon: m[1], label: m[2] } : { icon: '', label: name };
};
/** Short form of a mode: its emoji, else its first letter */
const shortMode = (name) => splitMode(name).icon || ([...name.trim()][0] || '').toUpperCase();
const modeHtml = (name) => {
  const m = splitMode(name);
  return m.icon ? `<span class="ico">${esc(m.icon)}</span><span class="lbl"> ${esc(m.label)}</span>` : `<span class="txt" data-short="${esc(shortMode(name))}">${esc(name)}</span>`;
};
// Dates are handled as "YYYY-MM-DD", at noon UTC so that no time change shifts the day.
const toDate = (iso) => new Date(`${iso}T12:00:00Z`);
const addDays = (iso, n) => new Date(toDate(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
const diffDays = (a, b) => Math.round((toDate(a) - toDate(b)) / 864e5);
const today = (hass) => new Intl.DateTimeFormat('en-CA', {
  timeZone: hass?.config?.time_zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

/** Orchestrators: [{ entity_id, name, mode_entity, return_date }], for any user. */
const findOrchestrators = (hass) => hass.callWS({ type: 'smarthrt_card/orchestrators' });
/** Its configuration: administrators only. */
const readAutomation = async (hass, entityId) => {
  const id = hass.states[entityId]?.attributes?.id;
  return id ? hass.callApi('GET', `config/automation/config/${id}`) : null;
};
const inputsOf = (cfg) => cfg?.use_blueprint?.input || {};

const STYLE = `
  :host { display: block; container-type: inline-size; }
  ha-card { padding: 8px 10px; }
  button { font: inherit; color: inherit; cursor: pointer; }
  button:focus-visible, .track:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .title { font-size: 0.85em; font-weight: 600; color: var(--secondary-text-color); margin-bottom: 4px; }
  .line { display: flex; align-items: center; gap: 6px; }
  .line + .line { margin-top: 6px; }
  .gear { flex: none; border: none; background: none; font-size: 1.25em; line-height: 1; padding: 6px 2px; color: var(--secondary-text-color); }
  .gear.on { color: var(--primary-color); }
  /* Mode slider, colored like a Home Assistant switch that is on (tint, outline, strong text), all
     derived from the theme's primary color. The rail is a groove (inner shadow) holding the labels;
     the thumb, a little taller, slides over it. */
  .track { --tint: color-mix(in srgb, var(--primary-color) 18%, transparent); --strong: color-mix(in srgb, var(--primary-color) 60%, var(--primary-text-color));
    position: relative; flex: 1; min-width: 0; height: 32px; border-radius: 12px; cursor: pointer; user-select: none; -webkit-user-select: none; touch-action: pan-y; }
  .rail { position: absolute; inset: 5px 0; border-radius: 11px; background: color-mix(in srgb, var(--primary-color) 22%, var(--secondary-background-color));
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.35), inset 0 -1px 1px rgba(255, 255, 255, 0.15), inset 0 0 0 1px rgba(0, 0, 0, 0.06); }
  .slots { position: absolute; inset: 5px 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); align-items: center; }
  .slot, .thumb { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; text-align: center; font-size: 0.8em; line-height: 22px; }
  .slot { padding: 0 4px; color: var(--primary-text-color); opacity: 0.75; }
  .slot.on { visibility: hidden; } /* its text is on the thumb */
  .slot .ico { filter: grayscale(1); }
  .thumb { position: absolute; top: 2px; left: 0; width: calc(100% / var(--n)); transform: translateX(calc(var(--i) * 100%)); transition: transform 180ms ease;
    box-sizing: border-box; height: 28px; line-height: 24px; padding: 0 6px; border: 2px solid var(--primary-color); border-radius: 14px; font-weight: 700; color: var(--strong);
    background: linear-gradient(var(--tint), var(--tint)), var(--card-background-color, transparent); box-shadow: var(--ha-box-shadow-s, 0 1px 3px rgba(0, 0, 0, 0.2)); pointer-events: none; }
  .track.drag .thumb { transition: none; }
  .step { display: flex; align-items: center; gap: 2px; }
  .step button { width: 32px; height: 32px; padding: 0; border-radius: 50%; border: 1px solid var(--divider-color); background: transparent; color: var(--primary-text-color); font-size: 1.1em; }
  .step button:disabled { opacity: 0.35; cursor: default; }
  .step .n { min-width: 26px; text-align: center; color: var(--primary-text-color); }
  .date { position: relative; flex: 1; min-width: 0; border: none; background: none; padding: 0 4px; text-align: left; line-height: 1.2; font-size: 0.95em; color: var(--primary-text-color); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .date small { display: block; color: var(--secondary-text-color); overflow: hidden; text-overflow: ellipsis; }
  .date input { position: absolute; left: 0; bottom: 0; width: 100%; height: 100%; opacity: 0; pointer-events: none; }
  .toggles { display: flex; flex-wrap: wrap; gap: 6px; }
  .toggle { display: flex; align-items: center; gap: 5px; height: 32px; padding: 0 10px 0 8px; border: 1px solid var(--divider-color); border-radius: 16px; background: transparent; color: var(--primary-text-color); font-size: 0.9em; --mdc-icon-size: 18px; }
  .toggle:disabled { opacity: 0.45; cursor: default; }
  .toggle.on, .chip.on { background: var(--primary-color); border-color: var(--primary-color); color: var(--text-primary-color, #fff); }
  @container (max-width: 279px) {
    .ico + .lbl { display: none; } /* modes: emoji only, or first letter */
    .txt { font-size: 0; }
    .txt::before { content: attr(data-short); font-size: 14px; }
    .line { flex-wrap: wrap; }
    .date { min-width: 84px; }
  }
  @media (prefers-reduced-motion: reduce) { .thumb { transition: none; } }
  .note { margin: 8px 0; font-size: 0.9em; color: var(--secondary-text-color); }
  .warn { margin: 8px 0; font-size: 0.9em; padding-left: 8px; border-left: 3px solid var(--warning-color, #ffa600); color: var(--primary-text-color); }
  .fix { display: block; width: 100%; min-height: 32px; border-width: 0 0 0 3px; background: none; text-align: left; }
  .chip:disabled { opacity: 0.45; cursor: default; }
  h4 { margin: 16px 0 2px; font-size: 1em; color: var(--primary-text-color); }
  .week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
  .day { padding: 6px 0; min-height: 52px; border: 1px solid var(--divider-color); border-bottom: 4px solid var(--c, var(--divider-color)); border-radius: 8px; background: var(--secondary-background-color); color: var(--primary-text-color); text-align: center; overflow: hidden; }
  .day b { display: block; font-weight: 500; }
  .row { padding: 8px 0; border-top: 1px solid var(--divider-color); color: var(--primary-text-color); }
  /* Built-in modes: one block per category, separated by a line, names and chips on the same line if they fit */
  .cat { padding: 8px 0 10px; border-top: 1px solid var(--divider-color); color: var(--primary-text-color); }
  .cat:first-child { border-top: none; }
  .cat h4 { display: flex; align-items: center; gap: 8px; margin: 0; min-height: 28px; font-size: 0.8em; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--secondary-text-color); }
  .cat h4 small { flex: 1; font-size: 1em; font-weight: 400; letter-spacing: 0; text-transform: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cat .day { min-height: 0; padding: 3px 0; border-bottom-width: 3px; font-size: 0.9em; }
  .mode { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin-top: 6px; }
  .mode .id { display: flex; align-items: center; flex: 1 1 160px; min-width: 0; max-width: 172px; }
  .mode .dot { flex: none; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px; background: var(--c, transparent); }
  .mode .name { flex: 1; min-width: 0; width: auto; height: 32px; padding: 4px 5px; font-size: 0.9em; box-sizing: border-box; }
  .mode .del, .mode .sw { flex: none; float: none; width: 36px; padding: 0; text-align: center; }
  .cat .chips { flex: 100 1 190px; margin-top: 0; gap: 4px; }
  .cat .chip { min-height: 32px; padding: 3px 10px; font-size: 0.85em; }
  .more { flex: 100 1 90px; min-width: 0; min-height: 32px; border: none; background: none; padding: 0 4px; text-align: left; font-size: 0.85em; color: var(--secondary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mode .end { margin-left: auto; } /* same place as the evening switch */
  .cat .chips.all { flex: 1 0 100%; }
  .sw { width: 36px; height: 32px; border: none; background: none; padding: 0 1px; }
  .sw::before { content: ''; display: block; box-sizing: border-box; width: 34px; height: 20px; border-radius: 10px; border: 1px solid var(--divider-color);
    background: radial-gradient(circle at 9px 50%, var(--secondary-text-color) 6px, transparent 6.5px); }
  .sw.on::before { border-color: var(--primary-color); background: radial-gradient(circle at 23px 50%, var(--text-primary-color, #fff) 6px, transparent 6.5px), var(--primary-color); }
  .cat .link { padding: 6px 0 0; font-size: 0.85em; }
  .row .dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; background: var(--c, var(--divider-color)); }
  .name { font: inherit; width: 60%; padding: 4px 8px; border: 1px solid var(--divider-color); border-radius: 6px; background: transparent; color: var(--primary-text-color); }
  .del { float: right; border: none; background: none; padding: 4px 8px; color: var(--secondary-text-color); }
  .del:disabled { opacity: 0.3; cursor: default; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .chip { padding: 6px 12px; min-height: 36px; border: 1px solid var(--divider-color); border-radius: 18px; background: transparent; color: var(--primary-text-color); }
  .foot { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; margin-top: 12px; }
  .save { padding: 10px 18px; border: none; border-radius: 8px; background: var(--primary-color); color: var(--text-primary-color, #fff); font-weight: 600; }
  .save:disabled { opacity: 0.4; cursor: default; }
  .link { border: none; background: none; color: var(--primary-color); text-decoration: underline; padding: 8px 0; }
`;

class SmartHRTOrchestratorCard extends HTMLElement {
  static getConfigElement() { return document.createElement('smarthrt-orchestrator-card-editor'); }
  static getStubConfig() { return {}; }

  setConfig(config) {
    const other = this._config && this._config.orchestrator !== config?.orchestrator;
    this._config = config || {};
    this._sig = null;
    if (other) this._loading = null; // another orchestrator chosen in the visual editor
    if (this._hass) this.hass = this._hass;
  }

  getCardSize() { return this._expert ? 8 : 2; }

  set hass(hass) {
    this._hass = hass;
    if (!this._loading) this._loading = this._load();
    if (this._form) this._form.hass = hass;
    this._render();
  }

  // ── Data ──────────────────────────────────────────────────────────────
  async _load() {
    this._cfg = null;
    try {
      const all = await findOrchestrators(this._hass);
      this._orch = all.find((o) => o.entity_id === this._config.orchestrator) || all[0] || null;
      this._auto = this._orch?.entity_id || null;
      if (this._auto && this._hass.user?.is_admin) this._cfg = await readAutomation(this._hass, this._auto);
    } catch (_) { // Home Assistant still starting: tried again
      setTimeout(() => { this._loading = null; }, 5000);
    }
    this._loaded = true;
    this._sig = null;
    this._render();
  }

  /** Entity of the integration (mode, return date), if created. */
  _own(key) {
    return Object.values(this._hass.entities || {}).find((e) => e.platform === 'smarthrt_card' && e.translation_key === `house_${key}`)?.entity_id;
  }

  /** Entities: those of the orchestrator, else (no automation yet) those of the integration. */
  get _modeEntity() { return this._orch?.mode_entity || this._own('mode'); }
  get _dateEntity() { return this._orch?.mode_entity ? list(this._orch.return_date)[0] : this._own('return_date'); }
  /** Evening switch: it goes with the mode of the integration. */
  get _eveningEntity() { return this._modeEntity === this._own('mode') ? this._own('evening') : undefined; }

  _instances() {
    return Object.values(this._hass.entities || {})
      .filter((e) => (e.platform === 'smarthrt' && e.translation_key === 'smartheating_mode' && e.entity_id.startsWith('switch.'))
        || (e.platform === 'smarthrt_card' && e.translation_key === 'fixed_smart'))
      .map((e) => {
        const dev = this._hass.devices?.[e.device_id];
        const climate = Object.values(this._hass.entities).find((x) => x.platform === 'smarthrt_card' && x.device_id === e.device_id && x.entity_id.startsWith('climate.'));
        return { id: e.entity_id, dev: e.device_id, name: dev?.name_by_user || dev?.name || e.entity_id, fixed: e.platform === 'smarthrt_card',
          fix: FIX[this._hass.states[climate?.entity_id]?.attributes.heating] };
      })
      .sort((a, b) => a.fixed - b.fixed || a.name.localeCompare(b.name));
  }

  _return() {
    if (this._pendingDate) return this._pendingDate;
    const v = this._hass.states[this._dateEntity]?.state?.slice(0, 10);
    return /^\d{4}-\d\d-\d\d$/.test(v || '') ? v : null;
  }

  // ── Actions ───────────────────────────────────────────────────────────
  async _call(domain, service, data) {
    try { await this._hass.callService(domain, service, data); } catch (err) { this._fail(err); }
  }

  /** The thumb stays on the chosen mode until Home Assistant confirms it (3 s at most).
   *  Arrow keys wait a little: a mode only passed over is not applied. */
  _setMode(option, delay = 0) {
    const id = this._modeEntity;
    clearTimeout(this._modeTimer);
    this._pendingMode = option;
    this._render();
    this._modeTimer = setTimeout(() => {
      if (this._hass.states[id]?.state !== option) this._call(id.split('.')[0], 'select_option', { entity_id: id, option });
      this._modeTimer = setTimeout(() => { this._pendingMode = null; this._render(); }, 3000);
    }, delay);
  }

  _modeIndex() {
    const st = this._hass.states[this._modeEntity];
    if (this._pendingMode === st.state) this._pendingMode = null;
    return st.attributes.options.indexOf(this._pendingMode || st.state);
  }

  // Slider gestures: tap or drag; a page scroll started on the slider changes nothing
  _pointer(ev) {
    const track = ev.type === 'pointerdown' ? ev.target.closest?.('.track') : this._drag?.track;
    if (!track || (ev.type !== 'pointerdown' && ev.pointerId !== this._drag.id)) return;
    const options = this._hass.states[this._modeEntity].attributes.options;
    if (ev.type === 'pointerdown') {
      if (ev.button) return;
      this._drag = { track, id: ev.pointerId };
      track.classList.add('drag');
      try { track.setPointerCapture(ev.pointerId); } catch (_) { /* pointer already gone */ }
    }
    if (ev.type !== 'pointercancel') {
      const r = track.getBoundingClientRect();
      this._drag.i = Math.min(options.length - 1, Math.max(0, Math.floor((ev.clientX - r.left) / r.width * options.length)));
      this._placeThumb(track, options, this._drag.i);
    }
    if (ev.type === 'pointerup' || ev.type === 'pointercancel') {
      const { i } = this._drag;
      this._drag = null;
      this._sig = null;
      if (ev.type === 'pointerup') this._setMode(options[i]); else this._render();
    }
  }

  _placeThumb(track, options, i) {
    const thumb = track.querySelector('.thumb');
    thumb.hidden = i < 0; // state unknown
    thumb.style.setProperty('--i', Math.max(i, 0));
    thumb.innerHTML = modeHtml(options[i] || '');
    track.querySelectorAll('.slot').forEach((el, k) => el.classList.toggle('on', k === i));
    this._thumbAt = i;
  }

  /** Quick taps on − / + are grouped: the date is written once. */
  _setDate(date) {
    const id = this._dateEntity;
    this._pendingDate = date;
    this._render();
    clearTimeout(this._dateTimer);
    this._dateTimer = setTimeout(async () => {
      const [domain, service] = id.startsWith('date.') ? ['date', 'set_value'] : ['input_datetime', 'set_datetime'];
      await this._call(domain, service, { entity_id: id, date });
      if (this._pendingDate === date) this._pendingDate = null;
      this._render();
    }, 700);
  }

  _fail(err) {
    this._msg = `${tr(this._hass, 'error')} ${err?.body?.message || err?.message || err}`;
    this._render();
  }

  // ── Settings ──────────────────────────────────────────────────────────
  async _toggleExpert() {
    this._expert = !this._expert;
    this._msg = '';
    if (this._expert) {
      await this._load(); // latest version of the automation
      this._makeDraft(this._modeEntity, this._dateEntity);
    }
    this._render();
  }

  /** Modes have a stable id: a name can be edited without losing its days and instances. */
  _makeDraft(modeEntity, dateEntity, typed) {
    const inp = inputsOf(this._cfg);
    const saved = typed || [1, 2, 3, 4].map((i) => ({ name: inp[`mode_${i}_name`], smarthrt: list(inp[`mode_${i}_smarthrt`]), days: list(inp[`mode_${i}_days`]) }))
      .filter((m) => m.name);
    const options = this._hass.states[modeEntity]?.attributes?.options || [];
    const own = !!modeEntity && modeEntity === this._own('mode');
    const away = own ? this._absences(options, saved) : [];
    const modes = [...new Set([...options, ...saved.map((m) => m.name), ...away])]
      .map((name, id) => ({ id, name, from: name, lost: !options.includes(name), away: away.includes(name),
        rooms: [...(saved.find((m) => m.name === name)?.smarthrt || [])] }));
    modes.sort((a, b) => (a.away ? away.indexOf(a.name) + 1 : 0) - (b.away ? away.indexOf(b.name) + 1 : 0)); // absences last, the permanent one first
    const week = {};
    for (const d of DAYS) { // first one, as in the blueprint
      const n = saved.find((m) => m.days.includes(d))?.name;
      week[d] = modes.find((m) => n && m.name === n && !m.away)?.id ?? null;
    }
    const ev = this._hass.states[this._own('evening')]?.attributes || {};
    this._open = new Set(); // absences whose instances are shown
    this._draft = { modeEntity, dateEntity, modes, week, evening: [...(ev.smarthrt || [])], eveningOn: ev.enabled !== false, own, dirty: false };
  }

  /** Absence modes, the permanent one first. Not sorted yet (settings of an earlier version): the
   *  modes without days nor instances; nothing set at all: the last one of three. */
  _absences(options, saved) {
    const known = this._hass.states[this._own('mode')]?.attributes.away;
    if (known?.length) return known;
    const set = saved.filter((m) => m.days.length || m.smarthrt.length).map((m) => m.name);
    const used = (name) => set.includes(name);
    const free = set.length ? options.filter((o) => !used(o)) : options.slice(2).slice(-1);
    if (free.length) return free;
    const name = tr(this._hass, 'default_modes').split('|').pop(); // proposed
    return [options.includes(name) ? `${name} 2` : name];
  }

  /** Mode and return date moved from helpers to the integration (or created): same modes, same values. */
  async _useBuiltin() {
    const hass = this._hass, t = (k) => tr(hass, k);
    const old = hass.states[this._draft.modeEntity], back = hass.states[this._draft.dateEntity]?.state?.slice(0, 10);
    const modes = old?.attributes?.options || t('default_modes').split('|');
    const known = /^\d{4}-/.test(back || '') ? back : undefined;
    this._busy = true;
    this._render();
    try {
      const existed = this._own('mode');
      await hass.callService('smarthrt_card', 'set_modes', { modes, mode: modes.includes(old?.state) ? old.state : modes[0], ...(known ? { return_date: known } : {}) });
      for (let i = 0; i < 50 && !this._hass.states[this._own('mode')]; i++) await new Promise((r) => setTimeout(r, 200));
      if (!this._hass.states[this._own('mode')]) throw new Error(t('builtin_failed'));
      if (existed && known) await hass.callService('date', 'set_value', { entity_id: this._own('return_date'), date: known });
      const { modes: kept, week } = this._draft;
      const typed = kept.map((m) => ({ name: m.name, smarthrt: m.rooms, days: DAYS.filter((d) => week[d] === m.id) })); // settings already typed in
      this._makeDraft(this._own('mode'), this._own('return_date'), typed.length ? typed : null);
      this._draft.dirty = true;
      if (this._auto) await this._save(); // the orchestrator follows the new entities at once
    } catch (err) {
      this._fail(err);
    } finally {
      this._busy = false;
      this._render();
    }
  }

  _edit(fn) {
    fn(this._draft);
    this._draft.dirty = true;
    this._msg = '';
    this._render();
  }

  _nextMode(day) {
    this._edit((d) => {
      const choices = [...d.modes.filter((m) => !m.away).map((m) => m.id), null];
      d.week[day] = choices[(choices.indexOf(d.week[day]) + 1) % choices.length];
    });
  }

  _addMode(away) {
    const id = Math.max(-1, ...this._draft.modes.map((m) => m.id)) + 1;
    this._edit((d) => {
      const mode = { id, name: tr(this._hass, away ? 'new_absence' : 'new_mode'), rooms: [], away };
      d.modes.splice(away ? d.modes.length : d.modes.filter((m) => !m.away).length, 0, mode); // absences stay last
    });
    this.shadowRoot.querySelector(`input.name[data-id="${id}"]`)?.select();
  }

  _removeMode(id) {
    this._edit((d) => {
      d.modes = d.modes.filter((m) => m.id !== id);
      for (const day of DAYS) if (d.week[day] === id) d.week[day] = null;
    });
  }

  async _save() {
    const d = this._draft;
    this._busy = true;
    this._msg = '';
    this._render();
    try {
      for (const m of d.modes) m.name = m.name.trim();
      const names = d.modes.map((m) => m.name), away = d.modes.filter((m) => m.away).map((m) => m.name);
      if (names.includes('') || new Set(names).size < names.length) throw new Error(tr(this._hass, 'mode_name'));
      const modes = d.modes.map((m) => ({ name: m.name, smarthrt: m.rooms, days: DAYS.filter((x) => d.week[x] === m.id) }))
        .filter((m) => m.smarthrt.length || m.days.length); // others (absences): everything off
      if (modes.length > MAX_MODES) throw new Error(tr(this._hass, 'too_many'));
      const blueprints = await this._hass.callWS({ type: 'blueprint/list', domain: 'automation' });
      if (!blueprints?.[BLUEPRINT] || blueprints[BLUEPRINT].error) throw new Error(tr(this._hass, 'no_blueprint'));
      // Read again: keeps the alias and the other inputs, even if just changed elsewhere
      const old = this._auto ? await readAutomation(this._hass, this._auto) : null;
      if (this._auto && !old) throw new Error(this._auto);
      const input = Object.fromEntries(Object.entries(inputsOf(old)).filter(([k]) => !/^mode_\d_/.test(k)));
      input.mode_entity = d.modeEntity;
      if (d.dateEntity) input.return_date = d.dateEntity; else delete input.return_date;
      modes.forEach((m, i) => {
        input[`mode_${i + 1}_name`] = m.name;
        input[`mode_${i + 1}_smarthrt`] = m.smarthrt;
        input[`mode_${i + 1}_days`] = m.days;
      });
      const base = old || { alias: 'SmartHRT – orchestrator', description: 'Created by the SmartHRT orchestrator card.' };
      const cfg = { ...base, use_blueprint: { path: BLUEPRINT, input } };
      const id = this._auto ? this._hass.states[this._auto].attributes.id : NEW_ID;
      await this._hass.callApi('POST', `config/automation/config/${id}`, cfg);
      this._cfg = cfg;
      if (this._orch) Object.assign(this._orch, { mode_entity: input.mode_entity, return_date: input.return_date });
      const st = this._hass.states[d.modeEntity];
      const ev = this._hass.states[this._own('evening')]?.attributes || {};
      if (d.own && JSON.stringify([names, away, d.evening, d.eveningOn]) !== JSON.stringify([st.attributes.options, st.attributes.away, ev.smarthrt || [], ev.enabled !== false])) {
        // After the automation, which already knows the new name of the current mode
        await this._hass.callService('smarthrt_card', 'set_modes', {
          modes: names, mode: d.modes.find((m) => m.from === st.state)?.name ?? st.state, away, evening: d.evening, evening_enabled: d.eveningOn });
        for (const m of d.modes) m.from = m.name;
      }
      if (!this._auto) {
        this._orch = (await findOrchestrators(this._hass).catch(() => []))[0] || null;
        this._auto = this._orch?.entity_id || null;
      }
      d.dirty = false;
      this._msg = `✔ ${tr(this._hass, 'saved')}`;
    } catch (err) {
      this._fail(err);
    } finally {
      this._busy = false;
      this._render();
    }
  }

  _openAutomation() { this._go(`/config/automation/edit/${this._hass.states[this._auto].attributes.id}`); }

  /** Heaters of a SmartHRT instance: the panel of the SmartHRT card, not a second screen. */
  _openSetup(dev) {
    this._setup = dev;
    this._panel = document.createElement('smarthrt-auto-panel');
    this._panel.style.display = 'block';
    this._panel.editable = true;
    this._panel.automation = Object.values(this._hass.entities).filter((e) => e.platform === 'smarthrt_card' && e.device_id === dev)
      .map((e) => this._hass.states[e.entity_id]?.attributes.automation).find(Boolean);
    this._panel.addEventListener('smarthrt-close', () => { this._setup = null; });
    this._panel.deviceId = dev;
    this._sig = null;
    this._render();
  }

  _go(path) {
    window.history.pushState(null, '', path);
    window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
  }

  // ── Render ────────────────────────────────────────────────────────────
  _render() {
    if (!this._hass || !this._config || this._drag) return; // redrawn when the finger is lifted
    if (this.shadowRoot?.activeElement?.matches('input.name')) return; // name being typed
    if (this._setup && this._panel.isConnected) { this._panel.hass = this._hass; return; } // form being filled in
    const s = this._hass.states;
    const watched = [this._modeEntity, this._dateEntity, this._auto, this._eveningEntity, ...(this._hass.states[this._eveningEntity]?.attributes.smarthrt || []), ...list(this._config.toggles)].map((id) => s[id]);
    const sig = [watched.map((x) => x && [x.state, x.attributes.options, x.attributes.friendly_name, x.attributes.smarthrt, x.attributes.enabled, x.attributes.away]), today(this._hass), langOf(this._hass),
      this._instances().map((x) => [x.id, x.name, x.fix]), this._adding, this._loaded, this._expert, this._draft, this._msg, this._busy, this._pendingDate, this._pendingMode];
    const key = JSON.stringify(sig);
    if (key === this._sig) return;
    this._sig = key;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' }).addEventListener('click', (ev) => this._click(ev));
      this.shadowRoot.addEventListener('change', (ev) => {
        if (ev.target.type === 'date' && ev.target.value) this._setDate(ev.target.value);
      });
      for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) this.shadowRoot.addEventListener(type, (ev) => this._pointer(ev));
      this.shadowRoot.addEventListener('input', (ev) => {
        if (!ev.target.matches('input.name')) return;
        this._draft.modes.find((m) => m.id === Number(ev.target.dataset.id)).name = ev.target.value;
        this._draft.dirty = true;
        this.shadowRoot.querySelector('[data-do=save]').disabled = false;
      });
      this.shadowRoot.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && ev.target.matches?.('input.name')) { ev.target.blur(); this._render(); return; }
        const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key];
        if (!step || !ev.target.closest?.('.track')) return;
        ev.preventDefault();
        const option = this._hass.states[this._modeEntity].attributes.options[this._modeIndex() + step];
        if (option) this._setMode(option, 700);
      });
    }
    const t = (k) => esc(tr(this._hass, k));
    const gear = this._hass.user?.is_admin
      ? `<button class="gear${this._expert ? ' on' : ''}" data-do="expert" title="${t('settings')}" aria-label="${t('settings')}" aria-pressed="${!!this._expert}">⚙</button>` : '';
    if (this._setup) {
      this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card><div class="line"><button class="gear" data-do="back" title="${t('go_back')}" aria-label="${t('go_back')}">←</button><b>${esc(this._instances().find((x) => x.dev === this._setup)?.name)}</b></div></ha-card>`;
      this._panel.hass = this._hass;
      this.shadowRoot.querySelector('ha-card').append(this._panel);
      return;
    }
    const title = this._config.name ? `<div class="title">${esc(this._config.name)}</div>` : '';
    const buttons = () => [...this.shadowRoot.querySelectorAll('[data-do], .track')];
    const focus = buttons().indexOf(this.shadowRoot.activeElement); // kept for the keyboard
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card>${title}<div class="line">${this._sliderHtml(t)}${gear}</div>${this._expert && this._draft ? this._expertHtml(t) : this._frontHtml(t)}
      ${this._msg ? `<div class="note" role="status">${esc(this._msg)}</div>` : ''}</ha-card>`;
    this.shadowRoot.querySelectorAll('ha-state-icon').forEach((el) => { el.hass = this._hass; el.stateObj = s[el.dataset.id]; });
    const track = this.shadowRoot.querySelector('.track');
    if (track) {
      // Starts from the previous position, so that the thumb slides
      const i = this._modeIndex(), options = s[this._modeEntity].attributes.options;
      this._placeThumb(track, options, this._thumbAt ?? i);
      track.getBoundingClientRect();
      this._placeThumb(track, options, i);
    }
    if (this._expert && this._draft && !this._draft.own) this._placeForm();
    if (focus >= 0) buttons()[focus]?.focus({ preventScroll: true });
  }

  _sliderHtml(t) {
    const st = this._hass.states[this._modeEntity];
    if (!this._modeEntity) return `<div class="note" style="flex:1">${this._loaded ? t(this._hass.user?.is_admin ? 'setup' : 'ask_admin') : ''}</div>`;
    const options = st?.attributes.options;
    if (!options?.length) return `<div class="warn" style="flex:1">${t('unavailable')} (${esc(this._modeEntity)})</div>`;
    const i = this._modeIndex();
    const slots = options.map((o) => `<span class="slot" title="${esc(o)}">${modeHtml(o)}</span>`).join('');
    return `<div class="track" style="--n:${options.length}" role="slider" tabindex="0" aria-label="${t('mode_entity')}" aria-valuemin="0" aria-valuemax="${options.length - 1}"
      aria-valuenow="${Math.max(i, 0)}" aria-valuetext="${esc(options[i])}"><div class="rail"></div><div class="slots">${slots}</div><div class="thumb"></div></div>`;
  }

  _frontHtml(t) {
    const row = this._dateHtml(t) + this._togglesHtml(t);
    const off = this._hass.states[this._auto]?.state === 'off' ? `<div class="warn">${t('disabled')}</div>` : '';
    const fix = this._hass.user?.is_admin ? this._instances().filter((x) => x.fix) : [];
    const todo = !fix.length ? '' : fix.length > 1 ? `<button class="warn fix" data-do="expert">⚠ ${t('fix_many').replace('{n}', fix.length)}</button>` : this._fixHtml(t, fix[0]);
    return `${row ? `<div class="line">${row}</div>` : ''}${off}${todo}`;
  }

  _fixHtml(t, x) { return `<button class="warn fix" data-do="fix" data-v="${esc(x.dev)}">⚠ ${esc(x.name)} – ${t(x.fix)} ›</button>`; }

  /** Instances to finish setting up, and Home Assistant's assistants to add one. */
  _recoveriesHtml(t) {
    const off = this._draft.dirty; // leaving the page would lose the changes
    const add = this._adding ? Object.keys(ADD).map((k) => `<button class="chip" data-do="go" data-v="${ADD[k]}"${off ? ` disabled title="${t('save_first')}"` : ''}>${t(k)}</button>`).join('') : '';
    return `<div class="cat"><h4>${t('recoveries')}</h4>${this._instances().filter((x) => x.fix).map((x) => this._fixHtml(t, x)).join('')}
      <button class="link" data-do="new" aria-expanded="${!!this._adding}">+ ${t('add_recovery')}</button>${add ? `<div class="chips">${add}</div>${off ? `<div class="note">${t('save_first')}</div>` : ''}` : ''}</div>`;
  }

  _dateHtml(t) {
    if (!this._hass.states[this._dateEntity]) return '';
    const now = today(this._hass), back = this._return();
    const n = back ? Math.max(diffDays(back, now) - 1, 0) : 0;
    const count = new Intl.NumberFormat(langOf(this._hass).replace('_', '-'), { style: 'unit', unit: 'day', unitDisplay: 'narrow' }).format(n);
    const label = back ? new Intl.DateTimeFormat(langOf(this._hass).replace('_', '-'), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(toDate(back)) : '—';
    return `<div class="step" role="group" aria-label="${t('days_left')}" title="${t('days_left')}">
        <button data-do="days" data-v="${n - 1}" aria-label="${t('less')}"${n ? '' : ' disabled'}>−</button><span class="n">${esc(count)}</span>
        <button data-do="days" data-v="${n + 1}" aria-label="${t('more')}">+</button></div>
      <button class="date" data-do="pick" title="${t('pick')}"><small>${t('back')}</small>${esc(label)}
        <input type="date" tabindex="-1" aria-hidden="true" min="${addDays(now, 1)}" value="${back || ''}"></button>`;
  }

  _togglesHtml(t) {
    const evening = this._hass.states[this._eveningEntity];
    const own = evening && evening.attributes.enabled !== false ? [evening] : [];
    const rooms = evening?.attributes.smarthrt || [];
    // Grey rather than hidden when it would change nothing; always possible to switch it off
    const idle = evening?.state !== 'on' && !rooms.some((id) => this._hass.states[id]?.state === 'on');
    const items = [...own, ...list(this._config.toggles).map((id) => this._hass.states[id]).filter(Boolean)].map((st) => {
      const on = st.state === 'on', name = st === evening ? t('evening') : esc(st.attributes.friendly_name || st.entity_id);
      return `<button class="toggle${on ? ' on' : ''}" data-do="toggle" data-v="${esc(st.entity_id)}" aria-pressed="${on}" title="${st !== evening ? name : !idle ? t('evening_help') : t(rooms.length ? 'evening_idle' : 'evening_none')}"${st === evening && idle ? ' disabled' : ''}><ha-state-icon data-id="${esc(st.entity_id)}"></ha-state-icon><span class="lbl">${name}</span></button>`;
    });
    return items.length ? `<div class="toggles">${items.join('')}</div>` : '';
  }

  _expertHtml(t) {
    const d = this._draft;
    const color = (id) => (id === null ? '' : `--c:${COLORS[d.modes.findIndex((m) => m.id === id) % COLORS.length]}`);
    const current = this._hass.states[d.modeEntity]?.state;
    const dayName = new Intl.DateTimeFormat(langOf(this._hass).replace('_', '-'), { weekday: 'short', timeZone: 'UTC' });
    let body = '';
    if (d.modes.length) {
      const week = DAYS.map((day, i) => {
        const id = d.week[day], n = id === null ? null : d.modes.find((x) => x.id === id).name, label = dayName.format(toDate(`2024-01-0${i + 1}`)); // a Monday
        return `<button class="day" style="${color(id)}" data-do="day" data-v="${day}" title="${n ? esc(n) : t('none')}" aria-label="${esc(label)}: ${n ? esc(n) : t('none')}"><b>${esc(label)}</b>${n ? esc(shortMode(n)) : '–'}</button>`;
      }).join('');
      const inst = this._instances();
      const known = new Set(inst.map((x) => x.id));
      // An instance of the automation that no longer exists stays visible, to be removed
      const chips = (m) => [...inst, ...m.rooms.filter((id) => !known.has(id)).map((id) => ({ id, name: `⚠ ${id}` }))].map((x) => {
        const on = m.rooms.includes(x.id);
        return `<button class="chip${on ? ' on' : ''}" data-do="room" data-m="${m.id}" data-v="${esc(x.id)}" aria-pressed="${on}">${esc(x.name)}</button>`;
      }).join('');
      if (d.own) {
        body = this._categoriesHtml(t, week, inst, chips, color, current);
      } else {
        const rows = d.modes.map((m) => `<div class="row" style="${color(m.id)}"><span class="dot"></span>${esc(m.name)}${m.lost ? ` ⚠ ${t('unknown')}` : ''}<div class="chips">${chips(m)}</div></div>`).join('');
        body = `<h4>${t('week')}</h4><div class="note">${t('week_help')}</div><div class="week">${week}</div>
        <h4>${t('rooms')}</h4><div class="note">${inst.length ? t('rooms_help') : t('no_smarthrt')}</div>${rows}`;
      }
    }
    const builtin = !d.own && this._hass.services?.smarthrt_card?.set_modes
      ? `<div class="note">${t('builtin_help')}</div><button class="save" data-do="builtin"${this._busy ? ' disabled' : ''}>${t(d.modeEntity ? 'builtin' : 'create_modes')}</button>` : '';
    const can = d.modes.length && !this._busy && (d.dirty || !this._auto);
    return `${builtin}${d.own ? '' : '<div class="form"></div>'}${body}${this._recoveriesHtml(t)}<div class="foot">
      <button class="save" data-do="save"${can ? '' : ' disabled'}>${t(this._auto ? 'save' : 'create')}</button>
      ${this._hass.states[this._auto] ? `<button class="link" data-do="open">${t('open')}</button>` : ''}</div>`;
  }

  /** Built-in modes: typical week, absences, evening. */
  _categoriesHtml(t, week, inst, chips, color, current) {
    const d = this._draft;
    const usual = d.modes.filter((m) => !m.away), away = d.modes.filter((m) => m.away);
    const sw = (what, on, label) => `<button class="sw${on ? ' on' : ''}" data-do="${what}" role="switch" aria-checked="${on}" title="${t('enabled')}" aria-label="${label}"></button>`;
    const input = (m) => `<input class="name" data-id="${m.id}" value="${esc(m.name)}" aria-label="${t('mode_name')}">`;
    const del = (m, off) => `<button class="del" data-do="remove" data-v="${m.id}" title="${t('remove_mode')}" aria-label="${t('remove_mode')}: ${esc(m.name)}"${off ? ' disabled' : ''}>✕</button>`;
    const names = (m) => inst.filter((x) => m.rooms.includes(x.id)).map((x) => esc(x.name)).join(', ') || t('all_off');
    // The first mode and the first absence are permanent: renamed rather than removed
    const mode = (m, i) => `<div class="mode" style="${color(m.id)}"><span class="id"><span class="dot"></span>${input(m)}${i ? del(m, m.from === current) : ''}</span><div class="chips">${chips(m)}</div></div>`;
    const absence = (m, i) => {
      const open = this._open.has(m.id);
      return `<div class="mode"><span class="id"><span class="dot"></span>${input(m)}</span><button class="more" data-do="more" data-v="${m.id}" aria-expanded="${open}" title="${t('rooms_away')}">${open ? t('rooms_away') : names(m)} ${open ? '▾' : '▸'}</button>${i ? `<span class="end">${del(m, m.from === current)}</span>` : ''}${open ? `<div class="chips all">${chips(m)}</div>` : ''}</div>`;
    };
    const evening = !d.eveningOn ? '' : `<div class="chips">${inst.filter((x) => !x.fixed).map((x) => {
      const on = d.evening.includes(x.id);
      return `<button class="chip${on ? ' on' : ''}" data-do="evening" data-v="${esc(x.id)}" aria-pressed="${on}">${esc(x.name)}</button>`;
    }).join('')}</div>`;
    return `<div class="cat"><h4 title="${t('week_help')}">${t('week')}</h4><div class="week">${week}</div>${inst.length ? '' : `<div class="note">${t('no_smarthrt')}</div>`}
        ${usual.map(mode).join('')}<button class="link" data-do="add">+ ${t('add_mode')}</button></div>
      <div class="cat"><h4 title="${t('absence_help')}">${t('absences')}<small>${t('until_back')}</small></h4>
        ${away.map(absence).join('')}<button class="link" data-do="add-away">+ ${t('add_absence')}</button></div>
      <div class="cat"><h4 title="${t('evening_help')}">${t('evening')}<small>→ 23:59</small>${sw('evening-on', d.eveningOn, t('evening'))}</h4>${evening}</div>`;
  }

  /** Entity pickers: one <ha-form>, kept between renders. */
  _placeForm() {
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (x) => tr(this._hass, x.name);
      this._form.schema = [
        { name: 'mode_entity', required: true, selector: { entity: { domain: ['input_select', 'select'] } } },
        { name: 'return_date', selector: { entity: { domain: ['input_datetime', 'date'] } } },
      ];
      this._form.addEventListener('value-changed', (ev) => {
        ev.stopPropagation();
        const { mode_entity: mode, return_date: date } = ev.detail.value;
        if (mode !== this._draft.modeEntity) this._makeDraft(mode, date || null);
        this._edit((d) => { d.dateEntity = date || null; });
      });
    }
    this._form.hass = this._hass;
    this._form.data = { mode_entity: this._draft.modeEntity, return_date: this._draft.dateEntity };
    this.shadowRoot.querySelector('.form').append(this._form);
  }

  _click(ev) {
    const el = ev.target.closest?.('[data-do]');
    if (!el || el.disabled) return;
    const v = el.dataset.v;
    switch (el.dataset.do) {
      case 'expert': this._toggleExpert(); break;
      case 'days': this._setDate(addDays(today(this._hass), Number(v) + 1)); break;
      case 'pick': try { el.querySelector('input').showPicker(); } catch (_) { /* old browser: use − and + */ } break;
      case 'toggle': this._call('homeassistant', 'toggle', { entity_id: v }); break;
      case 'day': this._nextMode(v); break;
      case 'room': this._edit((d) => {
        const m = d.modes.find((x) => x.id === Number(el.dataset.m));
        m.rooms = m.rooms.includes(v) ? m.rooms.filter((x) => x !== v) : [...m.rooms, v];
      }); break;
      case 'evening': this._edit((d) => { d.evening = d.evening.includes(v) ? d.evening.filter((x) => x !== v) : [...d.evening, v]; }); break;
      case 'add': this._addMode(false); break;
      case 'add-away': this._addMode(true); break;
      case 'evening-on': this._edit((d) => { d.eveningOn = !d.eveningOn; }); break;
      case 'more': if (!this._open.delete(Number(v))) this._open.add(Number(v)); this._sig = null; this._render(); break;
      case 'remove': this._removeMode(Number(v)); break;
      case 'builtin': this._useBuiltin(); break;
      case 'save': this._save(); break;
      case 'open': this._openAutomation(); break;
      case 'fix': this._openSetup(v); break;
      case 'back': this._setup = null; this._sig = null; this._render(); break;
      case 'new': this._adding = !this._adding; this._render(); break;
      case 'go': this._go(v); break;
    }
  }
}

/** Visual editor: title, orchestrator (only those that exist, the first one by default), extra buttons. */
class SmartHRTOrchestratorCardEditor extends HTMLElement {
  setConfig(config) { this._config = config; this._update(); }
  set hass(hass) {
    this._hass = hass;
    if (!this._all) {
      this._all = [];
      findOrchestrators(hass).then((all) => { this._all = all; this._update(); }).catch(() => {});
    }
    this._update();
  }

  _update() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (x) => tr(this._hass, x.name);
      this._form.addEventListener('value-changed', (ev) => {
        ev.stopPropagation();
        const config = { ...this._config, ...ev.detail.value };
        for (const k of ['name', 'toggles']) if (!list(config[k]).length) delete config[k];
        if (!config.orchestrator || config.orchestrator === this._all[0]?.entity_id) delete config.orchestrator;
        this._config = config;
        this._update();
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
      });
      this.append(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = [
      { name: 'name', selector: { text: {} } },
      ...(this._all.length ? [{ name: 'orchestrator', selector: { select: { mode: 'dropdown', options: this._all.map((o) => ({ value: o.entity_id, label: o.name })) } } }] : []),
      { name: 'toggles', selector: { entity: { multiple: true, domain: ['input_boolean', 'switch'] } } },
    ];
    this._form.data = { ...this._config, orchestrator: this._config.orchestrator || this._all[0]?.entity_id };
  }
}

if (!customElements.get('smarthrt-orchestrator-card')) {
  customElements.define('smarthrt-orchestrator-card', SmartHRTOrchestratorCard);
  customElements.define('smarthrt-orchestrator-card-editor', SmartHRTOrchestratorCardEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'smarthrt-orchestrator-card', name: 'SmartHRT Orchestrator Card', description: 'Heating modes, return date and typical week for SmartHRT', documentationURL: 'https://github.com/ebozonne/smartHRT-card2',
    // Proposed by Home Assistant when the mode, the return date or the evening switch is picked for a new card
    getEntitySuggestion: (hass, id) => {
      const e = hass.entities?.[id];
      return e?.platform === 'smarthrt_card' && e.translation_key?.startsWith('house_') ? { config: { type: 'custom:smarthrt-orchestrator-card' } } : null;
    } });
}
})();
