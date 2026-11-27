# black-friday-deal-finder

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/cashonly1nly/black-friday-deal-finder/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/cashonly1nly/black-friday-deal-finder/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

A Black Friday and Cyber Monday deal finder with 42 real deals, each found and price-checked by an AI agent on Black Friday itself, November 27, 2026. Every deal shows its product, store, store link, sale price, usual price and the time it was checked — plus a verdict on whether the discount is really a deal. Searchable and filterable by category, store and discount, with record-low badges, per-deal pages, and a page explaining exactly how each deal was checked. A static site: it runs from its own files with no network request, on desktop and on a phone.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. Or open `app/index.html` directly from any static file server. `main.ts` (Node 22) copies `app/` and `screenshots/` to the output directory and writes `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How it works

- `app/data.js` — the 42 deals: product, store, category, sale price, usual price, store link, check time, where the price was read, and any verified context. Prices were read from retailer listings and the deal roundups that report them (TradingView / Benzinga, CNN Underscored, The Gadgeteer, 2ndShift, PopSci, Yahoo Shopping and others) on November 27, 2026. Nothing is invented: no product, store, price or link appears that no store or deals source showed.
- `app/views.js` + `app/main.js` — the list (search, category / store / discount filters, sort, record-lows-only), a page per deal with its verdict and related deals, and a methodology page. No network, no cookies.
- The verdict comes from the discount alone: 40%+ is a **Real deal**, 25–39% **Solid deal**, 15–24% **Modest cut**, under 15% **Weak — verify**. **Record low** is added only where a source confirmed it.
- `screenshots/` — real renders of the site's own code, including a phone-size view.
- `vendor/makefun-frontend.ts` — copied from the make.fun kit, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zetian-qin&utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
