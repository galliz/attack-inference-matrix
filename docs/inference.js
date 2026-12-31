// Each report contains one entry per explicit ID, regardless of frequency.
const indexes = new Map(techniques.map((t, i) => [t.id, i]));
const parentIndex = techniques.map(t => indexes.get(t.id.split(".")[0]));
// Adding the parent to a set counts it once even if several children and
// the explicit parent occur together. Child IDs remain distinct.
const families = reports.map(row => [...new Set([...row, ...row.map(i => parentIndex[i])])]);
const covered = new Set(reports.flat());
const familyCoverage = new Set(families.flat());

// By default a report must contain every selection. With partial matching, a
// report needs only one, and weighs the cube of the number it shares: 3 shared
// selections count 27 times as much as 1. Percentages are then weighted shares.
// Counts always stay plain report counts. One selection gives equal results.
function cooccurrence(selected, exact = false, partial = false) {
  const required = [...selected].map(id => indexes.get(id));
  const counts = new Uint32Array(techniques.length);
  const weights = new Float64Array(techniques.length);
  const withChildren = new Uint32Array(techniques.length);
  if (!required.length) return { total: 0, full: 0, matches: [] };
  const source = exact ? reports : families;
  let total = 0;
  let full = 0;
  let totalWeight = 0;
  const seen = new Set();
  for (const report of source) {
    const shared = required.filter(i => report.includes(i)).length;
    const complete = shared === required.length;
    if (partial ? !shared : !complete) continue;
    const weight = partial ? shared ** 3 : 1;
    total++;
    if (complete) full++;
    totalWeight += weight;
    seen.clear();
    for (const i of report) {
      counts[i]++;
      weights[i] += weight;
      if (!exact && parentIndex[i] !== i) seen.add(parentIndex[i]);
    }
    // Several siblings can occur in the same report.
    for (const parent of seen) withChildren[parent]++;
  }
  // A selected child guarantees its family. Don't suggest that as a discovery.
  const implied = new Set(exact ? required : required.map(i => parentIndex[i]));
  const matches = [];
  counts.forEach((count, i) => {
    const technique = techniques[i];
    if (count && !selected.has(technique.id) && !implied.has(i)) {
      matches.push({ technique, count, total, percent: 100 * weights[i] / totalWeight, withChildren: withChildren[i] });
    }
  });
  matches.sort((a, b) => b.percent - a.percent || a.technique.name.localeCompare(b.technique.name));
  return { total, full, matches };
}

function formatPercent(value) {
  const rounded = Math.round(value);
  if (rounded === 0 && value > 0) return "<1%";
  if (rounded === 100 && value < 100) return ">99%";
  return rounded + "%";
}
