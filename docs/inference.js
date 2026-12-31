// Each report contains one entry per explicit ID, regardless of frequency.
const indexes = new Map(techniques.map((t, i) => [t.id, i]));
const parentIndex = techniques.map(t => indexes.get(t.id.split(".")[0]));
// Adding the parent to a set counts it once even if several children and
// the explicit parent occur together. Child IDs remain distinct.
const families = reports.map(row => [...new Set([...row, ...row.map(i => parentIndex[i])])]);
const covered = new Set(families.flat());

// A report needs only one selection to count, and weighs the cube of the number
// it shares: 3 shared selections count 27 times as much as 1. Percentages are
// weighted shares. Counts stay plain report counts.
function cooccurrence(selected) {
  const observed = [...selected].map(id => indexes.get(id));
  const counts = new Uint32Array(techniques.length);
  const weights = new Float64Array(techniques.length);
  let total = 0;
  let full = 0;
  let totalWeight = 0;
  for (const report of families) {
    const shared = observed.filter(i => report.includes(i)).length;
    if (!shared) continue;
    const weight = shared ** 3;
    total++;
    if (shared === observed.length) full++;
    totalWeight += weight;
    for (const i of report) {
      counts[i]++;
      weights[i] += weight;
    }
  }
  // A selected child guarantees its parent. Don't suggest that as a discovery.
  const implied = new Set(observed.map(i => parentIndex[i]));
  const matches = [];
  counts.forEach((count, i) => {
    const technique = techniques[i];
    if (count && !selected.has(technique.id) && !implied.has(i)) {
      matches.push({ technique, count, percent: 100 * weights[i] / totalWeight });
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
