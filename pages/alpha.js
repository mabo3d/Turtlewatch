import {exists, save, unlock, exportEncrypted, importEncrypted, storagePersistenceGranted, requestStoragePersistence} from './static/secure_store.js';
import {simulatePrivate} from './static/private_simulator.js';

const $ = id => document.getElementById(id);
const help = {
  overview: [
    'Diese Test-App arbeitet auf diesem Gerät. Nicht alle früheren Module sind enthalten.',
    'Die Alpha enthält nur lokale Funktionen; frühere Servermodule sind nicht verfügbar.',
    'Diese statische Alpha verwendet ausschließlich lokale Funktionen und keine API; nicht portierte Module fehlen.'
  ],
  vault: [
    'Schützen Sie den Speicher mit einem Passwort. Sichern Sie ihn als Datei, bevor Sie ihn löschen.',
    'Der Tresor liegt verschlüsselt auf diesem Gerät. Zum Löschen erst entsperren und vorher eine Sicherung exportieren.',
    'Der IndexedDB-Tresor ist verschlüsselt. Die bestätigte Löschung betrifft diesen Origin-Speicher; ohne Sicherung sind seine Daten verloren.'
  ],
  journal: [
    'Nach dem Entsperren können Sie künstliche Testeinträge speichern.',
    'Testeinträge werden nur im verschlüsselten Gerätespeicher gespeichert und nicht übertragen.',
    'Das Testjournal erweitert den bestehenden Tresordatensatz lokal; es bewertet oder synchronisiert keine Angaben.'
  ],
  simulator: [
    'Die Rechnung ist nur ein Test und keine Empfehlung. Eingaben werden nicht gespeichert.',
    'Das lokale Modell berechnet nominale Testwerte, keine Blutwerte oder Therapieempfehlung. Eingaben bleiben ungespeichert.',
    'Die deterministische nominale Näherung ist nicht klinisch validiert; Eingaben und Resultate sind nur flüchtig.'
  ],
  update: [
    'Suchen Sie bei Internetverbindung nach Updates. Sichern Sie Ihren Tresor vorher.',
    'Ein Update kann bestätigt werden oder nach dem Schließen aller App-Fenster automatisch starten. Sichern Sie vorher Ihren Tresor.',
    'Der Service Worker aktiviert wartende Updates nach Bestätigung oder wenn keine alte App-Seite mehr geöffnet ist; IndexedDB bleibt unberührt.'
  ],
  storage: [
    'Erlauben Sie nach Möglichkeit die dauerhafte Datenspeicherung in Safari.',
    'Mit „Datenspeicherung zulassen“ darf der Browser den lokalen Tresor weniger leicht entfernen.',
    'Die Speicherfreigabe verlangt die Persistenz-API des Browsers; der Tresor bleibt in jedem Fall verschlüsselt.'
  ]
};
let session = null, payload = null, hasVault = null, busy = false, registration = null;
const status = text => { $('status').textContent = text; };

function validPayload(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      (value.journal !== undefined && !Array.isArray(value.journal))) {
    throw new Error('Das Tresorformat wird von dieser Alpha nicht unterstützt. Der vorhandene Tresor bleibt unverändert.');
  }
}

function renderHelp() {
  const level = Number($('language').value) - 1;
  for (const [id, texts] of Object.entries(help)) $('help-' + id).textContent = texts[level];
}
async function updateStorageStatus() {
  const granted = await storagePersistenceGranted();
  if (granted === null) {
    $('allow-storage').disabled = true;
    $('storage-status').textContent = 'Dauerhafte Datenspeicherung wird von diesem Browser nicht unterstützt.';
    return;
  }
  $('allow-storage').disabled = granted;
  $('storage-status').textContent = granted
    ? 'Dauerhafte Datenspeicherung ist erlaubt.'
    : 'Datenspeicherung ist noch nicht dauerhaft erlaubt.';
}

function renderVault() {
  $('vault-status').textContent = session ? 'Tresor entsperrt.' :
    hasVault === null ? 'Tresorstatus nicht verfügbar.' : hasVault ? 'Tresor gesperrt.' : 'Noch kein Tresor vorhanden.';
  $('repeat-label').hidden = hasVault !== false;
  $('password-repeat').required = hasVault === false;
  $('open-vault').disabled = hasVault === null;
  $('lock-vault').disabled = !session;
  $('reset-vault').disabled = !session;
  $('export').disabled = hasVault !== true;
  $('import-form').querySelector('button').disabled = hasVault === null;
  $('journal-form').querySelector('button').disabled = !session;
  $('entries').replaceChildren();
  for (const item of payload?.journal || []) {
    const row = document.createElement('article');
    row.textContent = item && typeof item === 'object'
      ? [item.at, item.type, item.label, item.value, item.unit].filter(Boolean).join(' · ')
      : 'Eintrag in dieser Alpha nicht darstellbar; unverändert erhalten.';
    $('entries').append(row);
  }
}

async function operation(fn) {
  if (busy) return;
  busy = true;
  try { await fn(); } catch (error) { status(error.message || 'Die Aktion ist fehlgeschlagen.'); }
  finally { busy = false; renderVault(); }
}

try {
  const saved = localStorage.getItem('turtlewatch-alpha-language');
  if (['1', '2', '3'].includes(saved)) $('language').value = saved;
} catch { status('Die Sprachstufe konnte nicht aus dem Gerätespeicher geladen werden.'); }
renderHelp();
$('language').onchange = () => {
  renderHelp();
  try { localStorage.setItem('turtlewatch-alpha-language', $('language').value); }
  catch { status('Die Sprachstufe gilt nur bis zum Schließen: Gerätespeicher nicht verfügbar.'); }
};
$('allow-storage').onclick = () => operation(async () => {
  const granted = await requestStoragePersistence();
  await updateStorageStatus();
  status(granted
    ? 'Datenspeicherung auf diesem Gerät zugelassen. Persönliche Daten bleiben verschlüsselt im Tresor.'
    : 'Browser hat die dauerhafte Datenspeicherung nicht zugesichert. Tresor bleibt verschlüsselt nutzbar.');
});

$('vault-form').onsubmit = event => {
  event.preventDefault();
  operation(async () => {
    const password = $('password').value;
    if (hasVault === false && password !== $('password-repeat').value) throw new Error('Die Passwörter stimmen nicht überein.');
    const opened = hasVault ? await unlock(password) : await save({version:1, journal:[], created_at:new Date().toISOString()}, password);
    if (!opened) throw new Error('Der Tresor ist nicht mehr vorhanden. Bitte die App neu laden.');
    validPayload(opened.payload);
    session = opened; payload = opened.payload; hasVault = true;
    $('password').value = ''; $('password-repeat').value = '';
    status('Tresor auf diesem Gerät entsperrt.');
  });
};
$('lock-vault').onclick = () => {
  if (busy) { status('Bitte warten, bis der laufende Speichervorgang abgeschlossen ist.'); return; }
  session = null; payload = null;
  renderVault();
  status('Tresor gesperrt.');
};
$('export').onclick = () => operation(async () => {
  const text = await exportEncrypted();
  const url = URL.createObjectURL(new Blob([text], {type:'application/json'}));
  const link = document.createElement('a');
  link.href = url; link.download = 'turtlewatch-private-v1.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  status('Export gestartet. Prüfen Sie, ob die verschlüsselte Datei sicher abgelegt wurde.');
});
$('reset-vault').onclick = () => operation(async () => {
  if (!session) throw new Error('Bitte zuerst den Tresor entsperren.');
  if (!confirm('Den gesamten Tresor auf diesem Gerät dauerhaft löschen? Zuvor eine verschlüsselte Sicherung exportieren. Andere Geräte bleiben unverändert.')) return;
  await session.clear();
  session = null; payload = null; hasVault = false;
  $('journal-form').reset();
  status('Tresor auf diesem Gerät gelöscht. Programm und andere Geräte bleiben unverändert.');
});
$('import-form').onsubmit = event => {
  event.preventDefault();
  operation(async () => {
    const file = $('import-file').files?.[0];
    if (!file || file.size > 10 * 1024 * 1024) throw new Error('Bitte eine Sicherungsdatei bis 10 MB auswählen.');
    if (!confirm('Der bestehende Tresor auf diesem Gerät wird durch die Sicherung ersetzt. Zuvor den aktuellen Tresor exportieren. Fortfahren?')) return;
    const opened = await importEncrypted(await file.text(), $('import-password').value, validPayload);
    session = opened; payload = opened.payload; hasVault = true;
    $('import-form').reset();
    status('Sicherung geprüft und lokal importiert.');
  });
};
$('journal-form').onsubmit = event => {
  event.preventDefault();
  operation(async () => {
    if (!session) throw new Error('Bitte zuerst den Tresor entsperren.');
    const label = $('entry-label').value.trim();
    if (!label) throw new Error('Bitte eine Bezeichnung eingeben.');
    const entry = {id:crypto.randomUUID(), type:$('entry-type').value, label,
      value:$('entry-value').value.trim(), unit:$('entry-unit').value.trim(),
      at:$('entry-date').value || new Date().toISOString()};
    const next = {...payload, journal:[...(payload.journal || []), entry]};
    await session.save(next);
    payload = next;
    $('journal-form').reset();
    status('Testeintrag verschlüsselt auf diesem Gerät gespeichert.');
  });
};
$('sim-form').onsubmit = event => {
  event.preventDefault();
  try {
    const result = simulatePrivate({t4Dose:$('sim-t4').value, t3Dose:$('sim-t3').value,
      intervalHours:$('sim-interval').value, durationHours:$('sim-duration').value});
    const last = result.points.at(-1);
    $('sim-result').textContent = `${result.points.length} Modellpunkte; am Ende nominal LT4: ${last.t4_nominal}, LT3: ${last.t3_nominal}.\nKeine Blutwertprognose oder Dosierungsempfehlung.`;
  } catch (error) { $('sim-result').textContent = error.message; }
};

function updateState() {
  $('install-update').hidden = !registration?.waiting || !navigator.serviceWorker.controller;
  if (!$('install-update').hidden) $('update-status').textContent = 'Ein Update ist bereit. Vor der Installation den Tresor sichern.';
}
async function registerWorker() {
  if (!('serviceWorker' in navigator)) throw new Error('Offline-Installation wird von diesem Browser nicht unterstützt.');
  registration = await navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'});
  const watch = worker => worker?.addEventListener('statechange', () => {
    if (worker.state === 'redundant') $('update-status').textContent = 'Offline-Vorbereitung oder Update fehlgeschlagen. Bitte die Verbindung prüfen und erneut laden.';
    else updateState();
  });
  registration.addEventListener('updatefound', () => {
    watch(registration.installing);
  });
  watch(registration.installing);
  if (!registration.active) $('update-status').textContent = 'Offline-Programmhülle wird vorbereitet …';
  navigator.serviceWorker.ready.then(() => {
    updateState();
    if ($('install-update').hidden) $('update-status').textContent = 'Offline-Programmhülle gespeichert. Bitte den Offline-Start auf diesem Gerät prüfen.';
  });
  updateState();
}
$('check-update').onclick = async () => {
  try {
    if (!registration) throw new Error('Service Worker ist nicht verfügbar.');
    if (!navigator.onLine) throw new Error('Für die Updateprüfung ist eine Internetverbindung nötig.');
    $('update-status').textContent = 'Updateprüfung läuft …';
    await registration.update();
    updateState();
    if ($('install-update').hidden) $('update-status').textContent = 'Prüfung abgeschlossen. Falls ein Update geladen wird, erscheint es hier anschließend.';
  } catch (error) { $('update-status').textContent = error.message; }
};
$('install-update').onclick = () => {
  if (!registration?.waiting) return;
  if (busy) { $('update-status').textContent = 'Bitte warten, bis der laufende Speichervorgang abgeschlossen ist.'; return; }
  if (!confirm('Update installieren? Ungespeicherte Eingaben gehen verloren. Haben Sie den Tresor gesichert?')) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {once:true});
  registration.waiting.postMessage('SKIP_WAITING');
  $('update-status').textContent = 'Update wird aktiviert …';
};

renderVault();
exists().then(value => { hasVault = value; renderVault(); })
  .catch(error => status('Tresorstatus konnte nicht gelesen werden: ' + error.message));
registerWorker().catch(error => { $('update-status').textContent = 'Offline-Bereitstellung nicht verfügbar: ' + error.message; });
updateStorageStatus().catch(error => { $('allow-storage').disabled = true; $('storage-status').textContent = error.message; });
