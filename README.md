# SpendWise – Intelligent Expense Tracker

A beginner-friendly, deterministic expense tracker built with HTML, CSS and JavaScript.

## Run it in VS Code

1. Download and extract `SpendWise-VSCode-Starter.zip`.
2. Open the extracted `SpendWise` folder in VS Code.
3. Open `index.html` in your browser.
   - Recommended: install the **Live Server** extension in VS Code.
   - Right-click `index.html` and choose **Open with Live Server**.
4. Add transactions and set your monthly budget.

No backend, database installation, API key or internet connection is required for the app logic. The Google Fonts import is optional; the page will use fallback fonts if offline.

## Project structure

```text
SpendWise/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── app.js
└── README.md
```

## Features included

- Dashboard with current-month income, expenses and balance
- Add income and expense transactions
- Categories and transaction dates
- Editable monthly income setting
- Monthly budget setting and progress ring
- Deterministic budget alerts at 80% and 100%
- Reminder when only 10% of the monthly budget remains
- Browser notification with in-app toast fallback at the 10% remaining threshold, reset each month
- Spending breakdown by category
- Search, filter and delete transactions
- Browser storage using `localStorage`
- Clear-all reset for transactions and monthly settings

## Important notes

- Data is stored only in the browser where you use the app. It is not synced across devices.
- This is an educational starter project, not a banking or financial-advice product.
- The sample app does not connect to bank accounts or process payments.
- The app uses a small random suffix only to keep transaction IDs unique. It does not affect any budget alert or spending decision.

## Suggested next improvements

1. Add edit-transaction functionality.
2. Add monthly history and comparison.
3. Add CSV export.
4. Add a login system and database after learning backend development.
