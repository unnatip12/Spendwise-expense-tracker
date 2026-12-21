// SpendWise: deterministic, rule-based expense tracker.
// Data is saved in this browser using localStorage.

const STORAGE_KEY = "spendwise_transactions_v1";
const BUDGET_KEY = "spendwise_monthly_budget_v1";
const INCOME_KEY = "spendwise_monthly_income_v1";
const BUDGET_NOTIFICATION_MONTH_KEY = "spendwise_budget_notification_month_v1";
const EXPENSE_LIMIT = 3000;

const $ = (id) => document.getElementById(id);
let transactions = loadTransactions();
let monthlyBudget = Number(localStorage.getItem(BUDGET_KEY)) || 3000;
let monthlyIncome = loadMonthlyIncome();

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function loadMonthlyIncome() {
  const saved = localStorage.getItem(INCOME_KEY);
  if (saved === null) return null;
  const value = Number(saved);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  localStorage.setItem(BUDGET_KEY, String(monthlyBudget));
  if (monthlyIncome === null) {
    localStorage.removeItem(INCOME_KEY);
  } else {
    localStorage.setItem(INCOME_KEY, String(monthlyIncome));
  }
}

function money(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);
}

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function resetBudgetNotificationForNewMonth() {
  const savedMonth = localStorage.getItem(BUDGET_NOTIFICATION_MONTH_KEY);
  if (savedMonth && savedMonth !== currentMonthKey()) {
    localStorage.removeItem(BUDGET_NOTIFICATION_MONTH_KEY);
  }
}

function currentMonthTransactions() {
  const now = new Date();
  return transactions.filter(t => {
    const d = new Date(t.date + "T00:00:00");
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
}

function totals() {
  const current = currentMonthTransactions();
  const transactionIncome = current.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
  const income = monthlyIncome === null ? transactionIncome : monthlyIncome;
  const expenses = current.filter(t => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);
  return { income, expenses, balance: income - expenses };
}

function renderDashboard() {
  const { income, expenses, balance } = totals();
  $("balanceValue").textContent = money(balance);
  $("incomeValue").textContent = money(income);
  $("incomeFoot").textContent = monthlyIncome === null ? "Money received this month" : "Manual monthly income";
  $("expenseValue").textContent = money(expenses);
  const remaining = monthlyBudget - expenses;
  $("budgetValue").textContent = money(remaining <= 0 ? 0 : monthlyBudget);
  $("budgetUsedText").textContent = monthlyBudget > 0 ? `${Math.round((expenses / monthlyBudget) * 100)}% of budget used` : "No budget set";

  const percent = monthlyBudget > 0 ? Math.round((expenses / monthlyBudget) * 100) : 0;
  const ringPercent = Math.min(percent, 100);
  $("progressRing").style.background = `conic-gradient(var(--green) ${ringPercent * 3.6}deg, #e9f0eb 0deg)`;
  $("budgetPercent").textContent = `${percent}%`;
  const usedRatio = monthlyBudget > 0 ? expenses / monthlyBudget : 0;
  $("budgetRemaining").textContent = remaining >= 0 ? `${money(remaining)} remaining` : `${money(Math.abs(remaining))} over budget`;
  $("budgetMessage").textContent = usedRatio >= 1
    ? "Your expenses have crossed the monthly budget. Review your spending."
    : usedRatio >= 0.9
      ? "Only 10% of your monthly budget remains. Review your remaining spending."
      : "This is how much of your monthly budget is still available.";
  renderInsight(expenses, percent, usedRatio);
  renderCategories();
}

function renderInsight(expenses, percent, usedRatio) {
  let message;
  if (transactions.length === 0) {
    message = "Add a few transactions and SpendWise will generate a simple spending insight.";
  } else if (monthlyBudget <= 0) {
    message = "Set a monthly budget to receive budget alerts.";
  } else if (usedRatio >= 1) {
    message = `You've used ${percent}% of your monthly budget. Consider reviewing non-essential expenses.`;
  } else if (usedRatio >= 0.9) {
    message = `Only 10% of your monthly budget remains. Review your remaining spending.`;
  } else if (usedRatio >= 0.8) {
    message = `You've used ${percent}% of your monthly budget. You're getting close to your limit.`;
  } else if (expenses === 0) {
    message = "No expenses recorded this month yet. Add expenses to see where your money goes.";
  } else {
    message = `You've used ${percent}% of your monthly budget. You are currently within your planned limit.`;
  }
  $("smartInsight").innerHTML = `<span>✦</span><p>${message}</p>`;
}

function renderCategories() {
  const expenses = currentMonthTransactions().filter(t => t.type === "expense");
  const totalsByCategory = {};
  expenses.forEach(t => totalsByCategory[t.category] = (totalsByCategory[t.category] || 0) + t.amount);
  const sorted = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1]);
  if (!sorted.length) {
    $("categoryBreakdown").innerHTML = '<p class="empty-state">Your category breakdown will appear here.</p>';
    return;
  }
  const max = sorted[0][1];
  $("categoryBreakdown").innerHTML = sorted.slice(0, 5).map(([category, amount]) => `
    <div class="category-item">
      <span class="category-name">${escapeHTML(category)}</span>
      <div class="category-track"><div class="category-fill" style="width:${(amount / max) * 100}%"></div></div>
      <span class="category-amount">${money(amount)}</span>
    </div>`).join("");
}

function renderTransactions() {
  const search = $("searchInput").value.trim().toLowerCase();
  const type = $("typeFilter").value;
  const filtered = [...transactions]
    .filter(t => type === "all" || t.type === type)
    .filter(t => `${t.description} ${t.category}`.toLowerCase().includes(search))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  if (!filtered.length) {
    $("transactionRows").innerHTML = `<tr><td colspan="6" class="empty-state">${transactions.length ? "No matching transactions found." : "No transactions yet. Add your first transaction to get started."}</td></tr>`;
    return;
  }

  $("transactionRows").innerHTML = filtered.map(t => `
    <tr>
      <td>${escapeHTML(t.description)}</td>
      <td>${escapeHTML(t.category)}</td>
      <td>${formatDate(t.date)}</td>
      <td><span class="type-pill ${t.type}">${t.type}</span></td>
      <td class="amount-col">${t.type === "income" ? "+" : "−"}${money(t.amount)}</td>
      <td><button class="delete-btn" data-delete="${t.id}" title="Delete transaction" aria-label="Delete ${escapeHTML(t.description)}">×</button></td>
    </tr>`).join("");
}

function formatDate(value) {
  return new Date(value + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function refresh() {
  resetBudgetNotificationForNewMonth();
  saveData();
  renderDashboard();
  renderTransactions();
}

function clearAllData() {
  const confirmed = confirm("Clear all transactions, income and budget settings? This cannot be undone.");
  if (!confirmed) return;

  transactions = [];
  monthlyBudget = 3000;
  monthlyIncome = null;
  localStorage.removeItem(BUDGET_NOTIFICATION_MONTH_KEY);
  $("searchInput").value = "";
  $("typeFilter").value = "all";
  refresh();
  showToast("All data cleared.");
}

function openModal() {
  $("transactionModal").classList.remove("hidden");
  $("transactionDate").value = new Date().toISOString().slice(0, 10);
  $("description").focus();
}
function closeModal() {
  $("transactionModal").classList.add("hidden");
  $("transactionForm").reset();
  $("formError").textContent = "";
}
function showToast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2300);
}

function sendBudgetNotification(remaining) {
  const month = currentMonthKey();
  if (localStorage.getItem(BUDGET_NOTIFICATION_MONTH_KEY) === month) return;
  localStorage.setItem(BUDGET_NOTIFICATION_MONTH_KEY, month);

  const message = `Only 10% of your monthly budget remains (${money(remaining)}).`;
  showToast(message);

  if (!("Notification" in window) || !window.isSecureContext) return;
  if (Notification.permission === "granted") {
    new Notification("SpendWise budget reminder", { body: message });
  } else if (Notification.permission === "default") {
    Notification.requestPermission().then(permission => {
      if (permission === "granted") {
        new Notification("SpendWise budget reminder", { body: message });
      }
    });
  }
}

function notifyBudgetThreshold(previousBudget, currentBudget, previousExpenses, currentExpenses) {
  resetBudgetNotificationForNewMonth();
  if (previousBudget <= 0 || currentBudget <= 0) return;

  const previousRemainingRatio = (previousBudget - previousExpenses) / previousBudget;
  const currentRemainingRatio = (currentBudget - currentExpenses) / currentBudget;
  if (previousRemainingRatio > 0.1 && currentRemainingRatio > 0 && currentRemainingRatio <= 0.1) {
    sendBudgetNotification(Math.max(0, currentBudget - currentExpenses));
  }
}

$("openAddModal").addEventListener("click", openModal);
$("clearAllBtn").addEventListener("click", clearAllData);
$("closeModal").addEventListener("click", closeModal);
$("cancelModal").addEventListener("click", closeModal);
$("transactionModal").addEventListener("click", (event) => {
  if (event.target === $("transactionModal")) closeModal();
});

$("transactionForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const description = $("description").value.trim();
  const amount = Number($("amount").value);
  const date = $("transactionDate").value;
  const type = $("transactionType").value;
  if (!description || !Number.isFinite(amount) || amount <= 0 || !date) {
    $("formError").textContent = "Please enter a description, valid amount and date.";
    return;
  }
  if (type === "expense" && amount > EXPENSE_LIMIT) {
    $("formError").textContent = `Expense amount cannot exceed ₹${EXPENSE_LIMIT}.`;
    return;
  }
  const previousExpenses = totals().expenses;
  transactions.push({
    id: `${Date.now()}_${Math.floor(Math.random() * 100000)}`,
    description,
    amount: Math.round(amount * 100) / 100,
    type,
    category: $("category").value,
    date,
    createdAt: Date.now()
  });
  refresh();
  closeModal();
  showToast("Transaction added successfully.");
  notifyBudgetThreshold(monthlyBudget, monthlyBudget, previousExpenses, totals().expenses);
});

$("editBudgetBtn").addEventListener("click", () => {
  const answer = prompt("Enter your monthly budget in rupees:", String(monthlyBudget));
  if (answer === null) return;
  const value = Number(answer);
  if (!Number.isFinite(value) || value < 0) {
    showToast("Please enter a valid budget amount.");
    return;
  }
  const previousBudget = monthlyBudget;
  monthlyBudget = Math.round(value * 100) / 100;
  refresh();
  showToast("Monthly budget updated.");
  notifyBudgetThreshold(previousBudget, monthlyBudget, totals().expenses, totals().expenses);
});

$("editIncomeBtn").addEventListener("click", () => {
  const answer = prompt("Enter your monthly income in rupees:", String(totals().income));
  if (answer === null) return;
  const value = Number(answer);
  if (!Number.isFinite(value) || value < 0) {
    showToast("Please enter a valid income amount.");
    return;
  }
  monthlyIncome = Math.round(value * 100) / 100;
  refresh();
  showToast("Monthly income updated.");
});

$("transactionRows").addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete]");
  if (!button) return;
  const id = button.dataset.delete;
  transactions = transactions.filter(t => String(t.id) !== String(id));
  refresh();
  showToast("Transaction deleted.");
});

$("searchInput").addEventListener("input", renderTransactions);
$("typeFilter").addEventListener("change", renderTransactions);

$("todayLabel").textContent = new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
refresh();
