# Pennywise — Income & Expense Tracker

A responsive, browser-based personal finance tracker built strictly with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)**. Record income and expenses, edit or delete entries, visualize category breakdowns, and keep your data across sessions with `localStorage`.

## Live Demo

- **GitHub Pages:** [https://hrithikarajesh-09.github.io/PennyWise/](https://hrithikarajesh-09.github.io/PennyWise/)

## Features

### Core Features
- **Add, Edit & Delete Transactions:** Modal form with description, amount (INR), type (`Income` / `Expense`), category, and date.
- **Instant Summary Cards:** Live calculation of **Total Balance**, **Total Income**, and **Total Expenses** with entry counts.
- **Search & Filters:** Filter transactions by type (`All`, `Income`, `Expenses`), category dropdown, and live text search.
- **Form Validation & Empty State:** Inline validation messages for missing or non-positive values, plus friendly empty and no-results states.
- **Browser Persistence (`localStorage`):** Transactions, theme preference, and selected target currency are saved locally.

### Bonus Features
- **Dark / Light Mode Toggle:** Persistent theme switching with accessible `aria-pressed` states.
- **Category Breakdown Visualization:** Interactive toggle between **Expenses** and **Income** category bar charts.
- **CSV Export:** Download all transactions as a formatted `.csv` file.
- **Live Currency Conversion:** Uses `fetch` and `async/await` with the [Frankfurter API](https://www.frankfurter.app/) to convert your INR balance into `USD`, `EUR`, `GBP`, `JPY`, or `AUD` (with offline fallback).

## Screenshots

### Desktop View (Light Mode)
![Pennywise Desktop Light Mode](screenshots/desktop-light.png)

### Desktop View (Dark Mode)
![Pennywise Desktop Dark Mode](screenshots/desktop-dark.png)

### Add / Edit Transaction Modal
![Pennywise Add Transaction Modal](screenshots/add-modal.png)

### Mobile Responsive View
![Pennywise Mobile View](screenshots/mobile-view.png)

## Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/hrithikarajesh-09/PennyWise.git
   ```
2. Open `index.html` directly in your browser (or use the **Live Server** extension in your IDE).

## Tech Stack & ES6+ Concepts

- **HTML5:** Semantic landmarks (`aside`, `main`, `header`, `section`, `footer`, `dialog`, `form`), explicit `<label>` bindings, `aria-live` updates, and `alt` text on logo images.
- **CSS3:** Custom properties, Flexbox & CSS Grid, light/dark themes, `:focus-visible` accessibility rings, and responsive breakpoints (`1050px`, `760px`, `540px`).
- **JavaScript (ES6+):** Arrow functions, `const`/`let`, template literals, destructuring, spread syntax, `map`/`filter`/`reduce`/`find`, `Intl.NumberFormat`, `localStorage`, and `async/await` with `fetch`.

## AI Assistance Disclosure

AI assistance was used during development to:
- Un-minify and format the HTML, CSS, and JavaScript files for readability and viva preparation.
- Add the edit transaction modal flow, category dropdown filter, accessible focus/label improvements, and the `fetch`/`async-await` live currency exchange rate integration.
- Structure this README documentation.

All code has been reviewed and understood line by line.
