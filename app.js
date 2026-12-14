const STORAGE_KEY = "expense_budget_tracker_v1";
const BUDGET_KEY = "expense_budget_limit_v1";

const form = document.getElementById("transaction-form");
const typeInput = document.getElementById("type");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const noteInput = document.getElementById("note");
const filterSelect = document.getElementById("filter-category");
const listBody = document.getElementById("transaction-list");
const exportBtn = document.getElementById("export-btn");
const exportXlsxBtn = document.getElementById("export-xlsx-btn");
const chartContainer = document.getElementById("chart-container");

const balanceEl = document.getElementById("total-balance");
const incomeEl = document.getElementById("total-income");
const expenseEl = document.getElementById("total-expense");

const topCategoryEl = document.getElementById("top-category");
const avgExpenseEl = document.getElementById("avg-expense");
const entryCountEl = document.getElementById("entry-count");

const budgetInput = document.getElementById("budget-input");
const saveBudgetBtn = document.getElementById("save-budget-btn");
const budgetStatusEl = document.getElementById("budget-status");
const budgetBarEl = document.getElementById("budget-bar");

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let monthlyBudget = parseFloat(localStorage.getItem(BUDGET_KEY)) || 0;
let chartInstance = null;

if (monthlyBudget > 0) {
  budgetInput.value = monthlyBudget;
}

// Default date field to today
dateInput.valueAsDate = new Date();

function formatINR(num) {
  return "₹" + Number(num).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function saveAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  updateKPIs();
  updateInsights();
  updateBudgetBar();
  renderTable();
  renderChart();
}

function updateKPIs() {
  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const expense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = income - expense;

  balanceEl.textContent = formatINR(balance);
  incomeEl.textContent = formatINR(income);
  expenseEl.textContent = formatINR(expense);
}

function updateInsights() {
  entryCountEl.textContent = transactions.length.toString();

  const expenses = transactions.filter((t) => t.type === "expense");
  if (expenses.length === 0) {
    topCategoryEl.textContent = "-";
    avgExpenseEl.textContent = formatINR(0);
    return;
  }

  const totalExp = expenses.reduce((sum, t) => sum + t.amount, 0);
  avgExpenseEl.textContent = formatINR(totalExp / expenses.length);

  const totalsByCat = {};
  expenses.forEach((t) => {
    totalsByCat[t.category] = (totalsByCat[t.category] || 0) + t.amount;
  });

  const topCat = Object.entries(totalsByCat).sort((a, b) => b[1] - a[1])[0][0];
  topCategoryEl.textContent = topCat;
}

function updateBudgetBar() {
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  const monthExpense = transactions
    .filter((t) => t.type === "expense" && t.date && t.date.startsWith(currentMonth))
    .reduce((sum, t) => sum + t.amount, 0);

  if (monthlyBudget <= 0) {
    budgetStatusEl.textContent = `Spent this month: ${formatINR(monthExpense)} (no budget limit set).`;
    budgetBarEl.style.width = "0%";
    budgetBarEl.style.backgroundColor = "#16a34a";
    return;
  }

  const pct = (monthExpense / monthlyBudget) * 100;
  const clampedWidth = Math.min(pct, 100);
  budgetBarEl.style.width = `${clampedWidth.toFixed(1)}%`;

  if (pct >= 100) {
    budgetBarEl.style.backgroundColor = "#dc2626";
    budgetStatusEl.textContent = `Over budget: ${formatINR(monthExpense)} of ${formatINR(monthlyBudget)} (${pct.toFixed(0)}%)`;
  } else if (pct >= 75) {
    budgetBarEl.style.backgroundColor = "#d97706";
    budgetStatusEl.textContent = `Approaching limit: ${formatINR(monthExpense)} of ${formatINR(monthlyBudget)} (${pct.toFixed(0)}%)`;
  } else {
    budgetBarEl.style.backgroundColor = "#16a34a";
    budgetStatusEl.textContent = `Used ${formatINR(monthExpense)} of ${formatINR(monthlyBudget)} (${pct.toFixed(0)}%)`;
  }
}

function renderTable() {
  const selectedCategory = filterSelect.value;
  const filtered =
    selectedCategory === "All"
      ? transactions
      : transactions.filter((t) => t.category === selectedCategory);

  listBody.innerHTML = "";

  if (filtered.length === 0) {
    listBody.innerHTML = `<tr><td colspan="6">No transactions yet.</td></tr>`;
    return;
  }

  filtered.forEach((t) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${t.date}</td>
      <td>${t.category}</td>
      <td>${t.note || "-"}</td>
      <td>${t.type === "income" ? "Income" : "Expense"}</td>
      <td>${t.type === "income" ? "+" : "-"}${formatINR(t.amount)}</td>
      <td><button type="button" class="btn-secondary" data-id="${t.id}">Delete</button></td>
    `;
    listBody.appendChild(row);
  });
}

function renderFallbackBreakdown(labels, values) {
  const total = values.reduce((sum, v) => sum + v, 0);
  if (total === 0) {
    chartContainer.innerHTML = `<p style="color:#64748b;font-size:0.9rem;">No expenses logged yet.</p>`;
    return;
  }

  const itemsHtml = labels
    .map((label, i) => {
      const amt = values[i];
      const pct = ((amt / total) * 100).toFixed(1);
      return `
        <div style="width:100%;margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;font-size:0.88rem;font-weight:600;margin-bottom:4px;">
            <span>${label}</span>
            <span>${formatINR(amt)} (${pct}%)</span>
          </div>
          <div style="width:100%;height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
            <div style="width:${pct}%;height:100%;background:#2563eb;"></div>
          </div>
        </div>`;
    })
    .join("");

  chartContainer.innerHTML = `<div style="width:100%;">${itemsHtml}</div>`;
}

function renderChart() {
  const expenseByCategory = {};
  transactions
    .filter((t) => t.type === "expense")
    .forEach((t) => {
      expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
    });

  const labels = Object.keys(expenseByCategory);
  const values = Object.values(expenseByCategory);

  if (typeof Chart === "undefined") {
    renderFallbackBreakdown(labels, values);
    return;
  }

  if (!document.getElementById("expense-chart")) {
    chartContainer.innerHTML = `<canvas id="expense-chart"></canvas>`;
  }

  const ctx = document.getElementById("expense-chart").getContext("2d");
  if (chartInstance) {
    chartInstance.destroy();
  }

  chartInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: labels.length ? labels : ["No Expenses Yet"],
      datasets: [
        {
          data: values.length ? values : [1],
          backgroundColor: [
            "#2563eb",
            "#16a34a",
            "#d97706",
            "#dc2626",
            "#7c3aed",
            "#64748b"
          ]
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "right" }
      }
    }
  });
}

function exportToCSV() {
  if (transactions.length === 0) {
    alert("Add at least one transaction before exporting.");
    return;
  }

  const headers = ["Date", "Type", "Category", "Note", "Amount (INR)"];
  const rows = transactions.map((t) => [
    t.date,
    t.type,
    `"${t.category.replace(/"/g, '""')}"`,
    `"${(t.note || "").replace(/"/g, '""')}"`,
    t.amount
  ]);

  const csvContent =
    "data:text/csv;charset=utf-8," +
    [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

  const link = document.createElement("a");
  link.setAttribute("href", encodeURI(csvContent));
  link.setAttribute("download", "expenses_report.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function exportToXLSX() {
  if (transactions.length === 0) {
    alert("Add at least one transaction before exporting.");
    return;
  }

  if (typeof XLSX === "undefined") {
    alert("Excel exporter library did not load. Check your connection and try again.");
    return;
  }

  const sheetData = transactions.map((t) => ({
    Date: t.date,
    Type: t.type === "income" ? "Income" : "Expense",
    Category: t.category,
    Note: t.note || "",
    "Amount (INR)": t.amount
  }));

  const worksheet = XLSX.utils.json_to_sheet(sheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Transactions");
  XLSX.writeFile(workbook, "expenses_report.xlsx");
}

function saveBudgetLimit() {
  const val = parseFloat(budgetInput.value);
  monthlyBudget = !isNaN(val) && val > 0 ? val : 0;
  localStorage.setItem(BUDGET_KEY, monthlyBudget.toString());
  updateBudgetBar();
}

saveBudgetBtn.addEventListener("click", saveBudgetLimit);
budgetInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    saveBudgetLimit();
  }
});

// Move field-by-field on Enter instead of submitting early
amountInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    categoryInput.focus();
  }
});

categoryInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    dateInput.focus();
  }
});

dateInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    noteInput.focus();
  }
});

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const amount = parseFloat(amountInput.value);
  if (isNaN(amount) || amount <= 0) return;

  const newTransaction = {
    id: Date.now().toString(),
    type: typeInput.value,
    amount,
    category: categoryInput.value,
    date: dateInput.value,
    note: noteInput.value.trim()
  };

  transactions.unshift(newTransaction);
  saveAndRender();

  amountInput.value = "";
  noteInput.value = "";
  amountInput.focus();
});

listBody.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-id]");
  if (!btn) return;
  const id = btn.getAttribute("data-id");
  transactions = transactions.filter((t) => t.id !== id);
  saveAndRender();
});

filterSelect.addEventListener("change", renderTable);
exportBtn.addEventListener("click", exportToCSV);
exportXlsxBtn.addEventListener("click", exportToXLSX);

saveAndRender();