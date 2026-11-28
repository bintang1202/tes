/**
 * Expense & Budget Visualizer — script.js
 *
 * Single JS file. No frameworks. All data in localStorage.
 *
 * Sections:
 *   1.  Constants & state
 *   2.  LocalStorage helpers
 *   3.  Category helpers
 *   4.  Transaction CRUD
 *   5.  Rendering — transaction list
 *   6.  Rendering — stats bar
 *   7.  Rendering — chart
 *   8.  Rendering — monthly summary
 *   9.  Rendering — category chips
 *   10. Form validation
 *   11. Event listeners
 *   12. Toast helper
 *   13. Init
 */

'use strict';

/* ── 1. Constants & state ─────────────────── */

/** Keys used in localStorage */
const STORAGE_KEY_TRANSACTIONS = 'ebv_transactions';
const STORAGE_KEY_CATEGORIES   = 'ebv_categories';
const STORAGE_KEY_THEME        = 'ebv_theme';

/** Default categories every fresh install starts with */
const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];

/**
 * Distinct color palette for categories.
 * Colors are cycled if more categories are added than the palette length.
 */
const CATEGORY_COLORS = [
  '#6c63ff', // purple  (accent)
  '#f59e0b', // amber
  '#10b981', // emerald
  '#ef4444', // red
  '#3b82f6', // blue
  '#ec4899', // pink
  '#14b8a6', // teal
  '#f97316', // orange
  '#8b5cf6', // violet
  '#06b6d4', // cyan
];

/** Runtime state — always mirrored with localStorage */
let transactions = [];   // Array of transaction objects
let categories   = [];   // Array of category name strings

/** Chart.js instance — reused across renders */
let chartInstance = null;

/* ── 2. LocalStorage helpers ──────────────── */

/** Load transactions from localStorage. Returns array. */
function loadTransactions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_TRANSACTIONS)) || [];
  } catch {
    return [];
  }
}

/** Persist current transactions array to localStorage. */
function saveTransactions() {
  localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(transactions));
}

/** Load categories from localStorage; seed defaults if empty. */
function loadCategories() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY_CATEGORIES));
    return Array.isArray(stored) && stored.length > 0 ? stored : [...DEFAULT_CATEGORIES];
  } catch {
    return [...DEFAULT_CATEGORIES];
  }
}

/** Persist current categories array to localStorage. */
function saveCategories() {
  localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(categories));
}

/** Load saved theme preference: 'dark' | 'light' | null */
function loadTheme() {
  return localStorage.getItem(STORAGE_KEY_THEME) || 'light';
}

/** Persist current theme string to localStorage. */
function saveTheme(theme) {
  localStorage.setItem(STORAGE_KEY_THEME, theme);
}

/* ── 3. Category helpers ──────────────────── */

/**
 * Returns the color string assigned to a given category name.
 * Color is derived from the category's position in the array,
 * cycling through CATEGORY_COLORS.
 * @param {string} name
 * @returns {string} CSS color
 */
function colorFor(name) {
  const idx = categories.indexOf(name);
  return CATEGORY_COLORS[idx >= 0 ? idx % CATEGORY_COLORS.length : 0];
}

/**
 * Populate the <select> dropdown with current categories.
 * Preserves the previously selected value if it still exists.
 */
function populateCategorySelect() {
  const select = document.getElementById('categorySelect');
  const prev   = select.value;

  select.innerHTML = categories.map(cat =>
    `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`
  ).join('');

  // Restore previous selection if still valid
  if (prev && categories.includes(prev)) {
    select.value = prev;
  }
}

/* ── 4. Transaction CRUD ──────────────────── */

/**
 * Add a new transaction object.
 * @param {string} name
 * @param {number} amount
 * @param {string} category
 */
function addTransaction(name, amount, category) {
  const tx = {
    id:       `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name:     name.trim(),
    amount:   parseFloat(amount),
    category: category,
    date:     new Date().toISOString().slice(0, 10), // YYYY-MM-DD
  };
  transactions.unshift(tx); // newest first
  saveTransactions();
  renderAll();
  showToast(`"${tx.name}" added`);
}

/**
 * Remove a transaction by id.
 * @param {string} id
 */
function deleteTransaction(id) {
  const idx = transactions.findIndex(t => t.id === id);
  if (idx === -1) return;
  const name = transactions[idx].name;
  transactions.splice(idx, 1);
  saveTransactions();
  renderAll();
  showToast(`"${name}" removed`);
}

/** Remove all transactions after confirmation. */
function clearAllTransactions() {
  if (transactions.length === 0) return;
  if (!confirm('Delete all transactions? This cannot be undone.')) return;
  transactions = [];
  saveTransactions();
  renderAll();
  showToast('All transactions cleared');
}

/* ── 5. Rendering — transaction list ─────── */

/**
 * Render the scrollable transaction list.
 * Shows empty state when list is empty.
 */
function renderTransactionList() {
  const listEl    = document.getElementById('transactionList');
  const emptyEl   = document.getElementById('emptyState');
  const clearBtn  = document.getElementById('clearAllBtn');

  if (transactions.length === 0) {
    listEl.innerHTML  = '';
    emptyEl.classList.remove('hidden');
    clearBtn.classList.add('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  clearBtn.classList.remove('hidden');

  listEl.innerHTML = transactions.map(tx => {
    const color = colorFor(tx.category);
    const date  = formatDate(tx.date);

    return `
      <div class="transaction-item" data-id="${tx.id}">
        <div class="transaction-left">
          <span class="category-dot" style="background:${color}" aria-hidden="true"></span>
          <div class="transaction-info">
            <div class="transaction-name" title="${escapeHtml(tx.name)}">${escapeHtml(tx.name)}</div>
            <div class="transaction-meta">
              <span>${escapeHtml(tx.category)}</span>
              <span>·</span>
              <span>${date}</span>
            </div>
          </div>
        </div>
        <div class="transaction-right">
          <span class="transaction-amount">-$${tx.amount.toFixed(2)}</span>
          <button
            class="btn-icon"
            aria-label="Delete ${escapeHtml(tx.name)}"
            data-delete="${tx.id}"
            title="Delete">✕</button>
        </div>
      </div>
    `;
  }).join('');
}

/* ── 6. Rendering — stats bar ─────────────── */

/**
 * Recalculate and display:
 *   - Total spending (all time)
 *   - This-month total
 *   - Top category
 */
function renderStats() {
  // All-time total
  const total = transactions.reduce((sum, t) => sum + t.amount, 0);
  document.getElementById('totalBalance').textContent   = `$${total.toFixed(2)}`;
  document.getElementById('transactionCount').textContent =
    `${transactions.length} transaction${transactions.length !== 1 ? 's' : ''}`;

  // Current month total
  const now       = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const monthTxs  = transactions.filter(t => t.date.startsWith(thisMonth));
  const monthTotal = monthTxs.reduce((sum, t) => sum + t.amount, 0);
  document.getElementById('monthTotal').textContent = `$${monthTotal.toFixed(2)}`;
  document.getElementById('monthCount').textContent =
    `${monthTxs.length} transaction${monthTxs.length !== 1 ? 's' : ''}`;

  // Top category
  const catTotals = {};
  transactions.forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });
  const entries = Object.entries(catTotals);
  if (entries.length > 0) {
    const [topCat, topAmt] = entries.sort((a, b) => b[1] - a[1])[0];
    document.getElementById('topCategory').textContent       = topCat;
    document.getElementById('topCategoryAmount').textContent = `$${topAmt.toFixed(2)} spent`;
  } else {
    document.getElementById('topCategory').textContent       = '—';
    document.getElementById('topCategoryAmount').textContent = 'No data yet';
  }
}

/* ── 7. Rendering — chart ─────────────────── */

/**
 * Build (or update) the Chart.js doughnut chart.
 * Groups transaction amounts by category.
 */
function renderChart() {
  const ctx = document.getElementById('expenseChart').getContext('2d');

  // Aggregate by category
  const catTotals = {};
  transactions.forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });

  const labels = Object.keys(catTotals);
  const data   = labels.map(l => catTotals[l]);
  const colors = labels.map(l => colorFor(l));
  const total  = data.reduce((s, v) => s + v, 0);

  if (chartInstance) {
    // Update existing chart without flicker
    chartInstance.data.labels            = labels;
    chartInstance.data.datasets[0].data  = data;
    chartInstance.data.datasets[0].backgroundColor        = colors;
    chartInstance.data.datasets[0].hoverBackgroundColor   = colors.map(c => c + 'dd');
    chartInstance.update();
  } else {
    chartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor:      colors,
          hoverBackgroundColor: colors.map(c => c + 'dd'),
          borderWidth: 3,
          borderColor: 'transparent',
          hoverOffset: 10,
        }],
      },
      options: {
        responsive:         true,
        maintainAspectRatio: true,
        cutout:             '62%',
        animation:          { duration: 400, easing: 'easeInOutQuart' },
        plugins: {
          legend:  { display: false }, // custom legend below
          tooltip: {
            callbacks: {
              label: ctx => {
                const pct = total > 0 ? ((ctx.parsed / total) * 100).toFixed(1) : 0;
                return ` $${ctx.parsed.toFixed(2)} (${pct}%)`;
              },
            },
          },
        },
      },
    });
  }

  // Custom HTML legend
  const legendEl = document.getElementById('chartLegend');
  if (labels.length === 0) {
    legendEl.innerHTML = '<span style="font-size:0.8rem;color:var(--text-muted)">No spending data yet</span>';
    return;
  }
  legendEl.innerHTML = labels.map((lbl, i) => {
    const pct = total > 0 ? ((data[i] / total) * 100).toFixed(1) : 0;
    return `
      <div class="legend-item">
        <span class="legend-dot" style="background:${colors[i]}"></span>
        <span>${escapeHtml(lbl)}</span>
        <span style="color:var(--text-muted)">${pct}%</span>
      </div>
    `;
  }).join('');
}

/* ── 8. Rendering — monthly summary ──────── */

/**
 * Populate month and year selectors with options derived from
 * actual transaction dates plus the current month.
 */
function populateMonthYearSelectors() {
  const monthSel = document.getElementById('monthSelect');
  const yearSel  = document.getElementById('yearSelect');

  const now     = new Date();
  const curYear = now.getFullYear();
  const curMon  = now.getMonth() + 1;

  // Collect all years from transactions plus current year
  const years = new Set([curYear]);
  transactions.forEach(t => years.add(parseInt(t.date.slice(0, 4), 10)));

  const sortedYears = [...years].sort((a, b) => b - a);

  // Preserve selection if still valid; default to current
  const prevYear = parseInt(yearSel.value, 10) || curYear;
  const prevMon  = parseInt(monthSel.value, 10) || curMon;

  yearSel.innerHTML = sortedYears.map(y =>
    `<option value="${y}">${y}</option>`
  ).join('');

  if (sortedYears.includes(prevYear)) yearSel.value = prevYear;

  const MONTHS = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December',
  ];
  monthSel.innerHTML = MONTHS.map((m, i) =>
    `<option value="${i + 1}">${m}</option>`
  ).join('');

  monthSel.value = prevMon;
}

/**
 * Render the monthly summary panel.
 * Reads current month/year selector values, filters transactions,
 * groups by category, and shows totals.
 */
function renderMonthlySummary() {
  const year  = document.getElementById('yearSelect').value;
  const month = String(document.getElementById('monthSelect').value).padStart(2, '0');
  const prefix = `${year}-${month}`;

  const filtered = transactions.filter(t => t.date.startsWith(prefix));
  const total    = filtered.reduce((s, t) => s + t.amount, 0);

  document.getElementById('summaryTotal').textContent = `$${total.toFixed(2)}`;

  const summaryList = document.getElementById('summaryList');
  if (filtered.length === 0) {
    summaryList.innerHTML = '<div class="summary-empty">No transactions this month.</div>';
    return;
  }

  // Group by category
  const groups = {};
  filtered.forEach(t => {
    if (!groups[t.category]) groups[t.category] = { total: 0, count: 0 };
    groups[t.category].total += t.amount;
    groups[t.category].count += 1;
  });

  summaryList.innerHTML = Object.entries(groups)
    .sort((a, b) => b[1].total - a[1].total)
    .map(([cat, info]) => {
      const color = colorFor(cat);
      return `
        <div class="summary-row">
          <div class="summary-row-left">
            <span class="legend-dot" style="background:${color}"></span>
            <span class="summary-row-name">${escapeHtml(cat)}</span>
            <span class="summary-row-count">(${info.count})</span>
          </div>
          <span class="summary-row-amount">$${info.total.toFixed(2)}</span>
        </div>
      `;
    }).join('');
}

/* ── 9. Rendering — category chips ───────── */

/**
 * Render the category chips with per-category color and optional
 * delete button (default categories are protected from deletion).
 */
function renderCategoryChips() {
  const container = document.getElementById('categoryChips');
  container.innerHTML = categories.map((cat, idx) => {
    const color     = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
    const isDefault = DEFAULT_CATEGORIES.includes(cat);
    const deleteBtn = isDefault ? '' :
      `<button class="chip-delete" data-delete-cat="${escapeHtml(cat)}" title="Remove ${escapeHtml(cat)}" aria-label="Remove category ${escapeHtml(cat)}">✕</button>`;
    return `
      <div class="chip">
        <span class="chip-dot" style="background:${color}"></span>
        <span>${escapeHtml(cat)}</span>
        ${deleteBtn}
      </div>
    `;
  }).join('');
}

/* ── Master render call ───────────────────── */

/**
 * Re-render everything. Called after any data mutation.
 * Keeps summary selectors in sync first, then renders each section.
 */
function renderAll() {
  renderTransactionList();
  renderStats();
  renderChart();
  populateMonthYearSelectors();
  renderMonthlySummary();
  renderCategoryChips();
  populateCategorySelect();
}

/* ── 10. Form validation ──────────────────── */

/**
 * Validate the add-transaction form.
 * Sets .invalid class and error messages in-place.
 * @returns {boolean} true if all fields are valid
 */
function validateForm() {
  const nameEl     = document.getElementById('itemName');
  const amountEl   = document.getElementById('amount');
  const categoryEl = document.getElementById('categorySelect');

  let valid = true;

  // Item name
  const name = nameEl.value.trim();
  if (!name) {
    setError(nameEl, 'errorItemName', 'Item name is required.');
    valid = false;
  } else if (name.length < 2) {
    setError(nameEl, 'errorItemName', 'Name must be at least 2 characters.');
    valid = false;
  } else {
    clearError(nameEl, 'errorItemName');
  }

  // Amount
  const amount = parseFloat(amountEl.value);
  if (!amountEl.value || isNaN(amount)) {
    setError(amountEl, 'errorAmount', 'Amount is required.');
    valid = false;
  } else if (amount <= 0) {
    setError(amountEl, 'errorAmount', 'Amount must be greater than 0.');
    valid = false;
  } else if (amount > 1_000_000) {
    setError(amountEl, 'errorAmount', 'Amount is unrealistically large.');
    valid = false;
  } else {
    clearError(amountEl, 'errorAmount');
  }

  // Category
  if (!categoryEl.value) {
    setError(categoryEl, 'errorCategory', 'Please select a category.');
    valid = false;
  } else {
    clearError(categoryEl, 'errorCategory');
  }

  return valid;
}

/** Mark a field as invalid and show its error message. */
function setError(inputEl, errorId, msg) {
  inputEl.classList.add('invalid');
  document.getElementById(errorId).textContent = msg;
}

/** Clear invalid state from a field. */
function clearError(inputEl, errorId) {
  inputEl.classList.remove('invalid');
  document.getElementById(errorId).textContent = '';
}

/** Clear all form validation state. */
function resetFormErrors() {
  ['itemName', 'amount', 'categorySelect'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('invalid');
  });
  ['errorItemName', 'errorAmount', 'errorCategory'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
}

/* ── 11. Event listeners ──────────────────── */

/** Attach all event listeners. Called once during init. */
function attachEventListeners() {

  // ── Add transaction form ──
  document.getElementById('transactionForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!validateForm()) return;

    const name     = document.getElementById('itemName').value.trim();
    const amount   = document.getElementById('amount').value;
    const category = document.getElementById('categorySelect').value;

    addTransaction(name, amount, category);

    // Reset form
    document.getElementById('itemName').value = '';
    document.getElementById('amount').value   = '';
    resetFormErrors();
    document.getElementById('itemName').focus();
  });

  // Live validation — clear errors as user types
  ['itemName', 'amount'].forEach(id => {
    document.getElementById(id).addEventListener('input', function () {
      this.classList.remove('invalid');
      const errId = `error${id.charAt(0).toUpperCase() + id.slice(1)}`;
      const errEl = document.getElementById(errId);
      if (errEl) errEl.textContent = '';
    });
  });

  // ── Transaction list — delete (event delegation) ──
  document.getElementById('transactionList').addEventListener('click', e => {
    const btn = e.target.closest('[data-delete]');
    if (btn) deleteTransaction(btn.dataset.delete);
  });

  // ── Clear all ──
  document.getElementById('clearAllBtn').addEventListener('click', clearAllTransactions);

  // ── Custom category — toggle input box ──
  document.getElementById('toggleCategoryForm').addEventListener('click', () => {
    const box = document.getElementById('categoryAddBox');
    const btn = document.getElementById('toggleCategoryForm');
    const isHidden = box.classList.contains('hidden');

    box.classList.toggle('hidden', !isHidden);
    btn.setAttribute('aria-expanded', String(isHidden));
    btn.textContent = isHidden ? '✕ Cancel' : '+ New';

    if (isHidden) {
      document.getElementById('newCategoryName').focus();
    } else {
      document.getElementById('newCategoryName').value = '';
      document.getElementById('errorNewCategory').textContent = '';
    }
  });

  // ── Custom category — add ──
  document.getElementById('addCategoryBtn').addEventListener('click', () => {
    const input   = document.getElementById('newCategoryName');
    const errorEl = document.getElementById('errorNewCategory');
    const val     = input.value.trim();

    if (!val) {
      errorEl.textContent = 'Please enter a category name.';
      return;
    }
    if (val.length < 2) {
      errorEl.textContent = 'Name must be at least 2 characters.';
      return;
    }
    if (categories.map(c => c.toLowerCase()).includes(val.toLowerCase())) {
      errorEl.textContent = 'That category already exists.';
      return;
    }
    if (categories.length >= 10) {
      errorEl.textContent = 'Maximum 10 categories allowed.';
      return;
    }

    errorEl.textContent = '';
    categories.push(val);
    saveCategories();
    renderAll();

    input.value = '';
    // Collapse the add box
    document.getElementById('categoryAddBox').classList.add('hidden');
    document.getElementById('toggleCategoryForm').textContent = '+ New';
    document.getElementById('toggleCategoryForm').setAttribute('aria-expanded', 'false');

    showToast(`Category "${val}" added`);
  });

  // Allow pressing Enter inside new-category input
  document.getElementById('newCategoryName').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('addCategoryBtn').click();
    }
  });

  // ── Category chips — delete (event delegation) ──
  document.getElementById('categoryChips').addEventListener('click', e => {
    const btn = e.target.closest('[data-delete-cat]');
    if (!btn) return;
    const cat = btn.dataset.deleteCat;

    // Check if any transaction uses this category
    const inUse = transactions.some(t => t.category === cat);
    if (inUse) {
      showToast(`"${cat}" is used by existing transactions. Delete those first.`);
      return;
    }

    categories = categories.filter(c => c !== cat);
    saveCategories();
    renderAll();
    showToast(`Category "${cat}" removed`);
  });

  // ── Monthly summary — selector changes ──
  document.getElementById('monthSelect').addEventListener('change', renderMonthlySummary);
  document.getElementById('yearSelect').addEventListener('change',  renderMonthlySummary);

  // ── Dark / light theme toggle ──
  document.getElementById('themeToggle').addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark');
    document.getElementById('themeIcon').textContent = isDark ? '☀️' : '🌙';
    saveTheme(isDark ? 'dark' : 'light');
  });
}

/* ── 12. Toast helper ─────────────────────── */

/** Briefly show a toast notification at the bottom of the screen. */
let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

/* ── Utility ──────────────────────────────── */

/**
 * Escape HTML special characters to prevent XSS.
 * Used whenever user-supplied strings are rendered as HTML.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#39;');
}

/**
 * Format an ISO date string (YYYY-MM-DD) to a human-readable form.
 * @param {string} isoDate
 * @returns {string} e.g. "Jul 10, 2025"
 */
function formatDate(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

/* ── 13. Init ─────────────────────────────── */

/**
 * Application entry point.
 * Runs once when the DOM is ready.
 */
function init() {
  // Load persisted data
  transactions = loadTransactions();
  categories   = loadCategories();

  // Apply saved theme
  const theme = loadTheme();
  if (theme === 'dark') {
    document.body.classList.add('dark');
    document.getElementById('themeIcon').textContent = '☀️';
  }

  // Wire up events
  attachEventListeners();

  // Initial render
  renderAll();
}

// Start when DOM is ready
document.addEventListener('DOMContentLoaded', init);
