// Validation and normalization for private, encrypted observations.
// This module never sends data anywhere and makes no clinical assessment.
const TYPES = new Set(['lab','medication','symptom','factor','daily_checkin']);
const CHECKIN_VALUES = {
  emotion: new Set(['stabil','ruhig','angespannt','ängstlich','niedergeschlagen','gereizt']),
  energy: new Set(['sehr_gut','gut','mittel','niedrig','sehr_niedrig']),
  sleep: new Set(['erholsam','okay','unruhig','schlecht','kaum']),
  stress: new Set(['niedrig','mittel','hoch','sehr_hoch']),
  symptoms: new Set(['keine','leicht','mittel','stark'])
};

function text(value, label, max=240) {
  const result=String(value??'').trim();
  if (!result) throw new Error(`${label} fehlt.`);
  if (result.length>max) throw new Error(`${label} ist zu lang.`);
  return result;
}
function isoDate(value) {
  const date=new Date(value);
  if (!value || Number.isNaN(date.getTime())) throw new Error('Zeitpunkt ist ungültig.');
  return date.toISOString();
}
function numeric(value) {
  const result=Number(String(value??'').trim().replace(',','.'));
  if (!Number.isFinite(result)) throw new Error('Laborwert muss eine Zahl sein.');
  return result;
}

export function normalizePrivateEntry(entry) {
  const type=text(entry?.type,'Art',32);
  if (!TYPES.has(type)) throw new Error('Unbekannte Beobachtungsart.');
  const normalized={
    id:text(entry?.id||crypto.randomUUID(),'ID',80),
    type,
    label:text(entry?.label,'Bezeichnung',120),
    value:String(entry?.value??'').trim(),
    unit:String(entry?.unit??'').trim().slice(0,40),
    at:isoDate(entry?.at)
  };
  if (type==='lab') {
    normalized.value=String(numeric(entry.value));
    normalized.value_numeric=Number(normalized.value);
    normalized.unit=text(entry.unit,'Einheit',40);
  } else if (type==='daily_checkin') {
    const meta={...entry.meta};
    for (const [key,allowed] of Object.entries(CHECKIN_VALUES)) if (!allowed.has(meta[key])) throw new Error(`Tagescheck: ${key} ist ungültig.`);
    meta.note=String(meta.note??'').trim().slice(0,240);
    normalized.meta=meta;
    normalized.value=text(entry.value||'Tagescheck','Wert',300);
    normalized.unit='Beobachtung';
  } else {
    normalized.value=text(entry.value||'Keine Notiz','Wert',300);
  }
  return normalized;
}

export function normalizePrivateEntries(entries=[]) {
  if (!Array.isArray(entries)) throw new Error('Private Beobachtungen müssen eine Liste sein.');
  return entries.map(normalizePrivateEntry);
}
