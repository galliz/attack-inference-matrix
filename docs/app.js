const byId = new Map(techniques.map(t => [t.id, t]));
const parents = techniques.filter(t => !t.id.includes("."));
for (const parent of parents) {
  parent.children = techniques.filter(t => t.id.startsWith(parent.id + "."));
}

const get = id => document.getElementById(id);
const view = get("view");
const search = get("search");
const mode = get("mode");
const matching = get("matching");
const selected = new Set();
const expanded = new Set();
let ranked = false;
let analysis;
let scores = new Map();

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

// Match cards by tactic and technique so duplicates move independently.
function positions() {
  const cards = new Map();
  for (const button of view.querySelectorAll("[data-id]")) {
    const row = button.closest(".row");
    const key = (button.closest("section")?.dataset.tactic || "") + button.dataset.id;
    cards.set(key, { row, top: row.getBoundingClientRect().top, id: button.dataset.id });
  }
  return cards;
}

function update(movingId) {
  const before = movingId && !matchMedia("(prefers-reduced-motion: reduce)").matches
    ? positions() : null;
  const exact = mode.value === "exact";
  const partial = isPartial();
  analysis = cooccurrence(selected, exact, partial);
  const { total, full, matches } = analysis;
  scores = new Map(matches.map(match => [match.technique.id, match]));
  if (!matches.length) ranked = false;
  const chips = get("observed");
  chips.replaceChildren();
  for (const id of selected) {
    const t = byId.get(id);
    const usable = (exact ? covered : familyCoverage).has(indexes.get(id));
    const scope = !exact && t.children?.length ? " family" : "";
    const chip = element("button", id + " · " + t.name + scope + (usable ? "" : " (no data)") + " ×");
    chip.dataset.id = id;
    chip.setAttribute("aria-label", "Remove " + id + " " + t.name);
    chips.append(chip);
  }
  get("clear").disabled = !selected.size;
  get("ranked").disabled = !matches.length;
  let status = exact ? "Only explicitly recorded IDs count. Select techniques to compare 6,269 historical reports."
    : "Select techniques to compare reports. Each report counts once per family, even if it mentions several sub-techniques.";
  if (selected.size && !total) {
    const available = [...selected].some(id => (exact ? covered : familyCoverage).has(indexes.get(id)));
    status = available ? "No reports match all selections. Remove a selection or choose Allow partial to broaden the search."
      : "No reports contain " + (selected.size > 1 ? "any of these selections." : "this selection.");
  }
  if (total) {
    status = total.toLocaleString("en-US") + (partial
      ? (total === 1 ? " report shares" : " reports share") + " at least one selection · " +
        full.toLocaleString("en-US") + (full === 1 ? " shares all " : " share all ") + selected.size
      : total === 1 ? " matching report" : " matching reports") +
      " · " + matches.length + " related techniques" + (total < 10 ? " · Small sample" : "");
  }
  get("status").textContent = status;
  render();
  view.scrollTop = 0;
  if (before) {
    const bounds = view.getBoundingClientRect();
    for (const [key, { row, top, id }] of positions()) {
      const start = before.get(key)?.top;
      if (start === undefined || Math.abs(start - top) < 1) continue;
      if (Math.min(start, top) > bounds.bottom || Math.max(start, top) < bounds.top - 100) continue;
      const active = id === movingId;
      row.animate([
        { transform: "translateY(" + (start - top) + "px)", zIndex: active ? 3 : 1 },
        { transform: "translateY(0)", zIndex: active ? 3 : 1 }
      ], { duration: active ? 550 : 440, easing: "cubic-bezier(.22,.72,.22,1)" });
    }
  }
}

const promotionThreshold = 5;

// One selection leaves nothing to match partially.
function isPartial() {
  return matching.value === "partial" && selected.size > 1;
}

function highlight(button, percent) {
  if (percent >= promotionThreshold) {
    button.classList.add(percent >= 30 ? "high" : percent >= 15 ? "medium" : "low");
  }
}

function priority(t) {
  if (selected.has(t.id)) return Infinity;
  const percent = scores.get(t.id)?.percent ?? 0;
  return percent >= promotionThreshold ? percent : 0;
}

function groupPriority(t) {
  return Math.max(priority(t), ...t.children.map(priority));
}

function compare(a, b) {
  return priority(b) - priority(a) || a.name.localeCompare(b.name);
}

function row(t, grouped = false) {
  const wrapper = element("div", undefined, "row");
  const button = element("button", undefined, "technique");
  button.dataset.id = t.id;
  button.setAttribute("aria-pressed", selected.has(t.id));
  const label = element("small", t.id);
  if (scores.has(t.id)) {
    const { count, total, percent } = scores.get(t.id);
    label.append(element("b", formatPercent(percent)));
    button.title = isPartial()
      ? formatPercent(percent) + " weighted by shared selections\n" + count + " of " + total + " overlapping reports"
      : count + " of " + total + " matching reports";
    if (ranked && !search.value.trim()) button.append(element("span", count + " / " + total, "fraction"));
    highlight(button, percent);
  }
  const family = mode.value === "family" && t.children?.length;
  if (family) {
    const match = scores.get(t.id);
    if (match) {
      button.title += " in this family\n" + match.withChildren + " with one or more sub-techniques\n" +
        (match.count - match.withChildren) + " with only the parent ID";
      button.setAttribute("aria-description", button.title);
    } else {
      button.title = "Matches the parent ID or any sub-technique";
    }
    if (t.children.some(c => selected.has(c.id))) button.title += " · Included by selected sub-technique";
  }
  button.append(label, t.name + (family && !grouped ? " (family)" : ""));
  const link = element("a", "?");
  link.href = "https://attack.mitre.org/techniques/" + t.id.replace(".", "/") + "/";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.title = "Open " + t.id + " on MITRE ATT&CK";
  const main = element("div", undefined, "cell");
  main.append(button, link);
  wrapper.append(main);
  if (grouped && t.children.length) {
    const open = expanded.has(t.id);
    const toggle = element("button", t.children.length, "toggle");
    toggle.dataset.parent = t.id;
    toggle.setAttribute("aria-expanded", open);
    toggle.title = t.children.length + " sub-techniques";
    const strongest = t.children.slice().sort(compare)[0];
    if (selected.has(strongest.id)) {
      toggle.classList.add("observed");
      toggle.title += " · Contains a selection";
    } else if (priority(strongest)) {
      const { percent } = scores.get(strongest.id);
      highlight(toggle, percent);
      toggle.title += " · Top match: " + strongest.name + " (" + formatPercent(percent) + ")";
    }
    toggle.setAttribute("aria-label", t.name + ", " + toggle.title);
    wrapper.append(toggle);
  }
  return wrapper;
}

function childRows(parent) {
  const children = element("div", undefined, "children");
  for (const child of parent.children.slice().sort(compare)) children.append(row(child));
  return children;
}

function toggleChildren(id) {
  const open = !expanded.has(id);
  open ? expanded.add(id) : expanded.delete(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const parent = byId.get(id);
  for (const toggle of view.querySelectorAll('[data-parent="' + id + '"]')) {
    toggle.setAttribute("aria-expanded", open);
    const card = toggle.closest(".row");
    let panel = card.nextElementSibling;
    if (!panel?.classList.contains("children")) {
      panel = childRows(parent);
      card.after(panel);
    }
    panel.inert = !open;
    if (reduced) {
      if (!open) panel.remove();
      continue;
    }
    // Retarget from the visible height, even during rapid toggles.
    panel.style.overflow = "hidden";
    const start = panel.slide ? panel.getBoundingClientRect().height : open ? 0 : panel.scrollHeight;
    panel.slide?.cancel();
    const full = panel.scrollHeight;
    const end = open ? full : 0;
    panel.slide = panel.animate([
      { height: start + "px", opacity: start / full },
      { height: end + "px", opacity: open ? 1 : 0 }
    ], {
      duration: (open ? 440 : 230) * Math.abs(end - start) / full,
      easing: open ? "cubic-bezier(.22,.72,.22,1)" : "cubic-bezier(.3,.6,.35,1)"
    });
    panel.slide.onfinish = () => {
      panel.slide = null;
      panel.style.overflow = "";
      if (panel.inert) panel.remove();
    };
  }
}

function render() {
  const query = search.value.trim().toLowerCase();
  get("matrix").setAttribute("aria-pressed", !ranked && !query);
  get("ranked").setAttribute("aria-pressed", ranked && !query);
  const content = document.createDocumentFragment();
  view.className = query ? "search" : ranked ? "ranked" : "matrix";
  if (query) {
    const matches = techniques.filter(t => (t.id + " " + t.name).toLowerCase().includes(query));
    for (const t of matches.sort(compare)) content.append(row(t));
    if (!matches.length) content.append(element("p", "No matching techniques."));
  } else if (ranked) {
    for (const { technique } of analysis.matches) content.append(row(technique));
  } else {
    const sorted = parents.slice().sort((a, b) => groupPriority(b) - groupPriority(a) || compare(a, b));
    for (const [id, name] of tactics) {
      const column = element("section");
      column.dataset.tactic = id;
      const heading = element("a", name);
      heading.prepend(element("small", "TA" + id));
      heading.href = "https://attack.mitre.org/tactics/TA" + id + "/";
      heading.target = "_blank";
      heading.rel = "noopener noreferrer";
      const group = sorted.filter(t => t.tactics.includes(name));
      heading.append(element("span", group.length));
      column.append(heading);
      for (const t of group) {
        column.append(row(t, true));
        if (expanded.has(t.id)) column.append(childRows(t));
      }
      content.append(column);
    }
  }
  view.replaceChildren(content);
  document.querySelector(".bar strong").textContent = query ? "Search results" : ranked ? "Historical co-occurrence" : "Enterprise matrix";
  document.querySelector(".bar span").textContent = query ? view.querySelectorAll(".row").length + " found" :
    ranked ? (isPartial() ? "Weighted % · Reports with this technique / reports sharing a selection"
      : "Reports with this technique / all matching reports") : "15 tactics · 706 techniques and sub-techniques";
}

document.querySelector("main").addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const { id, parent } = button.dataset;
  if (button.dataset.direction) {
    view.scrollBy({
      left: Number(button.dataset.direction) * view.clientWidth * .85,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    });
    return;
  }
  if (parent) {
    toggleChildren(parent);
    return;
  }
  const searching = !!search.value;
  search.value = "";
  if (id) {
    selected.has(id) ? selected.delete(id) : selected.add(id);
  } else if (button.id === "clear") {
    selected.clear();
    expanded.clear();
  } else {
    ranked = button.id === "ranked";
  }
  update(searching ? null : id);
  if (!id || searching) view.scrollLeft = 0;
  if (searching) search.focus();
  else if (id) (get("observed").querySelector('[data-id="' + id + '"]') || search).focus({ preventScroll: true });
});

mode.addEventListener("change", () => update());
matching.addEventListener("change", () => update());
search.addEventListener("input", () => {
  render();
  view.scrollTo(0, 0);
});
update();

