# BloodBudget

A mobile-friendly, local-first expense tracker and a learning project for the [Blood programming language](https://blood-lang.org/).

> **Experimental:** this is not financial software. Use fictional/test amounts until you have reviewed the code and backup process. The repository is public, so never commit personal financial records or secrets.

## Open the app

The web interface is a static browser app designed for Vercel. It has no account, backend, or cloud sync. Expenses and the monthly budget are saved in the browser's local storage on the device where they were entered.

## Features

- Add, edit, and delete expenses.
- Categorise spending across food, transport, shopping, bills, health, home, education, entertainment, and other.
- Monthly spending, today's total, and daily average.
- Monthly category breakdown and a configurable monthly budget.
- Search transactions and filter by category, month, last 7 days, last 30 days, or all time.
- Export a CSV and download/restore a JSON backup.
- Responsive phone and desktop layout, plus an offline app shell.

## Run locally

This app has no build step or third-party runtime dependencies. Serve the repository root with any static server, for example:

```sh
python3 -m http.server 8080
```

Then open http://localhost:8080.

Run the JavaScript core tests with:

```sh
npm test
```

## Deploy on Vercel

Import `jnrprince773-glitch/BloodBudget` as a static/Other project. There is no build command; use the repository root as the output directory. Git-connected Vercel projects can deploy new commits automatically.

## Data and privacy

- Local storage is specific to this browser profile and device. Clearing browser data can erase expenses.
- CSV export is for spreadsheets; JSON backup can be restored on this or another browser.
- Backups contain your transaction details. Store them privately.
- No server receives your expenses in this version.

## Blood language experiment

`main.blood` is the small Blood-language core experiment. The visible web application currently uses a tested JavaScript core in `core.js`; it is **not yet wired to compiled Blood/WebAssembly**. Keep these layers distinct until a Blood toolchain is available and a WASM/API integration is compiled and tested. Blood is pre-alpha, so pin the compiler version for reproducible work.

When Blood is available, run `blood test`, `blood check`, and `blood lint` before extending the Blood implementation. Do not report those checks as passing until they have actually run.
