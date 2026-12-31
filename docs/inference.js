// Each report contains one entry per explicit ID, regardless of frequency.
const indexes = new Map(techniques.map((t, i) => [t.id, i]));
const parentIndex = techniques.map(t => indexes.get(t.id.split(".")[0]));
// Adding the parent to a set counts it once even if several children and
// the explicit parent occur together. Child IDs remain distinct.
const families = reports.map(row => [...new Set([...row, ...row.map(i => parentIndex[i])])]);
const covered = new Set(reports.flat());
const familyCoverage = new Set(families.flat());

function cooccurrence(selected, exact = false) {
  const required = [...selected].map(id => indexes.get(id));
  const counts = new Uint32Array(techniques.length);
  const withChildren = new Uint32Array(techniques.length);
  if (!required.length) return { total: 0, matches: [] };
  const source = exact ? reports : families;
  let total = 0;
  const seen = new Set();
  for (const report of source) {
    if (!required.every(i => report.includes(i))) continue;
    total++;
    seen.clear();
    for (const i of report) {
      counts[i]++;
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
      matches.push({ technique, count, total, percent: 100 * count / total, withChildren: withChildren[i] });
    }
  });
  matches.sort((a, b) => b.count - a.count || a.technique.name.localeCompare(b.technique.name));
  return { total, matches };
}

function formatPercent(value) {
  const rounded = Math.round(value);
  if (rounded === 0 && value > 0) return "<1%";
  if (rounded === 100 && value < 100) return ">99%";
  return rounded + "%";
}
