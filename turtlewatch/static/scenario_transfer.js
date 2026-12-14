// Convert a saved tablet-splitter scenario into simulator doses.
// The scenario is mathematical only; no clinical recommendation is made.
export function savedScenarioDoses(scenario) {
  const explicit = scenario?.doses_micrograms_per_day || {};
  const number = value => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };
  const doses = {
    t4: number(explicit.t4),
    t3: number(explicit.t3),
  };
  if (Object.values(doses).some(Boolean)) return {doses, warning: ''};

  // Legacy scenarios represented one selected ingredient and one target.
  // Never copy that target into both simulator fields.
  const target = number(scenario?.target);
  const daily = scenario?.period === 'day' ? target : target / 7;
  if (scenario?.ingredient_id === 't4') doses.t4 = daily;
  if (scenario?.ingredient_id === 't3') doses.t3 = daily;
  return {
    doses,
    warning: scenario?.ingredient_id ? '' : 'Szenario enthält keine eindeutige Wirkstoffzuordnung; Dosis wurde nicht übernommen.',
  };
}
