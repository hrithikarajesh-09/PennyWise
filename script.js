"use strict";

/* ==========================================================================
   Configuration & Application State
   ========================================================================== */
const STORAGE_KEY = "pennywise-transactions-v1";
const THEME_KEY = "pennywise-theme-v1";
const CURRENCY_KEY = "pennywise-currency-v1";

const EXCHANGE_API_URL =
  "https://api.frankfurter.dev/v1/latest?base=INR&symbols=USD,EUR,GBP,JPY,AUD";

const FALLBACK_RATES = {
  USD: 0.0108,
  EUR: 0.0101,
  GBP: 0.0085,
  JPY: 1.75,
  AUD: 0.0168,
};

const CATEGORY_ICONS = {
  "Food & Dining": "🍲",
  Transport: "🚗",
  Shopping: "🛍️",
  "Bills & Utilities": "💡",
  Health: "🌿",
  Education: "📚",
  Entertainment: "🎟️",
  Salary: "💼",
  Freelance: "✨",
  Gift: "🎁",
  Other: "🪴",
};

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const state = {
  transactions: [],
  currentFilter: "all",
  chartType: "expense",
  editingId: null,
  targetCurrency: "USD",
  exchangeRates: null,
  isLiveRate: false,
  currentBalance: 0,
};

let toastTimer;

/* ==========================================================================
   DOM References
   ========================================================================== */
const elements = {
  balanceValue: document.getElementById("balance-value"),
  convertedBalance: document.getElementById("converted-balance"),
  incomeValue: document.getElementById("income-value"),
  expenseValue: document.getElementById("expense-value"),
  incomeCount: document.getElementById("income-count"),
  expenseCount: document.getElementById("expense-count"),

  transactionList: document.getElementById("transaction-list"),
  emptyState: document.getElementById("empty-state"),
  emptyTitle: document.getElementById("empty-title"),
  emptyCopy: document.getElementById("empty-copy"),
  emptyAddBtn: document.getElementById("empty-add"),
  countAll: document.getElementById("count-all"),
  listFootnote: document.getElementById("list-footnote"),

  filterCategory: document.getElementById("filter-category"),
  searchInput: document.getElementById("search-input"),
  filterTabs: document.querySelectorAll(".filter-tab"),

  categoryList: document.getElementById("category-list"),
  categoryEmpty: document.getElementById("category-empty"),
  chartToggleButtons: document.querySelectorAll("[data-chart-type]"),

  dialog: document.getElementById("transaction-dialog"),
  dialogEyebrow: document.getElementById("dialog-eyebrow"),
  dialogTitle: document.getElementById("dialog-title"),
  dialogCopy: document.getElementById("dialog-copy"),
  form: document.getElementById("transaction-form"),
  description: document.getElementById("description"),
  amount: document.getElementById("amount"),
  category: document.getElementById("category"),
  date: document.getElementById("date"),
  submitButton: document.getElementById("submit-button"),
  formMessage: document.getElementById("form-message"),

  targetCurrencySelect: document.getElementById("target-currency"),
  themeToggle: document.getElementById("theme-toggle"),
  todayLabel: document.getElementById("today-label"),
  toast: document.getElementById("toast"),
};

/* ==========================================================================
   Utility & Storage Helpers
   ========================================================================== */
const getTodayISODate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatMoney = (value) => inrFormatter.format(value);

const formatTargetCurrency = (value, currency) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: currency === "JPY" ? 0 : 2,
    maximumFractionDigits: currency === "JPY" ? 0 : 2,
  }).format(value);

const escapeHTML = (value) =>
  String(value).replace(/[&<>"']/g, (char) =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[char]
  );

const formatReadableDate = (isoDate) => {
  const date = new Date(`${isoDate}T12:00:00`);
  return Number.isNaN(date.valueOf())
    ? "Date unavailable"
    : dateFormatter.format(date);
};

const generateId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const loadTransactions = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return [];

    return saved.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.description === "string" &&
        Number.isFinite(Number(item.amount)) &&
        ["income", "expense"].includes(item.type)
    );
  } catch (error) {
    console.warn("Could not parse saved transactions:", error);
    return [];
  }
};

const saveTransactions = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.transactions));
  } catch {
    showToast("Could not save data in this browser.");
  }
};

const showToast = (message) => {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    elements.toast.classList.remove("show");
  }, 2600);
};

/* ==========================================================================
   Live Exchange Rate API (fetch + async/await)
   ========================================================================== */
const updateConvertedBalance = () => {
  const { exchangeRates, targetCurrency, currentBalance, isLiveRate } = state;
  const rates = exchangeRates || FALLBACK_RATES;
  const rate = rates[targetCurrency];

  if (!rate) {
    elements.convertedBalance.innerHTML =
      '<span class="trend-dot"></span> Your money at a glance';
    return;
  }

  const converted = currentBalance * rate;
  const formatted = formatTargetCurrency(converted, targetCurrency);
  const label = isLiveRate ? "live" : "offline est.";
  elements.convertedBalance.innerHTML = `<span class="trend-dot"></span> ≈ ${escapeHTML(
    formatted
  )} (1 INR = ${rate.toFixed(4)} ${escapeHTML(targetCurrency)} · ${label})`;
};

const fetchExchangeRates = async () => {
  try {
    const response = await fetch(EXCHANGE_API_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    state.exchangeRates = data.rates || null;
    state.isLiveRate = Boolean(state.exchangeRates);
  } catch (error) {
    console.warn("Live exchange rate unavailable, using fallback rates:", error);
    state.exchangeRates = null;
    state.isLiveRate = false;
  }
  updateConvertedBalance();
};

/* ==========================================================================
   Rendering: Summary, Transactions List & Category Chart
   ========================================================================== */
const populateFilterCategoryOptions = () => {
  const categories = Object.keys(CATEGORY_ICONS);
  const currentValue = elements.filterCategory.value;

  elements.filterCategory.innerHTML = '<option value="all">All categories</option>';
  categories.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    if (cat === currentValue) {
      option.selected = true;
    }
    elements.filterCategory.appendChild(option);
  });
};

const renderSummary = () => {
  const totals = state.transactions.reduce(
    (acc, item) => {
      const amount = Number(item.amount);
      if (item.type === "income") {
        acc.income += amount;
        acc.incomeCount += 1;
      } else {
        acc.expenses += amount;
        acc.expenseCount += 1;
      }
      return acc;
    },
    { income: 0, expenses: 0, incomeCount: 0, expenseCount: 0 }
  );

  const balance = totals.income - totals.expenses;
  state.currentBalance = balance;

  elements.balanceValue.textContent = formatMoney(balance);
  elements.incomeValue.textContent = formatMoney(totals.income);
  elements.expenseValue.textContent = formatMoney(totals.expenses);
  elements.incomeCount.textContent = `${totals.incomeCount} ${
    totals.incomeCount === 1 ? "entry" : "entries"
  }`;
  elements.expenseCount.textContent = `${totals.expenseCount} ${
    totals.expenseCount === 1 ? "entry" : "entries"
  }`;
  elements.countAll.textContent = state.transactions.length;

  updateConvertedBalance();
};

const getFilteredTransactions = () => {
  const query = elements.searchInput.value.trim().toLocaleLowerCase();
  const categoryFilter = elements.filterCategory.value;

  return [...state.transactions]
    .filter((item) => {
      const matchesType =
        state.currentFilter === "all" || item.type === state.currentFilter;
      const matchesCategory =
        categoryFilter === "all" || item.category === categoryFilter;
      const matchesQuery =
        !query ||
        `${item.description} ${item.category}`
          .toLocaleLowerCase()
          .includes(query);

      return matchesType && matchesCategory && matchesQuery;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
};

const renderTransactions = () => {
  const filtered = getFilteredTransactions();
  const hasAny = state.transactions.length > 0;

  elements.transactionList.innerHTML = filtered
    .map((item) => {
      const icon = CATEGORY_ICONS[item.category] || "🪴";
      const sign = item.type === "income" ? "+" : "−";
      const safeDescription = escapeHTML(item.description);
      const safeId = escapeHTML(item.id);

      return `
        <article class="transaction-row">
          <div class="transaction-main">
            <span class="transaction-emoji" aria-hidden="true">${icon}</span>
            <div>
              <div class="transaction-name">${safeDescription}</div>
              <div class="transaction-date">${formatReadableDate(item.date)}</div>
            </div>
          </div>
          <span class="category-tag">${escapeHTML(item.category)}</span>
          <span class="transaction-amount ${item.type}">
            ${sign}${formatMoney(Number(item.amount))}
          </span>
          <div class="row-actions">
            <button
              class="edit-button"
              type="button"
              data-edit="${safeId}"
              aria-label="Edit ${safeDescription}"
              title="Edit transaction"
            >✎</button>
            <button
              class="delete-button"
              type="button"
              data-delete="${safeId}"
              aria-label="Delete ${safeDescription}"
              title="Delete transaction"
            >×</button>
          </div>
        </article>
      `;
    })
    .join("");

  if (filtered.length === 0) {
    elements.transactionList.hidden = true;
    elements.emptyState.classList.add("visible");
    elements.emptyTitle.textContent = hasAny
      ? "No matching transactions"
      : "Nothing to see just yet";
    elements.emptyCopy.textContent = hasAny
      ? "Try clearing your search or changing your filters."
      : "Add your first transaction and your money story starts here.";
    elements.emptyAddBtn.hidden = hasAny;
  } else {
    elements.transactionList.hidden = false;
    elements.emptyState.classList.remove("visible");
  }

  elements.listFootnote.textContent = filtered.length
    ? `Showing ${filtered.length} of ${state.transactions.length} transaction${
        state.transactions.length === 1 ? "" : "s"
      }`
    : "";
};

const renderCategories = () => {
  const targetType = state.chartType;
  const totals = state.transactions
    .filter((item) => item.type === targetType)
    .reduce((result, item) => {
      result[item.category] = (result[item.category] || 0) + Number(item.amount);
      return result;
    }, {});

  const entries = Object.entries(totals).sort(([, a], [, b]) => b - a);
  const max = entries[0]?.[1] || 1;

  elements.categoryList.innerHTML = entries
    .slice(0, 6)
    .map(([name, total]) => {
      const width = Math.max(5, (total / max) * 100);
      return `
        <div class="category-item">
          <div class="category-item-top">
            <span class="category-name">
              <i class="category-bullet ${targetType}" aria-hidden="true"></i>
              ${escapeHTML(name)}
            </span>
            <span class="category-total">${formatMoney(total)}</span>
          </div>
          <div class="category-track">
            <div class="category-fill ${targetType}" style="width: ${width}%"></div>
          </div>
        </div>
      `;
    })
    .join("");

  elements.categoryEmpty.textContent = `Your ${targetType} categories will show up here.`;
  elements.categoryEmpty.hidden = entries.length > 0;
};

const render = () => {
  renderSummary();
  renderTransactions();
  renderCategories();
};

/* ==========================================================================
   Modal Form, Validation & CRUD Handlers
   ========================================================================== */
const clearFormErrors = () => {
  document.querySelectorAll(".field-error").forEach((el) => {
    el.textContent = "";
  });
  document.querySelectorAll(".invalid").forEach((el) => {
    el.classList.remove("invalid");
  });
  elements.formMessage.textContent = "";
};

const openAddDialog = () => {
  state.editingId = null;
  elements.form.reset();
  elements.date.value = getTodayISODate();

  elements.dialogEyebrow.textContent = "A FRESH START";
  elements.dialogTitle.textContent = "Add transaction";
  elements.dialogCopy.textContent =
    "Every little detail helps you see the bigger picture.";
  elements.submitButton.innerHTML =
    'Save transaction <span aria-hidden="true">→</span>';

  clearFormErrors();
  elements.dialog.showModal();
  requestAnimationFrame(() => elements.description.focus());
};

const openEditDialog = (id) => {
  const target = state.transactions.find((item) => item.id === id);
  if (!target) return;

  state.editingId = id;
  clearFormErrors();

  const typeRadio = elements.form.querySelector(
    `input[name="type"][value="${target.type}"]`
  );
  if (typeRadio) typeRadio.checked = true;

  elements.description.value = target.description;
  elements.amount.value = target.amount;
  elements.category.value = target.category;
  elements.date.value = target.date;

  elements.dialogEyebrow.textContent = "UPDATE ENTRY";
  elements.dialogTitle.textContent = "Edit transaction";
  elements.dialogCopy.textContent = "Adjust any details and save your changes.";
  elements.submitButton.innerHTML =
    'Update transaction <span aria-hidden="true">→</span>';

  elements.dialog.showModal();
  requestAnimationFrame(() => elements.description.focus());
};

const validateForm = () => {
  const fields = [
    elements.description,
    elements.amount,
    elements.category,
    elements.date,
  ];
  const errors = { description: "", amount: "", category: "", date: "" };

  if (!elements.description.value.trim()) {
    errors.description = "Add a short description.";
  }

  const amount = Number(elements.amount.value);
  if (!elements.amount.value || !Number.isFinite(amount) || amount <= 0) {
    errors.amount = "Enter an amount greater than zero.";
  }

  if (!elements.category.value) {
    errors.category = "Choose a category.";
  }

  if (!elements.date.value) {
    errors.date = "Choose a date.";
  }

  fields.forEach((field) => {
    field.classList.toggle("invalid", Boolean(errors[field.name]));
  });

  Object.entries(errors).forEach(([name, message]) => {
    document.getElementById(`${name}-error`).textContent = message;
  });

  const firstInvalid = fields.find((field) => errors[field.name]);
  if (firstInvalid) firstInvalid.focus();

  return !firstInvalid;
};

const handleFormSubmit = (event) => {
  event.preventDefault();
  if (!validateForm()) return;

  const data = new FormData(elements.form);
  const entryData = {
    description: String(data.get("description")).trim(),
    amount: Math.round(Number(data.get("amount")) * 100) / 100,
    type: String(data.get("type")),
    category: String(data.get("category")),
    date: String(data.get("date")),
  };

  if (state.editingId) {
    state.transactions = state.transactions.map((item) =>
      item.id === state.editingId ? { ...item, ...entryData } : item
    );
    showToast("Transaction updated.");
  } else {
    state.transactions.push({
      id: generateId(),
      ...entryData,
    });
    showToast("Transaction added. Nice and easy.");
  }

  state.editingId = null;
  saveTransactions();
  render();
  elements.dialog.close();
};

const exportCSV = () => {
  if (!state.transactions.length) {
    showToast("Add a transaction before exporting.");
    return;
  }

  const header = ["Description", "Amount (INR)", "Type", "Category", "Date"];
  const rows = state.transactions.map((item) => [
    item.description,
    Number(item.amount).toFixed(2),
    item.type,
    item.category,
    item.date,
  ]);

  const csv = [header, ...rows]
    .map((row) =>
      row.map((val) => `"${String(val).replaceAll('"', '""')}"`).join(",")
    )
    .join("\r\n");

  const url = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `pennywise-transactions-${getTodayISODate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast("Your CSV is ready.");
};

/* ==========================================================================
   Theme Management & Initialization
   ========================================================================== */
const applyTheme = (theme) => {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark", isDark);
  elements.themeToggle.setAttribute("aria-pressed", String(isDark));
  elements.themeToggle.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode"
  );

  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* Theme still applies for the current session. */
  }
};

const bindEvents = () => {
  elements.form.addEventListener("submit", handleFormSubmit);

  // Clear inline error as soon as the user corrects a field
  [
    elements.description,
    elements.amount,
    elements.category,
    elements.date,
  ].forEach((field) => {
    const clearError = () => {
      field.classList.remove("invalid");
      const errorEl = document.getElementById(`${field.name}-error`);
      if (errorEl) errorEl.textContent = "";
    };
    field.addEventListener("input", clearError);
    field.addEventListener("change", clearError);
  });

  document
    .getElementById("dialog-close")
    .addEventListener("click", () => elements.dialog.close());
  document
    .getElementById("cancel-button")
    .addEventListener("click", () => elements.dialog.close());
  elements.dialog.addEventListener("click", (event) => {
    if (event.target === elements.dialog) elements.dialog.close();
  });

  ["add-shortcut", "empty-add", "quick-add"].forEach((id) => {
    document.getElementById(id).addEventListener("click", openAddDialog);
  });

  elements.searchInput.addEventListener("input", renderTransactions);
  elements.filterCategory.addEventListener("change", renderTransactions);

  elements.filterTabs.forEach((button) => {
    button.addEventListener("click", () => {
      state.currentFilter = button.dataset.filter;
      elements.filterTabs.forEach((tab) => {
        const selected = tab === button;
        tab.classList.toggle("selected", selected);
        tab.setAttribute("aria-pressed", String(selected));
      });
      renderTransactions();
    });
  });

  elements.chartToggleButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.chartType = button.dataset.chartType;
      elements.chartToggleButtons.forEach((tab) => {
        const active = tab === button;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-pressed", String(active));
      });
      renderCategories();
    });
  });

  elements.transactionList.addEventListener("click", (event) => {
    const editBtn = event.target.closest("[data-edit]");
    if (editBtn) {
      openEditDialog(editBtn.dataset.edit);
      return;
    }

    const deleteBtn = event.target.closest("[data-delete]");
    if (deleteBtn) {
      state.transactions = state.transactions.filter(
        (item) => item.id !== deleteBtn.dataset.delete
      );
      saveTransactions();
      render();
      showToast("Transaction removed.");
    }
  });

  document
    .getElementById("export-button")
    .addEventListener("click", exportCSV);

  elements.themeToggle.addEventListener("click", () => {
    const nextTheme = document.body.classList.contains("dark")
      ? "light"
      : "dark";
    applyTheme(nextTheme);
  });

  elements.targetCurrencySelect.addEventListener("change", (event) => {
    state.targetCurrency = event.target.value;
    try {
      localStorage.setItem(CURRENCY_KEY, state.targetCurrency);
    } catch {
      /* Preference still applies for the current session. */
    }
    updateConvertedBalance();
  });
};

const init = () => {
  try {
    if (localStorage.getItem(THEME_KEY) === "dark") applyTheme("dark");
    const savedCurrency = localStorage.getItem(CURRENCY_KEY);
    if (savedCurrency) {
      state.targetCurrency = savedCurrency;
      elements.targetCurrencySelect.value = savedCurrency;
    }
  } catch {
    /* Fall back to default light theme and USD conversion. */
  }

  elements.todayLabel.textContent = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

  state.transactions = loadTransactions();
  populateFilterCategoryOptions();
  bindEvents();
  render();
  fetchExchangeRates();
};

init();
