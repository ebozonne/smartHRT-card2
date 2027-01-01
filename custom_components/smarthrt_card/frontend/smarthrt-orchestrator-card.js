/**
 * SmartHRT Orchestrator Card — modes, return date and typical week of the heating.
 * Loaded by smarthrt-card.js (SmartHRT Card integration), no Lovelace resource to add.
 * Front: slider with one position per mode, return date, evening, optional toggles.
 * ⚙ (administrators): one day at a time, what heats on that day; also absences and evening; creates or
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
// Evening: hours proposed for the postponed stop, from 21:00 to 06:00 (23:59 rather than midnight: still the same day)
const EVENING_HOURS = Array.from({ length: 19 }, (_, i) => (21 * 60 + i * 30) % 1440).map((m) => (m ? `${String(Math.floor(m / 60)).padStart(2, '0')}:${m % 60 ? '30' : '00'}` : '23:59'));
// Home Assistant's own assistants: nothing is configured twice
const ADD = { add_smarthrt: '/config/integrations/dashboard/add?domain=smarthrt', add_fixed: '/config/integrations/integration/smarthrt_card' };
const FIX = { no_automation: 'fix_heaters', no_heater: 'fix_heaters', automation_off: 'fix_off' }; // `heating` attribute of a climate entity
const COLORS = ['var(--primary-color)', 'var(--success-color, #43a047)', 'var(--warning-color, #ffa600)', 'var(--error-color, #db4437)'];

const TEXT = {
  en: {
    orchestrator: 'Orchestrator',
    days_left: 'Days left after today', back: 'Typical week from', mode_from: '{mode} from', use_helper: 'Use an existing mode selector', less: 'One day less', more: 'One day more', pick: 'Choose the date',
    settings: 'Settings', setup: 'Open ⚙ to choose the modes and the SmartHRT instances.', ask_admin: 'Not configured: ask an administrator.',
    disabled: 'The orchestrator automation is off: modes do not control the heating.', unavailable: 'Mode selector unavailable',
    mode_entity: 'Mode selector', return_date: 'Date of return to the typical week (optional)', toggles: 'Extra buttons (optional)', name: 'Title (optional)',
    week: 'Typical week', week_help: 'Tap a day to change its mode.', rooms: 'SmartHRT on in each mode', none: 'no mode',
    rooms_help: 'A mode without any SmartHRT switches them all off.', save: 'Save', create: 'Create the automation', open: 'Open the automation',
    saved: 'Saved. Applied at the next mode change or stop hour.', error: 'Error:', too_many: 'Four modes at most can have days or SmartHRT instances.',
    no_blueprint: 'Blueprint not found: reload the SmartHRT Card integration.', no_smarthrt: 'No SmartHRT instance found.', unknown: 'not in the mode selector',
    create_modes: 'Create the modes', builtin: 'Use the built-in entities', builtin_help: 'The mode and the return date become entities of the integration: no helper needed.', add_mode: 'Add a mode', remove_mode: 'Remove this mode', mode_name: 'Name of the mode', builtin_failed: 'Built-in entities not created: ', default_modes: '🏢 WORK|🏠 HOME|✈️ AWAY', new_mode: 'New mode',
    evening: 'Evening', evening_help: 'Stop hour temporarily postponed to {t} for these SmartHRT instances.', evening_to: 'temporarily until', evening_stop: 'Stop hour postponed to',
    absences: 'Absences', until_back: 'until the return date', absence_help: 'An absence is never a day of the typical week: it lasts until the return date, then the typical week resumes.', all_off: 'all off', add_absence: 'Add an absence', new_absence: 'New absence', rooms_away: 'SmartHRT kept on during this absence', enabled: 'Enabled',
    evening_idle: 'No SmartHRT of the evening is on now (e.g. absence).', evening_none: 'Evening: choose the SmartHRT instances in ⚙.',
    recoveries: 'Recoveries', add_recovery: 'Add a recovery', add_smarthrt: 'Up to a temperature (SmartHRT)', add_fixed: 'For a fixed time, e.g. water heater', fix_heaters: 'heaters to choose', fix_off: 'automation off', fix_many: '{n} recoveries to finish setting up', save_first: 'Save your changes first.', go_back: 'Back',
    edit: 'Edit', running: 'heating now', starts: 'starts at {t}', target: 'target {t}', stops: 'stop {t}', off_count: 'Off: {n}', orphan: 'in no mode: never switched off',
  },
  fr: {
    orchestrator: 'Orchestrateur',
    days_left: 'Jours restants après aujourd’hui', back: 'Semaine type dès', mode_from: '{mode} dès', use_helper: 'Utiliser un sélecteur de mode existant', less: 'Un jour de moins', more: 'Un jour de plus', pick: 'Choisir la date',
    settings: 'Réglages', setup: 'Ouvrir ⚙ pour choisir les modes et les SmartHRT.', ask_admin: 'Non configuré : demander à un administrateur.',
    disabled: 'L’automatisation de l’orchestrateur est désactivée : les modes ne pilotent pas le chauffage.', unavailable: 'Sélecteur de mode indisponible',
    mode_entity: 'Sélecteur de mode', return_date: 'Date de retour à la semaine type (facultatif)', toggles: 'Boutons en plus (facultatif)', name: 'Titre (facultatif)',
    week: 'Semaine type', week_help: 'Toucher un jour pour changer son mode.', rooms: 'SmartHRT actifs dans chaque mode', none: 'aucun mode',
    rooms_help: 'Un mode sans SmartHRT les éteint tous.', save: 'Enregistrer', create: 'Créer l’automatisation', open: 'Ouvrir l’automatisation',
    saved: 'Enregistré. Appliqué au prochain changement de mode ou à la prochaine heure de coupure.', error: 'Erreur :', too_many: 'Quatre modes au plus peuvent avoir des jours ou des SmartHRT.',
    no_blueprint: 'Blueprint introuvable : recharger l’intégration SmartHRT Card.', no_smarthrt: 'Aucune instance SmartHRT trouvée.', unknown: 'absent du sélecteur de mode',
    create_modes: 'Créer les modes', builtin: 'Utiliser les entités intégrées', builtin_help: 'Le mode et la date de retour deviennent des entités de l’intégration : plus besoin de helpers.', add_mode: 'Ajouter un mode', remove_mode: 'Supprimer ce mode', mode_name: 'Nom du mode', builtin_failed: 'Entités intégrées non créées : ', default_modes: '🏢 TRAVAIL|🏠 MAISON|✈️ ABSENT', new_mode: 'Nouveau mode',
    evening: 'Soirée', evening_help: 'Coupure repoussée temporairement à {t} pour ces SmartHRT.', evening_to: 'temporaire, jusqu’à', evening_stop: 'Coupure repoussée à',
    absences: 'Absences', until_back: 'jusqu’à la date de retour', absence_help: 'Une absence n’est jamais un jour de la semaine type : elle dure jusqu’à la date de retour, puis la semaine type reprend.', all_off: 'tout éteint', add_absence: 'Ajouter une absence', new_absence: 'Nouvelle absence', rooms_away: 'SmartHRT gardés pendant cette absence', enabled: 'Activé',
    evening_idle: 'Aucun SmartHRT de Soirée n’est actif en ce moment (absence, par exemple).', evening_none: 'Soirée : choisir les SmartHRT dans ⚙.',
    recoveries: 'Relances', add_recovery: 'Ajouter une relance', add_smarthrt: 'Jusqu’à une température (SmartHRT)', add_fixed: 'À durée fixe, ex. chauffe-eau', fix_heaters: 'radiateurs à choisir', fix_off: 'automatisation coupée', fix_many: '{n} relances à finir de configurer', save_first: 'Enregistrez d’abord vos modifications.', go_back: 'Retour',
    edit: 'Modifier', running: 'relance en cours', starts: 'départ {t}', target: 'cible {t}', stops: 'coupure {t}', off_count: 'Éteintes : {n}', orphan: 'dans aucun mode : jamais éteinte',
  },
  de: {
    orchestrator: 'Orchestrator',
    days_left: 'Verbleibende Tage nach heute', back: 'Normale Woche ab', mode_from: '{mode} ab', use_helper: 'Vorhandene Modusauswahl verwenden', less: 'Ein Tag weniger', more: 'Ein Tag mehr', pick: 'Datum wählen',
    settings: 'Einstellungen', setup: '⚙ öffnen, um Modi und SmartHRT-Instanzen zu wählen.', ask_admin: 'Nicht eingerichtet: bitte einen Administrator fragen.',
    disabled: 'Die Orchestrator-Automatisierung ist aus: Die Modi steuern die Heizung nicht.', unavailable: 'Modusauswahl nicht verfügbar',
    mode_entity: 'Modusauswahl', return_date: 'Datum der Rückkehr zur normalen Woche (optional)', toggles: 'Zusätzliche Tasten (optional)', name: 'Titel (optional)',
    week: 'Normale Woche', week_help: 'Einen Tag antippen, um seinen Modus zu ändern.', rooms: 'Aktive SmartHRT je Modus', none: 'kein Modus',
    rooms_help: 'Ein Modus ohne SmartHRT schaltet alle aus.', save: 'Speichern', create: 'Automatisierung erstellen', open: 'Automatisierung öffnen',
    saved: 'Gespeichert. Gilt ab dem nächsten Moduswechsel oder der nächsten Abschaltzeit.', error: 'Fehler:', too_many: 'Höchstens vier Modi können Tage oder SmartHRT-Instanzen haben.',
    no_blueprint: 'Blueprint nicht gefunden: Integration SmartHRT Card neu laden.', no_smarthrt: 'Keine SmartHRT-Instanz gefunden.', unknown: 'nicht in der Modusauswahl',
    create_modes: 'Modi erstellen', builtin: 'Integrierte Entitäten verwenden', builtin_help: 'Modus und Rückkehrdatum werden Entitäten der Integration: keine Helfer nötig.', add_mode: 'Modus hinzufügen', remove_mode: 'Diesen Modus entfernen', mode_name: 'Name des Modus', builtin_failed: 'Integrierte Entitäten nicht erstellt: ', default_modes: '🏢 ARBEIT|🏠 ZUHAUSE|✈️ ABWESEND', new_mode: 'Neuer Modus',
    evening: 'Abend', evening_help: 'Abschaltung dieser SmartHRT vorübergehend auf {t} verschoben.', evening_to: 'vorübergehend bis', evening_stop: 'Abschaltung verschoben auf',
    absences: 'Abwesenheiten', until_back: 'bis zum Rückkehrdatum', absence_help: 'Eine Abwesenheit ist nie ein Tag der typischen Woche: Sie dauert bis zum Rückkehrdatum, danach gilt wieder die typische Woche.', all_off: 'alles aus', add_absence: 'Abwesenheit hinzufügen', new_absence: 'Neue Abwesenheit', rooms_away: 'SmartHRT, die während dieser Abwesenheit an bleiben', enabled: 'Aktiviert',
    evening_idle: 'Derzeit ist kein SmartHRT des Abends an (z. B. Abwesenheit).', evening_none: 'Abend: die SmartHRT in ⚙ wählen.',
    recoveries: 'Aufheizungen', add_recovery: 'Aufheizung hinzufügen', add_smarthrt: 'Bis zu einer Temperatur (SmartHRT)', add_fixed: 'Mit fester Dauer, z. B. Warmwasserbereiter', fix_heaters: 'Heizkörper wählen', fix_off: 'Automatisierung aus', fix_many: '{n} Aufheizungen fertig einrichten', save_first: 'Zuerst die Änderungen speichern.', go_back: 'Zurück',
    edit: 'Bearbeiten', running: 'heizt gerade', starts: 'Start {t}', target: 'Ziel {t}', stops: 'Stopp {t}', off_count: 'Aus: {n}', orphan: 'in keinem Modus: wird nie ausgeschaltet',
  },
  es: {
    orchestrator: 'Orquestador',
    days_left: 'Días restantes después de hoy', back: 'Semana tipo desde el', mode_from: '{mode} desde el', use_helper: 'Usar un selector de modo existente', less: 'Un día menos', more: 'Un día más', pick: 'Elegir la fecha',
    settings: 'Ajustes', setup: 'Abrir ⚙ para elegir los modos y los SmartHRT.', ask_admin: 'Sin configurar: consultar a un administrador.',
    disabled: 'La automatización del orquestador está desactivada: los modos no controlan la calefacción.', unavailable: 'Selector de modo no disponible',
    mode_entity: 'Selector de modo', return_date: 'Fecha de vuelta a la semana tipo (opcional)', toggles: 'Botones adicionales (opcional)', name: 'Título (opcional)',
    week: 'Semana tipo', week_help: 'Tocar un día para cambiar su modo.', rooms: 'SmartHRT activos en cada modo', none: 'ningún modo',
    rooms_help: 'Un modo sin SmartHRT los apaga todos.', save: 'Guardar', create: 'Crear la automatización', open: 'Abrir la automatización',
    saved: 'Guardado. Se aplica en el próximo cambio de modo o en la próxima hora de corte.', error: 'Error:', too_many: 'Como máximo cuatro modos pueden tener días o SmartHRT.',
    no_blueprint: 'Blueprint no encontrado: recargar la integración SmartHRT Card.', no_smarthrt: 'No se encontró ninguna instancia SmartHRT.', unknown: 'no está en el selector de modo',
    create_modes: 'Crear los modos', builtin: 'Usar las entidades integradas', builtin_help: 'El modo y la fecha de vuelta pasan a ser entidades de la integración: sin ayudantes.', add_mode: 'Añadir un modo', remove_mode: 'Eliminar este modo', mode_name: 'Nombre del modo', builtin_failed: 'Entidades integradas no creadas: ', default_modes: '🏢 TRABAJO|🏠 CASA|✈️ AUSENTE', new_mode: 'Nuevo modo',
    evening: 'Velada', evening_help: 'Corte retrasado temporalmente a las {t} para estos SmartHRT.', evening_to: 'temporal, hasta las', evening_stop: 'Corte retrasado a las',
    absences: 'Ausencias', until_back: 'hasta la fecha de regreso', absence_help: 'Una ausencia nunca es un día de la semana tipo: dura hasta la fecha de regreso y luego vuelve la semana tipo.', all_off: 'todo apagado', add_absence: 'Añadir una ausencia', new_absence: 'Nueva ausencia', rooms_away: 'SmartHRT que siguen activos durante esta ausencia', enabled: 'Activado',
    evening_idle: 'Ningún SmartHRT de la velada está activo ahora (por ejemplo, ausencia).', evening_none: 'Velada: elija los SmartHRT en ⚙.',
    recoveries: 'Recuperaciones', add_recovery: 'Añadir una recuperación', add_smarthrt: 'Hasta una temperatura (SmartHRT)', add_fixed: 'De duración fija, p. ej. termo eléctrico', fix_heaters: 'elegir los radiadores', fix_off: 'automatización desactivada', fix_many: '{n} recuperaciones por terminar de configurar', save_first: 'Guarde primero los cambios.', go_back: 'Volver',
    edit: 'Editar', running: 'calentando', starts: 'inicio {t}', target: 'objetivo {t}', stops: 'parada {t}', off_count: 'Apagadas: {n}', orphan: 'en ningún modo: no se apaga nunca',
  },
  it: {
    orchestrator: 'Orchestratore',
    days_left: 'Giorni rimanenti dopo oggi', back: 'Settimana tipo dal', mode_from: '{mode} dal', use_helper: 'Usare un selettore di modalità esistente', less: 'Un giorno in meno', more: 'Un giorno in più', pick: 'Scegliere la data',
    settings: 'Impostazioni', setup: 'Aprire ⚙ per scegliere le modalità e gli SmartHRT.', ask_admin: 'Non configurato: chiedere a un amministratore.',
    disabled: 'L’automazione dell’orchestratore è disattivata: le modalità non controllano il riscaldamento.', unavailable: 'Selettore di modalità non disponibile',
    mode_entity: 'Selettore di modalità', return_date: 'Data di ritorno alla settimana tipo (facoltativa)', toggles: 'Pulsanti aggiuntivi (facoltativi)', name: 'Titolo (facoltativo)',
    week: 'Settimana tipo', week_help: 'Toccare un giorno per cambiarne la modalità.', rooms: 'SmartHRT attivi in ogni modalità', none: 'nessuna modalità',
    rooms_help: 'Una modalità senza SmartHRT li spegne tutti.', save: 'Salva', create: 'Crea l’automazione', open: 'Apri l’automazione',
    saved: 'Salvato. Applicato al prossimo cambio di modalità o alla prossima ora di spegnimento.', error: 'Errore:', too_many: 'Al massimo quattro modalità possono avere giorni o SmartHRT.',
    no_blueprint: 'Blueprint non trovato: ricaricare l’integrazione SmartHRT Card.', no_smarthrt: 'Nessuna istanza SmartHRT trovata.', unknown: 'assente dal selettore di modalità',
    create_modes: 'Creare le modalità', builtin: 'Usare le entità integrate', builtin_help: 'La modalità e la data di ritorno diventano entità dell’integrazione: nessun aiutante necessario.', add_mode: 'Aggiungere una modalità', remove_mode: 'Rimuovere questa modalità', mode_name: 'Nome della modalità', builtin_failed: 'Entità integrate non create: ', default_modes: '🏢 LAVORO|🏠 CASA|✈️ ASSENTE', new_mode: 'Nuova modalità',
    evening: 'Serata', evening_help: 'Arresto rinviato temporaneamente alle {t} per questi SmartHRT.', evening_to: 'temporaneo, fino alle', evening_stop: 'Arresto rinviato alle',
    absences: 'Assenze', until_back: 'fino alla data di ritorno', absence_help: 'Un’assenza non è mai un giorno della settimana tipo: dura fino alla data di ritorno, poi riprende la settimana tipo.', all_off: 'tutto spento', add_absence: 'Aggiungi un’assenza', new_absence: 'Nuova assenza', rooms_away: 'SmartHRT mantenuti durante questa assenza', enabled: 'Attivo',
    evening_idle: 'Nessuno SmartHRT della serata è attivo ora (ad esempio, assenza).', evening_none: 'Serata: scegliere gli SmartHRT in ⚙.',
    recoveries: 'Riscaldamenti', add_recovery: 'Aggiungere un riscaldamento', add_smarthrt: 'Fino a una temperatura (SmartHRT)', add_fixed: 'A durata fissa, ad es. scaldabagno', fix_heaters: 'scegliere i radiatori', fix_off: 'automazione disattivata', fix_many: '{n} riscaldamenti da completare', save_first: 'Salvare prima le modifiche.', go_back: 'Indietro',
    edit: 'Modificare', running: 'in corso', starts: 'inizio {t}', target: 'obiettivo {t}', stops: 'arresto {t}', off_count: 'Spenti: {n}', orphan: 'in nessuna modalità: mai spento',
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
const weekday = (iso) => (toDate(iso).getUTCDay() + 6) % 7; // 0 = Monday
const today = (hass) => new Intl.DateTimeFormat('en-CA', {
  timeZone: hass?.config?.time_zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

/** Orchestrators: [{ entity_id, name, mode_entity, return_date, week: mode of each day, Monday first }], for any user. */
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
  .cat { padding: 8px 0 10px; border-top: 1px solid var(--divider-color); color: var(--primary-text-color); }
  .cat h4 { margin: 0; font-size: 0.8em; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--secondary-text-color); }
  /* Built-in modes: one day (or absence, or evening) at a time, rows like Home Assistant tiles */
  .strip { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; margin-top: 12px; }
  .d, .x { border: none; border-radius: 10px; background: none; color: var(--secondary-text-color); overflow: hidden; }
  .d { padding: 6px 0 5px; font-size: 0.85em; }
  .d b { display: block; margin-top: 3px; font-size: 1.4em; line-height: 1.2; font-weight: 400; }
  .d b.real { width: min(1.7em, 100%); margin: 3px auto 0; border-radius: 1em; background: var(--primary-color); color: var(--text-primary-color, #fff); } /* not the usual mode of that day */
  .d.today { color: var(--primary-color); font-weight: 600; }
  .extra { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 6px 0 12px; }
  .x { min-height: 34px; background: var(--secondary-background-color); text-overflow: ellipsis; white-space: nowrap; }
  .d.sel, .x.sel { background: color-mix(in srgb, var(--primary-color) 20%, transparent); color: var(--primary-text-color); font-weight: 600; }
  .head { display: flex; align-items: center; gap: 8px; margin: 0 2px 6px; min-height: 40px; color: var(--primary-text-color); }
  .head > span { flex: 1; min-width: 0; font-size: 1.15em; font-weight: 500; overflow: hidden; text-overflow: ellipsis; }
  .head small, .r small { display: block; font-weight: 400; color: var(--secondary-text-color); }
  .head small { font-size: 0.75em; }
  .pen { flex: none; width: 40px; height: 40px; padding: 0; border: none; border-radius: 50%; background: none; color: var(--secondary-text-color); }
  .pen.on { background: var(--primary-color); color: var(--text-primary-color, #fff); }
  .pen.typical { background: color-mix(in srgb, var(--primary-color) 20%, transparent); color: var(--primary-color); }
  .pen:disabled { opacity: 0.4; }
  .r { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 52px; padding: 6px 4px; border: none; background: none; text-align: left; color: var(--primary-text-color); }
  .r + .r { border-top: 1px solid var(--divider-color); }
  .r > .i { flex: none; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; color: var(--i); background: color-mix(in srgb, var(--i) 20%, transparent); }
  .r > .w { flex: 1; min-width: 0; font-weight: 500; overflow: hidden; text-overflow: ellipsis; }
  .r small { font-size: 0.85em; }
  .r .at { font-size: 1.2em; }
  .r.no { opacity: 0.6; }
  .box { flex: none; box-sizing: border-box; width: 20px; height: 20px; border: 2px solid var(--secondary-text-color); border-radius: 4px; line-height: 16px; text-align: center; }
  .box.on { border-color: var(--primary-color); background: var(--primary-color); color: var(--text-primary-color, #fff); }
  .modes { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 2px 8px; }
  .modes .name { flex: 1 1 140px; width: auto; min-width: 0; height: 36px; box-sizing: border-box; border: 2px solid var(--primary-color); }
  .modes .del { flex: none; float: none; width: 36px; height: 36px; padding: 0; }
  .end { display: flex; justify-content: space-between; align-items: center; gap: 8px; border-top: 1px solid var(--divider-color); margin-top: 4px; }
  .end .link { text-decoration: none; font-weight: 500; }
  .end .quiet { color: var(--secondary-text-color); font-weight: 400; }
  .sw { width: 36px; height: 32px; border: none; background: none; padding: 0 1px; }
  .sw::before { content: ''; display: block; box-sizing: border-box; width: 34px; height: 20px; border-radius: 10px; border: 1px solid var(--divider-color);
    background: radial-gradient(circle at 9px 50%, var(--secondary-text-color) 6px, transparent 6.5px); }
  .sw.on::before { border-color: var(--primary-color); background: radial-gradient(circle at 23px 50%, var(--text-primary-color, #fff) 6px, transparent 6.5px), var(--primary-color); }
  .until { display: flex; align-items: center; gap: 8px; margin: 0 2px 8px; color: var(--primary-text-color); }
  .until select { font: inherit; min-height: 40px; padding: 0 8px; border: 1px solid var(--divider-color); border-radius: 8px; background: var(--card-background-color, transparent); color: inherit; }
  .heading { flex: 1; min-width: 0; font-size: 1.15em; font-weight: 500; color: var(--primary-text-color); }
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
    this._failed = false;
    try {
      const all = await findOrchestrators(this._hass);
      this._orch = all.find((o) => o.entity_id === this._config.orchestrator) || all[0] || null;
      this._auto = this._orch?.entity_id || null;
      if (this._auto && this._hass.user?.is_admin) this._cfg = await readAutomation(this._hass, this._auto);
    } catch (_) { // Home Assistant still starting: tried again
      this._failed = true;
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
        return { id: e.entity_id, dev: e.device_id, climate: climate?.entity_id, name: dev?.name_by_user || dev?.name || e.entity_id, fixed: e.platform === 'smarthrt_card',
          fix: FIX[this._hass.states[climate?.entity_id]?.attributes.heating] };
      })
      .sort((a, b) => a.fixed - b.fixed || a.name.localeCompare(b.name));
  }

  /** Hours and state of an instance, for its row. */
  _details(x) {
    const s = this._hass.states;
    const get = (domain, key) => s[Object.values(this._hass.entities).find((e) => e.device_id === x.dev && e.translation_key === key && e.entity_id.startsWith(`${domain}.`))?.entity_id]?.state;
    const hour = (v) => (/^\d\d:\d\d/.test(v || '') ? v.slice(0, 5) : '');
    const own = s[x.id]?.attributes || {};
    const start = Date.parse(x.fixed ? own.start : get('sensor', 'recovery_start_timestamp'));
    const local = (o) => new Intl.DateTimeFormat('en-CA', { timeZone: this._hass.config?.time_zone, ...o }).format(start);
    return {
      on: s[x.id]?.state === 'on', target: hour(get('time', x.fixed ? 'fixed_target_hour' : 'target_hour')), stop: x.fixed ? '' : hour(get('time', 'recoverycalc_hour')),
      running: x.fixed ? !!own.heating : ['recovery', 'heating_process'].includes(get('sensor', 'state')),
      // Only for the day it is planned
      start: start > Date.now() && start < Date.now() + 6 * 864e5 ? { day: local({ year: 'numeric', month: '2-digit', day: '2-digit' }), at: local({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) } : null,
    };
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
    this._sel = this._editing = this._naming = this._away = null;
    this._live = true; // the real week first: modes in use until the return date
    if (this._expert) {
      await this._load(); // latest version of the automation
      // Nothing set up yet: usual modes proposed. Existing settings are never replaced
      if (this._modeEntity || this._auto || this._failed || !this._hass.services?.smarthrt_card?.set_modes) this._makeDraft(this._modeEntity, this._dateEntity);
      else this._propose();
    }
    this._render();
  }

  /** First setup: work on weekdays, home at weekends, away; the SmartHRT that are on now stay on in
   *  both. Only shown: the entities and the automation are created by the button. */
  _propose() {
    this._makeDraft(undefined, undefined, []);
    const on = this._instances().filter((x) => this._hass.states[x.id]?.state === 'on').map((x) => x.id);
    const names = tr(this._hass, 'default_modes').split('|');
    this._draft.own = true;
    this._draft.modes = names.map((name, id) => ({ id, name, from: name, lost: false, away: id === 2, rooms: id === 2 ? [] : [...on] }));
    this._draft.week = Object.fromEntries(DAYS.map((d, i) => [d, i < 5 ? 0 : 1]));
  }

  /** Entities of the integration, created (or updated) then waited for. */
  async _setModes(data) {
    await this._hass.callService('smarthrt_card', 'set_modes', data);
    const ready = () => this._hass.states[this._own('mode')] && this._hass.states[this._own('return_date')];
    for (let i = 0; i < 50 && !ready(); i++) await new Promise((r) => setTimeout(r, 200));
    if (!ready()) throw new Error(tr(this._hass, 'builtin_failed'));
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
    this._draft = { modeEntity, dateEntity, modes, week, evening: [...(ev.smarthrt || [])], eveningOn: ev.enabled !== false, eveningStop: ev.stop || '23:59', own, dirty: false };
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

  /** Mode and return date moved from helpers to the integration: same modes, same values. */
  async _useBuiltin() {
    const hass = this._hass, t = (k) => tr(hass, k);
    const old = hass.states[this._draft.modeEntity], back = hass.states[this._draft.dateEntity]?.state?.slice(0, 10);
    const modes = old?.attributes?.options || t('default_modes').split('|');
    const known = /^\d{4}-/.test(back || '') ? back : undefined;
    this._busy = true;
    this._render();
    try {
      const existed = this._own('mode');
      await this._setModes({ modes, mode: modes.includes(old?.state) ? old.state : modes[0], ...(known ? { return_date: known } : {}) });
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

  /** Days of the coming week whose real mode is not the usual one: the mode in use lasts until the return date. */
  _unusual() {
    const d = this._draft, state = this._hass.states[d.modeEntity]?.state, now = today(this._hass), back = this._return();
    const mode = d.modes.find((m) => (m.from ?? m.name) === state);
    const days = mode ? DAYS.map((_, k) => addDays(now, k)).filter((x, k) => !k || (back && x < back)).map((x) => DAYS[weekday(x)]) : [];
    return { mode, days: days.filter((x) => d.week[x] !== mode.id) };
  }

  /** Mode shown: that of the chosen day (the real one, or the usual one), or the chosen absence. */
  _shown() {
    const d = this._draft;
    if (this._live) {
      const real = this._unusual();
      if (real.days.includes(this._sel)) return real.mode;
    }
    if (this._sel === 'away') return d.modes.find((m) => m.id === this._away && m.away) || d.modes.find((m) => m.away);
    return d.modes.find((m) => m.id === d.week[this._sel]);
  }

  /** New type of day, for the chosen day and with its recoveries; or new absence, everything off. */
  _addMode() {
    const away = this._sel === 'away', id = Math.max(-1, ...this._draft.modes.map((m) => m.id)) + 1;
    const rooms = away ? [] : [...(this._shown()?.rooms || [])];
    this._naming = id;
    this._edit((d) => {
      d.modes.splice(away ? d.modes.length : d.modes.filter((m) => !m.away).length, 0, { id, name: tr(this._hass, away ? 'new_absence' : 'new_mode'), rooms, away }); // absences stay last
      if (away) this._away = id; else d.week[this._sel] = id;
    });
    this.shadowRoot.querySelector('input.name')?.select();
  }

  /** Mode of the chosen day; touched again: its name. */
  _pickMode(id) {
    if (this._editing && this._shown()?.id === id) this._naming = id;
    else {
      this._naming = null;
      if (this._sel === 'away') this._away = id;
      else { this._edit((d) => { d.week[this._sel] = id; }); return; }
    }
    this._render();
    this.shadowRoot.querySelector('input.name')?.focus();
  }

  /** The days of a removed mode take the first one. */
  _removeMode(id) {
    this._naming = null;
    this._edit((d) => {
      d.modes = d.modes.filter((m) => m.id !== id);
      for (const day of DAYS) if (d.week[day] === id) d.week[day] = d.modes.find((m) => !m.away)?.id ?? null;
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
      if (d.own && !d.modeEntity) { // first setup; without a date: the next change of the typical week
        const now = d.modes.find((m) => m.id === d.week[DAYS[weekday(today(this._hass))]]);
        await this._setModes({ modes: names, mode: now?.name ?? names[0], away });
        Object.assign(d, { modeEntity: this._own('mode'), dateEntity: this._own('return_date') });
        for (const m of d.modes) m.from = m.name;
      }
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
      if (this._orch) Object.assign(this._orch, { mode_entity: input.mode_entity, return_date: input.return_date, week: DAYS.map((x) => d.modes.find((m) => m.id === d.week[x])?.name ?? null) });
      const st = this._hass.states[d.modeEntity];
      const ev = this._hass.states[this._own('evening')]?.attributes || {};
      if (d.own && JSON.stringify([names, away, d.evening, d.eveningOn, d.eveningStop]) !== JSON.stringify([st.attributes.options, st.attributes.away, ev.smarthrt || [], ev.enabled !== false, ev.stop || '23:59'])) {
        // After the automation, which already knows the new name of the current mode
        await this._hass.callService('smarthrt_card', 'set_modes', {
          modes: names, mode: d.modes.find((m) => m.from === st.state)?.name ?? st.state, away, evening: d.evening, evening_enabled: d.eveningOn, evening_stop: d.eveningStop });
        for (const m of d.modes) m.from = m.name;
      }
      if (!this._auto) {
        this._orch = (await findOrchestrators(this._hass).catch(() => []))[0] || null;
        this._auto = this._orch?.entity_id || null;
      }
      d.dirty = false;
      this._editing = this._naming = null;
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
    if (this.shadowRoot?.activeElement?.matches('input.name, select')) return; // name being typed, hour being chosen
    if (this._setup && this._panel.isConnected) { this._panel.hass = this._hass; return; } // form being filled in
    const s = this._hass.states;
    const watched = [this._modeEntity, this._dateEntity, this._auto, this._eveningEntity, ...(this._hass.states[this._eveningEntity]?.attributes.smarthrt || []), ...list(this._config.toggles)].map((id) => s[id]);
    const sig = [watched.map((x) => x && [x.state, x.attributes.options, x.attributes.friendly_name, x.attributes.smarthrt, x.attributes.enabled, x.attributes.away, x.attributes.stop]), today(this._hass), langOf(this._hass),
      this._instances().map((x) => [x.id, x.name, x.fix]), this._orch?.week, this._expert && this._draft?.own && this._instances().map((x) => this._details(x)), this._sel, this._live, this._editing, this._naming, this._away, this._adding, this._loaded, this._expert, this._draft, this._msg, this._busy, this._pendingDate, this._pendingMode];
    const key = JSON.stringify(sig);
    if (key === this._sig) return;
    this._sig = key;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' }).addEventListener('click', (ev) => this._click(ev));
      this.shadowRoot.addEventListener('change', (ev) => {
        if (ev.target.matches('.until select')) { const { value } = ev.target; ev.target.blur(); this._edit((d) => { d.eveningStop = value; }); }
        if (ev.target.type === 'date' && ev.target.value) this._setDate(ev.target.value);
      });
      for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) this.shadowRoot.addEventListener(type, (ev) => this._pointer(ev));
      this.shadowRoot.addEventListener('input', (ev) => {
        if (!ev.target.matches('input.name')) return;
        this._draft.modes.find((m) => m.id === Number(ev.target.dataset.id)).name = ev.target.value;
        this._draft.dirty = true;
        for (const b of this.shadowRoot.querySelectorAll(`.d b[data-m="${ev.target.dataset.id}"]`)) b.textContent = shortMode(ev.target.value);
      });
      this.shadowRoot.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && ev.target.matches?.('input.name')) { ev.target.blur(); this._naming = null; this._render(); return; }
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
    if (this._expert && this._draft?.own && !this._sel) this._sel = DAYS[weekday(today(this._hass))];
    const focus = buttons().indexOf(this.shadowRoot.activeElement); // kept for the keyboard
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card>${title}<div class="line">${this._expert && this._draft?.own && this._auto ? `<span class="heading">${t('settings')}</span>` : this._sliderHtml(t)}${gear}</div>${this._expert && this._draft ? this._expertHtml(t) : this._frontHtml(t)}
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
    if (!this._modeEntity) return `<div class="note" style="flex:1">${this._loaded && !this._expert ? t(this._hass.user?.is_admin ? 'setup' : 'ask_admin') : ''}</div>`;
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

  /** "HOME from", "Sat 2 Jan" */
  _backText(t, back) {
    const label = back ? new Intl.DateTimeFormat(langOf(this._hass).replace('_', '-'), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(toDate(back)) : '—';
    const mode = back && this._orch?.week?.[weekday(back)]; // usual mode of that day
    return { label, from: mode ? esc(tr(this._hass, 'mode_from').replace('{mode}', () => mode)) : t('back') };
  }

  _dateHtml(t) {
    if (!this._hass.states[this._dateEntity]) return '';
    const now = today(this._hass), back = this._return();
    const n = back ? Math.max(diffDays(back, now) - 1, 0) : 0;
    const count = new Intl.NumberFormat(langOf(this._hass).replace('_', '-'), { style: 'unit', unit: 'day', unitDisplay: 'narrow' }).format(n);
    const { label, from } = this._backText(t, back);
    return `<div class="step" role="group" aria-label="${t('days_left')}" title="${t('days_left')}">
        <button data-do="days" data-v="${n - 1}" aria-label="${t('less')}"${n ? '' : ' disabled'}>−</button><span class="n">${esc(count)}</span>
        <button data-do="days" data-v="${n + 1}" aria-label="${t('more')}">+</button></div>
      <button class="date" data-do="pick" title="${t('back')} ${esc(label)}. ${t('pick')}"><small>${from}</small>${esc(label)}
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
      return `<button class="toggle${on ? ' on' : ''}" data-do="toggle" data-v="${esc(st.entity_id)}" aria-pressed="${on}" title="${st !== evening ? name : !idle ? t('evening_help').replace('{t}', esc(evening.attributes.stop || '23:59')) : t(rooms.length ? 'evening_idle' : 'evening_none')}"${st === evening && idle ? ' disabled' : ''}><ha-state-icon data-id="${esc(st.entity_id)}"></ha-state-icon><span class="lbl">${name}</span></button>`;
    });
    return items.length ? `<div class="toggles">${items.join('')}</div>` : '';
  }

  _expertHtml(t) {
    const d = this._draft;
    const color = (id) => (id === null ? '' : `--c:${COLORS[d.modes.findIndex((m) => m.id === id) % COLORS.length]}`);
    const dayName = new Intl.DateTimeFormat(langOf(this._hass).replace('_', '-'), { weekday: 'short', timeZone: 'UTC' });
    let body = '';
    if (d.own) return this._dayHtml(t);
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
      const rows = d.modes.map((m) => `<div class="row" style="${color(m.id)}"><span class="dot"></span>${esc(m.name)}${m.lost ? ` ⚠ ${t('unknown')}` : ''}<div class="chips">${chips(m)}</div></div>`).join('');
      body = `<h4>${t('week')}</h4><div class="note">${t('week_help')}</div><div class="week">${week}</div>
        <h4>${t('rooms')}</h4><div class="note">${inst.length ? t('rooms_help') : t('no_smarthrt')}</div>${rows}`;
    }
    const builtin = this._hass.services?.smarthrt_card?.set_modes
      ? `<div class="note">${t('builtin_help')}</div><button class="save" data-do="builtin"${this._busy ? ' disabled' : ''}>${t(d.modeEntity ? 'builtin' : 'create_modes')}</button>` : '';
    const can = d.modes.length && !this._busy && (d.dirty || !this._auto);
    return `${builtin}<div class="form"></div>${body}${this._recoveriesHtml(t)}<div class="foot">
      <button class="save" data-do="save"${can ? '' : ' disabled'}>${t(this._auto ? 'save' : 'create')}</button>
      ${this._hass.states[this._auto] ? `<button class="link" data-do="open">${t('open')}</button>` : ''}</div>`;
  }

  /** Days of a mode: "Mon → Fri", else "Mon, Wed". */
  _daysOf(id, fmt) {
    const at = DAYS.map((x, i) => (this._draft.week[x] === id ? i : -1)).filter((i) => i >= 0), name = (i) => fmt.format(toDate(`2024-01-0${i + 1}`));
    return at.length > 2 && at.at(-1) - at[0] === at.length - 1 ? `${name(at[0])} → ${name(at.at(-1))}` : at.map(name).join(', ');
  }

  /** Built-in modes: one day of the typical week, the absences or the evening; same list, same gesture. */
  _dayHtml(t) {
    const d = this._draft, sel = this._sel, edit = !!this._editing, lang = langOf(this._hass).replace('_', '-');
    const day = (weekdayStyle) => new Intl.DateTimeFormat(lang, { weekday: weekdayStyle, timeZone: 'UTC' });
    const [narrow, short, long] = ['narrow', 'short', 'long'].map(day);
    const now = today(this._hass), nowDay = DAYS[weekday(now)], real = this._unusual(), current = real.mode;
    const unusual = this._live && real.days.includes(sel); // the mode in use is shown, not the usual one
    const cap = (x) => x.charAt(0).toLocaleUpperCase(lang) + x.slice(1);
    const strip = DAYS.map((x, i) => {
      const other = this._live && real.days.includes(x), m = other ? current : d.modes.find((y) => y.id === d.week[x]), date = toDate(`2024-01-0${i + 1}`), what = m ? esc(m.name) : t('none'); // a Monday
      return `<button class="d${x === sel ? ' sel' : ''}${x === nowDay ? ' today' : ''}" data-do="sel" data-v="${x}" aria-pressed="${x === sel}" title="${what}" aria-label="${esc(long.format(date))}: ${what}">${esc(narrow.format(date))}<b${other ? ' class="real"' : ''} data-m="${m?.id ?? ''}">${m ? esc(shortMode(m.name)) : '–'}</b></button>`;
    }).join('');
    const eveningHelp = t('evening_help').replace('{t}', esc(d.eveningStop));
    const firstAway = d.modes.find((m) => m.away);
    const extra = `<button class="x${sel === 'away' ? ' sel' : ''}" data-do="sel" data-v="away" aria-pressed="${sel === 'away'}" title="${t('absence_help')}">${esc(splitMode(firstAway?.name || '').icon || '✈️')} ${t('absences')}</button>
      <button class="x${sel === 'evening' ? ' sel' : ''}" data-do="sel" data-v="evening" aria-pressed="${sel === 'evening'}" title="${eveningHelp}">🌙 ${t('evening')}</button>`;

    const night = sel === 'evening', away = sel === 'away', mode = night ? null : this._shown();
    const inst = this._instances(), all = night ? inst.filter((x) => !x.fixed) : inst;
    const chosen = night ? (d.eveningOn ? d.evening : []) : mode?.rooms || [];
    // An instance of the settings that no longer exists stays visible while editing, to be removed
    const gone = chosen.filter((id) => !inst.some((x) => x.id === id)).map((id) => ({ id, name: `⚠ ${id}`, gone: true }));
    const rows = (edit ? (night && !d.eveningOn) || (!night && !mode) ? [] : [...all, ...gone] : all.filter((x) => chosen.includes(x.id))).map((x) => {
      const on = chosen.includes(x.id), i = x.gone ? {} : this._details(x), at = (k, v) => (v ? t(k).replace('{t}', esc(v)) : '');
      const run = !edit && !night && i.on && i.running && sel === nowDay;
      const planned = !night && !away && i.on && i.start && DAYS[weekday(i.start.day)] === sel ? i.start.at : '';
      const info = x.fix ? `⚠ ${t(x.fix)}` : night ? at('stops', i.stop) : edit ? at('target', i.target) : run ? t('running') : at('starts', planned);
      const tint = edit && !on ? 'var(--secondary-text-color)' : run ? 'var(--state-climate-heat-color, #ff8100)' : 'var(--primary-color)';
      const act = edit ? `data-do="${night ? 'evening' : 'room'}" data-m="${mode?.id ?? ''}" data-v="${esc(x.id)}" role="checkbox" aria-checked="${on}"` : x.fix ? `data-do="fix" data-v="${esc(x.dev)}"` : `data-do="show" data-v="${esc(x.climate || x.id)}"`;
      return `<button class="r${edit && !on ? ' no' : ''}" ${act}><span class="i" style="--i:${tint}"><ha-icon icon="${x.fixed ? 'mdi:water-boiler' : 'mdi:radiator'}"></ha-icon></span><span class="w">${esc(x.name)}${info ? `<small>${info}</small>` : ''}</span>${edit ? `<span class="box${on ? ' on' : ''}">${on ? '✓' : ''}</span>` : night ? '' : `<span class="at">${esc(i.target || '')}</span>`}</button>`;
    }).join('');

    // Header: what is shown, and for which days
    const days = mode && !away ? esc(this._daysOf(mode.id, short)) : '';
    const isNow = sel === nowDay && mode && mode === current ? `${esc(cap(new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(0, 'day')))} · ` : '';
    const name = night ? `🌙 ${t('evening')}` : away ? (edit ? t('absences') : esc(mode?.name)) : edit && !unusual ? esc(cap(long.format(toDate(`2024-01-0${DAYS.indexOf(sel) + 1}`)))) : mode ? esc(mode.name) : t('none');
    const back = this._return(), until = back ? `${t('back')} ${esc(this._backText(t, back).label)}` : '';
    const sub = night ? `${t('evening_to')} ${esc(d.eveningStop)}` : unusual ? `${isNow || `${esc(cap(long.format(toDate(`2024-01-0${DAYS.indexOf(sel) + 1}`))))} · `}${until}` : away ? t('until_back') : edit ? (mode ? `${esc(mode.name)} : ${days}` : '') : isNow + days;
    const sw = night ? `<button class="sw${d.eveningOn ? ' on' : ''}" data-do="evening-on" role="switch" aria-checked="${d.eveningOn}" title="${t('enabled')}" aria-label="${t('evening')}"${edit ? '' : ' disabled'}></button>` : '';
    const hours = !night || !edit || !d.eveningOn ? '' : `<label class="until">${t('evening_stop')} <select>${[...new Set([...EVENING_HOURS, d.eveningStop])].map((h) => `<option${h === d.eveningStop ? ' selected' : ''}>${esc(h)}</option>`).join('')}</select></label>`;
    const done = this._auto ? 'save' : 'edited'; // first setup: everything is created by the button below
    const pen = `<button class="pen${edit ? ' on' : ''}" data-do="${edit ? done : 'edit'}" title="${t(edit ? 'save' : 'edit')}" aria-label="${t(edit ? 'save' : 'edit')}"${this._busy ? ' disabled' : ''}><ha-icon icon="mdi:${edit ? 'check' : 'pencil'}"></ha-icon></button>`;

    const swap = real.days.length && !night && !away && !edit ? `<button class="pen${this._live ? '' : ' typical'}" data-do="live" title="${t('week')}" aria-label="${t('week')}" aria-pressed="${!this._live}"><ha-icon icon="mdi:calendar-week"></ha-icon></button>` : '';

    // Type of the day, or which absence; the first of each and the one in use are never removed
    const kinds = night || unusual ? [] : d.modes.filter((m) => !!m.away === away);
    const chips = !edit && !(away && kinds.length > 1) ? '' : night || unusual ? '' : `<div class="modes">${kinds.map((m, i) => (edit && m.id === this._naming
      ? `<input class="name" data-id="${m.id}" value="${esc(m.name)}" aria-label="${t('mode_name')}">${i ? `<button class="del" data-do="remove" data-v="${m.id}" title="${t('remove_mode')}" aria-label="${t('remove_mode')}: ${esc(m.name)}"${m === current ? ' disabled' : ''}><ha-icon icon="mdi:delete-outline"></ha-icon></button>` : ''}`
      : `<button class="chip${m === mode ? ' on' : ''}" data-do="mode" data-v="${m.id}" aria-pressed="${m === mode}"${edit && m === mode ? ` title="${t('mode_name')}"` : ''}>${esc(m.name)}${edit && m === mode ? ' ✎' : ''}</button>`)).join('')}${edit ? `<button class="chip" data-do="add" title="${t(away ? 'add_absence' : 'add_mode')}">+ ${t(away ? 'new_absence' : 'new_mode')}</button>` : ''}</div>`;
    const note = !inst.length ? t('no_smarthrt') : edit && mode?.away ? t('rooms_away') : !rows && !edit ? (night ? '–' : mode ? t('all_off') : t('none')) : '';

    // Never switched off by any mode: said, since nothing else would show it
    const used = new Set(d.modes.flatMap((m) => m.rooms));
    const orphans = edit ? [] : inst.filter((x) => !used.has(x.id) && this._details(x).on);
    const hidden = edit || night ? [] : inst.filter((x) => x.fix && !chosen.includes(x.id));
    const alerts = orphans.map((x) => `<button class="warn fix" data-do="edit">⚠ ${esc(x.name)} – ${t('orphan')} ›</button>`).join('') + hidden.map((x) => this._fixHtml(t, x)).join('');
    const off = night || !mode ? 0 : inst.filter((x) => used.has(x.id) && !chosen.includes(x.id)).length;
    const leave = this._auto && d.dirty; // leaving the page would lose the changes
    const add = this._adding ? `<div class="chips">${Object.keys(ADD).map((k) => `<button class="chip" data-do="go" data-v="${ADD[k]}"${leave ? ` disabled title="${t('save_first')}"` : ''}>${t(k)}</button>`).join('')}</div>${leave ? `<div class="note">${t('save_first')}</div>` : ''}` : '';
    const end = edit ? '' : `<div class="end"><button class="link" data-do="new" aria-expanded="${!!this._adding}">+ ${t('add_recovery')}</button>${off ? `<button class="link quiet" data-do="edit">${t('off_count').replace('{n}', off)}</button>` : ''}</div>${add}`;
    const foot = !this._auto ? `<div class="foot"><button class="save" data-do="save"${this._busy ? ' disabled' : ''}>${t('create')}</button>${d.modeEntity ? '' : `<button class="link" data-do="helper"${this._busy ? ' disabled' : ''}>${t('use_helper')}</button>`}</div>`
      : edit && this._hass.states[this._auto] ? `<button class="link" data-do="open">${t('open')}</button>` : '';
    return `<div class="strip">${strip}</div><div class="extra">${extra}</div>
      <div class="head"><span>${name}<small>${sub}</small></span>${sw}${swap}${pen}</div>${chips}${hours}${note ? `<div class="note">${note}</div>` : ''}${rows}${alerts}${end}${foot}`;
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
    this.shadowRoot.querySelector('input.name:focus')?.blur(); // on a phone, a button does not take the focus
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
      case 'add': this._addMode(); break;
      case 'live': this._live = !this._live; this._sel = DAYS[weekday(today(this._hass))]; this._render(); break;
      case 'sel': this._sel = v; this._naming = null; this._render(); break;
      case 'edit': this._editing = true; this._msg = ''; this._render(); break;
      case 'edited': this._editing = this._naming = null; this._render(); break;
      case 'mode': this._pickMode(Number(v)); break;
      case 'show': this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: v }, bubbles: true, composed: true })); break;
      case 'evening-on': this._edit((d) => { d.eveningOn = !d.eveningOn; }); break;
      case 'remove': this._removeMode(Number(v)); break;
      case 'builtin': if (this._draft.modeEntity) this._useBuiltin(); else { this._propose(); this._render(); } break;
      case 'helper': this._makeDraft(undefined, undefined); this._render(); break;
      case 'save': if (this._draft.dirty || !this._auto) this._save(); else { this._editing = this._naming = null; this._render(); } break;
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
  window.customCards.push({ type: 'smarthrt-orchestrator-card', name: 'SmartHRT Orchestrator Card', get description() { const t = { en: 'Heating modes, return date and typical week for SmartHRT', fr: 'Modes de chauffage, date de retour et semaine type pour SmartHRT', de: 'Heizmodi, Rückkehrdatum und typische Woche für SmartHRT', es: 'Modos de calefacción, fecha de regreso y semana tipo para SmartHRT', it: 'Modalità di riscaldamento, data di ritorno e settimana tipo per SmartHRT' }; return t[(document.querySelector('home-assistant')?.hass?.language || 'en').split('-')[0]] || t.en; }, documentationURL: 'https://github.com/ebozonne/smartHRT-card2',
    // Proposed by Home Assistant when the mode, the return date or the evening switch is picked for a new card
    getEntitySuggestion: (hass, id) => {
      const e = hass.entities?.[id];
      return e?.platform === 'smarthrt_card' && e.translation_key?.startsWith('house_') ? { config: { type: 'custom:smarthrt-orchestrator-card' } } : null;
    } });
}
})();
