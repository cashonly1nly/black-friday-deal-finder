// main.js — router and filter state for the deal finder.
// Hash routes: "#/" the list, "#/deal/<id>" one deal, "#/method" the method
// page, anything else a Not found page. views.js builds the markup; this
// file decides which page to show and keeps the list filters in sync.

import { deals } from "./data.js";
import {
  detailPageHtml,
  gridHtml,
  listPageHtml,
  methodPageHtml,
  notFoundPageHtml,
  pctOff,
  dollarsSaved,
  statsHtml,
  statusHtml,
} from "./views.js";

const app = document.getElementById("app");

const TITLES = {
  list: "Black Friday Deal Finder — real deals, checked today",
  method: "How deals were checked | Black Friday Deal Finder",
  missing: "Not found | Black Friday Deal Finder",
};

const state = {
  q: "",
  cat: "",
  store: "",
  disc: 0,
  sort: "off",
  record: false,
};

/* ---------- filtering and sorting ---------- */

function visibleDeals() {
  const needle = state.q.trim().toLowerCase();
  const kept = deals.filter((deal) => {
    if (needle) {
      const haystack = `${deal.title} ${deal.store} ${deal.category}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    if (state.cat && deal.category !== state.cat) return false;
    if (state.store && deal.store !== state.store) return false;
    if (state.disc && pctOff(deal) < state.disc) return false;
    if (state.record && !deal.recordLow) return false;
    return true;
  });
  const byDiscount = (a, b) => pctOff(b) - pctOff(a) || dollarsSaved(b) - dollarsSaved(a);
  switch (state.sort) {
    case "saved":
      return kept.sort((a, b) => dollarsSaved(b) - dollarsSaved(a) || pctOff(b) - pctOff(a));
    case "low":
      return kept.sort((a, b) => a.price - b.price || byDiscount(a, b));
    case "high":
      return kept.sort((a, b) => b.price - a.price || byDiscount(a, b));
    default:
      return kept.sort(byDiscount);
  }
}

/* ---------- rendering ---------- */

function markReady() {
  window.__shotReady = true;
}

function paint(html, title) {
  window.__shotReady = false;
  app.innerHTML = html;
  document.title = title;
  window.scrollTo(0, 0);
  markReady();
}

function renderList() {
  paint(listPageHtml(state, visibleDeals()), TITLES.list);
  wireFilters();
}

/** Filters only refresh the numbers and the cards, not the whole page. */
function refreshList() {
  const shown = visibleDeals();
  const stats = app.querySelector(".stats");
  if (stats) stats.outerHTML = statsHtml(shown);
  const status = app.querySelector(".status-line");
  if (status) status.outerHTML = statusHtml(shown);
  const grid = app.querySelector("#grid");
  if (grid) grid.outerHTML = gridHtml(shown);
}

function wireFilters() {
  const search = document.getElementById("q");
  const category = document.getElementById("cat");
  const store = document.getElementById("store");
  const discount = document.getElementById("disc");
  const sort = document.getElementById("sort");
  const record = document.getElementById("record");
  if (!search) return;
  search.addEventListener("input", () => {
    state.q = search.value;
    refreshList();
  });
  category.addEventListener("change", () => {
    state.cat = category.value;
    refreshList();
  });
  store.addEventListener("change", () => {
    state.store = store.value;
    refreshList();
  });
  discount.addEventListener("change", () => {
    state.disc = Number(discount.value);
    refreshList();
  });
  sort.addEventListener("change", () => {
    state.sort = sort.value;
    refreshList();
  });
  record.addEventListener("change", () => {
    state.record = record.checked;
    refreshList();
  });
}

/* ---------- routing ---------- */

function route() {
  const hash = window.location.hash || "#/";
  const path = hash.slice(1);
  if (path === "/" || path === "") {
    renderList();
    return;
  }
  if (path === "/method") {
    paint(methodPageHtml(), TITLES.method);
    return;
  }
  const dealMatch = path.match(/^\/deal\/([a-z0-9-]+)$/);
  if (dealMatch) {
    const deal = deals.find((d) => d.id === dealMatch[1]);
    if (deal) {
      paint(detailPageHtml(deal), `${deal.title} | Black Friday Deal Finder`);
      return;
    }
  }
  paint(notFoundPageHtml(), TITLES.missing);
}

window.addEventListener("hashchange", route);
route();
