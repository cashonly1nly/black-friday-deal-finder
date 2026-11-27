// views.js — every page of the deal finder as HTML strings.
// Pure functions: they take deals and a filter state and return markup.
// main.js owns the router, the state and the DOM; nothing here touches it.

import { CHECKED_AT, categories, deals, stores } from "./data.js";

/* ---------- small formatting helpers ---------- */

export function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function money(amount) {
  const n = Number(amount);
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}

/** Whole-percent discount, rounded: 49.5% reads as 50% off. */
export function pctOff(deal) {
  return Math.round(((deal.was - deal.price) / deal.was) * 100);
}

export function dollarsSaved(deal) {
  return deal.was - deal.price;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** "2026-11-27T11:30:00Z" -> "Nov 27, 2026, 11:30 AM UTC" */
export function formatChecked(iso) {
  const d = new Date(iso);
  const month = MONTHS[d.getUTCMonth()];
  const day = d.getUTCDate();
  const year = d.getUTCFullYear();
  let hour = d.getUTCHours();
  const minute = String(d.getUTCMinutes()).padStart(2, "0");
  const meridiem = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${month} ${day}, ${year}, ${hour}:${minute} ${meridiem} UTC`;
}

/** "Nov 30" -> "Nov 30, 2026"; null ends mean the deal runs while stock lasts. */
export function formatEnds(ends) {
  return ends ? `${ends}, 2026` : "While stocks last";
}

/* ---------- verdicts ---------- */

const VERDICTS = [
  {
    min: 40,
    key: "real",
    label: "Real deal",
    reason: (pct) => `${pct}% off is a deep, genuine cut — the kind Black Friday is for.`,
  },
  {
    min: 25,
    key: "solid",
    label: "Solid deal",
    reason: (pct) => `${pct}% off is a real saving on a current product.`,
  },
  {
    min: 15,
    key: "modest",
    label: "Modest cut",
    reason: (pct) => `${pct}% off is a small saving — worth it only if you already wanted it.`,
  },
  {
    min: 0,
    key: "weak",
    label: "Weak — verify",
    reason: (pct) => `Only ${pct}% off — check the price history before you buy.`,
  },
];

export function verdictFor(deal) {
  const pct = pctOff(deal);
  const found = VERDICTS.find((v) => pct >= v.min);
  return { pct, ...found, reason: found.reason(pct) };
}

/* ---------- tiles ---------- */

/** Two-letter initials, ignoring a leading The / A / An. */
export function initialsFor(title) {
  const stripped = title.replace(/^(the|a|an)\s+/i, "");
  return stripped.replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase();
}

export function tileClassFor(category) {
  return `tile-${category.toLowerCase()}`;
}

function tileHtml(deal, big) {
  const cls = big ? `tile tile-big ${tileClassFor(deal.category)}` : `tile ${tileClassFor(deal.category)}`;
  return `<div class="${cls}" aria-hidden="true">${initialsFor(deal.title)}</div>`;
}

/* ---------- badges ---------- */

function badgesHtml(deal) {
  const verdict = verdictFor(deal);
  const record = deal.recordLow
    ? `<span class="badge badge-record">Record low</span>`
    : "";
  return `<span class="badge badge-${verdict.key}">${verdict.label}</span>${record}`;
}

/* ---------- deal cards ---------- */

export function cardHtml(deal) {
  const pct = pctOff(deal);
  return `<article class="card">
  <a class="card-link" href="#/deal/${deal.id}">
    ${tileHtml(deal, false)}
    <div class="card-body">
      <h2 class="card-title">${escapeHtml(deal.title)}</h2>
      <p class="card-meta">${escapeHtml(deal.store)} · ${escapeHtml(deal.category)}</p>
      <p class="price-line">
        <span class="price-now">${money(deal.price)}</span>
        <span class="price-was">${money(deal.was)}</span>
        <span class="price-off">-${pct}%</span>
      </p>
      <p class="badges">${badgesHtml(deal)}</p>
      <p class="card-meta">Checked ${formatChecked(deal.checked)}</p>
    </div>
  </a>
  <a class="store-btn" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">View at ${escapeHtml(deal.store)}</a>
</article>`;
}

function optionsHtml(values, selected, allLabel) {
  const all = `<option value=""${selected === "" ? " selected" : ""}>${allLabel}</option>`;
  const rest = values
    .map((v) => `<option value="${escapeHtml(v)}"${v === selected ? " selected" : ""}>${escapeHtml(v)}</option>`)
    .join("\n      ");
  return `${all}\n      ${rest}`;
}

/* ---------- stats, status, grid ---------- */

/** Totals over the deals currently shown. Safe on an empty list. */
export function statsHtml(shown) {
  const count = shown.length;
  if (count === 0) {
    return `<section class="stats" aria-label="Deal statistics">
  <div class="stat"><div class="stat-value">0</div><div class="stat-label">deals checked</div></div>
  <div class="stat"><div class="stat-value">0%</div><div class="stat-label">average discount</div></div>
  <div class="stat"><div class="stat-value">$0</div><div class="stat-label">total savings, one of each</div></div>
  <div class="stat"><div class="stat-value">0</div><div class="stat-label">at record-low prices</div></div>
  <div class="stat"><div class="stat-value">—</div><div class="stat-label">biggest cut</div></div>
</section>`;
  }
  const pcts = shown.map(pctOff);
  const average = Math.round(pcts.reduce((a, b) => a + b, 0) / count);
  const totalSaved = shown.reduce((sum, d) => sum + dollarsSaved(d), 0);
  const recordLows = shown.filter((d) => d.recordLow).length;
  const biggest = shown.reduce((best, d) => (pctOff(d) > pctOff(best) ? d : best), shown[0]);
  return `<section class="stats" aria-label="Deal statistics">
  <div class="stat"><div class="stat-value">${count}</div><div class="stat-label">deals checked</div></div>
  <div class="stat"><div class="stat-value">${average}%</div><div class="stat-label">average discount</div></div>
  <div class="stat"><div class="stat-value">${money(Math.round(totalSaved))}</div><div class="stat-label">total savings, one of each</div></div>
  <div class="stat"><div class="stat-value">${recordLows}</div><div class="stat-label">at record-low prices</div></div>
  <div class="stat"><div class="stat-value">-${pctOff(biggest)}% ${escapeHtml(biggest.title)}</div><div class="stat-label">biggest cut</div></div>
</section>`;
}

export function statusHtml(shown) {
  return `<p class="status-line">Showing ${shown.length} of ${deals.length} deals</p>`;
}

export function gridHtml(shown) {
  if (shown.length === 0) {
    return `<div class="grid" id="grid"><div class="empty">
  <p><strong>No deal matches those filters.</strong></p>
  <p>Clear the search or widen the discount to see more deals.</p>
</div></div>`;
  }
  return `<div class="grid" id="grid">\n${shown.map(cardHtml).join("\n")}\n</div>`;
}

/* ---------- list page ---------- */

export function listPageHtml(state, shown) {
  const disc = String(state.disc);
  return `<h1>Black Friday &amp; Cyber Monday deals, checked today</h1>
<p class="lede">Every deal here was found and price-checked by an agent on Friday, November 27, 2026 — Black Friday itself — against the retailer's own listing or a deals roundup. Each card shows the sale price, the usual price, the time it was checked and a verdict on whether the discount is real. Nothing here is a placeholder.</p>
${statsHtml(shown)}
<form class="filters" id="filters" action="#/" onsubmit="return false">
  <div class="search-field">
    <label for="q">Search</label>
    <input type="search" id="q" name="q" value="${escapeHtml(state.q)}" placeholder="Try AirPods, OLED or LEGO" autocomplete="off">
  </div>
  <div>
    <label for="cat">Category</label>
    <select id="cat" name="cat">
      ${optionsHtml(categories, state.cat, "All categories")}
    </select>
  </div>
  <div>
    <label for="store">Store</label>
    <select id="store" name="store">
      ${optionsHtml(stores, state.store, "All stores")}
    </select>
  </div>
  <div>
    <label for="disc">Discount</label>
    <select id="disc" name="disc">
      <option value="0"${disc === "0" ? " selected" : ""}>Any discount</option>
      <option value="25"${disc === "25" ? " selected" : ""}>25% off or more</option>
      <option value="40"${disc === "40" ? " selected" : ""}>40% off or more</option>
      <option value="50"${disc === "50" ? " selected" : ""}>50% off or more</option>
    </select>
  </div>
  <div>
    <label for="sort">Sort</label>
    <select id="sort" name="sort">
      <option value="off"${state.sort === "off" ? " selected" : ""}>Biggest discount</option>
      <option value="saved"${state.sort === "saved" ? " selected" : ""}>Most dollars saved</option>
      <option value="low"${state.sort === "low" ? " selected" : ""}>Price: low to high</option>
      <option value="high"${state.sort === "high" ? " selected" : ""}>Price: high to low</option>
    </select>
  </div>
  <label class="record-only"><input type="checkbox" id="record" name="record"${state.record ? " checked" : ""}> Record lows only</label>
</form>
${statusHtml(shown)}
${gridHtml(shown)}
<section class="how">
  <h2>How to tell a real deal</h2>
  <p>Every discount here is scored from the percent off alone, so the verdict never depends on how a store words its sale:</p>
  <ul>
    <li><strong>Real deal</strong> — 40% or more off. A deep cut, the kind Black Friday is for.</li>
    <li><strong>Solid deal</strong> — 25–39% off. A genuine saving on a current product.</li>
    <li><strong>Modest cut</strong> — 15–24% off. Buy only if you already wanted it.</li>
    <li><strong>Weak — verify</strong> — under 15% off. Check the price history first.</li>
    <li><strong>Record low</strong> — a source confirmed this is the lowest price it has seen.</li>
  </ul>
  <p>Two honest notes: for two deals the "usual" price is the 90-day average, not the list price — the deal page says so. And the only console with a real price cut this year is the Nintendo Switch 2 bundle: Sony and Microsoft cut accessories, not consoles.</p>
  <p><a href="#/method">How every deal was checked →</a></p>
</section>`;
}

/* ---------- deal page ---------- */

export function relatedDeals(deal, limit = 3) {
  return deals
    .filter((d) => d.category === deal.category && d.id !== deal.id)
    .sort((a, b) => pctOff(b) - pctOff(a) || dollarsSaved(b) - dollarsSaved(a))
    .slice(0, limit);
}

export function detailPageHtml(deal) {
  const verdict = verdictFor(deal);
  const pct = verdict.pct;
  const note = deal.note
    ? `<div class="note-box"><p>${escapeHtml(deal.note)}</p></div>`
    : "";
  const related = relatedDeals(deal);
  const relatedBlock = related.length
    ? `<section class="related">
  <h2>More ${escapeHtml(deal.category)} deals</h2>
  <div class="grid">
${related.map(cardHtml).join("\n")}
  </div>
</section>`
    : "";
  return `<article class="detail">
  <a class="back-link" href="#/">← All deals</a>
  ${tileHtml(deal, true)}
  <h1>${escapeHtml(deal.title)}</h1>
  <p class="badges">${badgesHtml(deal)}</p>
  <p class="price-line">
    <span class="price-now">${money(deal.price)}</span>
    <span class="price-was">${money(deal.was)}</span>
    <span class="price-off">-${pct}%</span>
    <span class="price-save">· save ${money(dollarsSaved(deal))}</span>
  </p>
  <p class="verdict-line">${escapeHtml(verdict.reason)}</p>
  ${note}
  <dl class="facts">
    <div><dt>Store</dt><dd>${escapeHtml(deal.store)}</dd></div>
    <div><dt>Category</dt><dd>${escapeHtml(deal.category)}</dd></div>
    <div><dt>Sale price</dt><dd>${money(deal.price)}</dd></div>
    <div><dt>Usual price</dt><dd>${money(deal.was)}</dd></div>
    <div><dt>Price checked</dt><dd>${formatChecked(deal.checked)}</dd></div>
    <div><dt>Sale ends</dt><dd>${escapeHtml(formatEnds(deal.ends))}</dd></div>
    <div><dt>Where it was read</dt><dd>${escapeHtml(deal.source)}</dd></div>
  </dl>
  <a class="store-btn" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">View it at ${escapeHtml(deal.store)}</a>
  <p class="fine-print">Prices move during Black Friday week — the store page is the final word. This page earns nothing from the link.</p>
  ${relatedBlock}
</article>`;
}

/* ---------- method page ---------- */

export function methodPageHtml() {
  return `<article class="method">
  <h1>How every deal was checked</h1>
  <p class="lede">This is a static page: every deal lives in its own file, the page makes no network request, and the checking happened before the page was built, on Black Friday, November 27, 2026.</p>
  <h2>What was checked</h2>
  <ol>
    <li><strong>Found.</strong> Searched the web for live Black Friday and Cyber Monday offers at Amazon, Best Buy, Walmart, Target and Kate Spade Outlet, and read retailer listings and deal roundups.</li>
    <li><strong>Verified.</strong> Kept only deals where a store or deals source showed the product, the store, the sale price and the usual price. Anything with a price no source showed was dropped.</li>
    <li><strong>Scored.</strong> The verdict comes from the discount alone: 40% or more is a real deal, 25–39% solid, 15–24% modest, under 15% weak. Record low only where a source confirmed it.</li>
    <li><strong>Linked.</strong> Each deal links to the product's search page at its store.</li>
  </ol>
  <h2>What this page does not do</h2>
  <ul>
    <li>It does not copy any store's brand, text or images.</li>
    <li>It does not track, set cookies, or load anything from another site — it works offline.</li>
    <li>It does not update prices live. Prices were checked 11:30 UTC, November 27, 2026; deals can sell out or change before Cyber Monday ends November 30.</li>
  </ul>
  <h2>Sale dates</h2>
  <ul>
    <li><strong>Amazon</strong> — Black Friday Week, November 19–30.</li>
    <li><strong>Best Buy</strong> — Black Friday Sale, November 19–28.</li>
    <li><strong>Walmart</strong> — Black Friday Deals, November 23–29; Cyber Monday, November 30–December 2.</li>
    <li><strong>Target</strong> — November 22–29.</li>
    <li><strong>Cyber Monday</strong> — Monday, November 30, 2026.</li>
  </ul>
  <p>All 42 deals were checked ${formatChecked(CHECKED_AT)}.</p>
</article>`;
}

/* ---------- not found ---------- */

export function notFoundPageHtml() {
  return `<article class="not-found">
  <h1>Not found</h1>
  <p>That page does not exist on this site.</p>
  <p><a href="#/">Back to all deals →</a></p>
</article>`;
}
