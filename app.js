const STORAGE_KEY = "expense_budget_tracker_v1";

const form = document.getElementById("transaction-form");
const typeInput = document.getElementById("type");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const noteInput = document.getElementById("note");
const filterSelect = document.getElementById("filter-category");
const listBody = document.getElementById("transaction-list");
const exportBtn = document.getElementById("export-btn");

const balanceEl = document.getElementById("total-balance");
const incomeEl = document.getElementById("total-income");
const expenseEl = document.getElementById("total-expense");

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let chartInstance = null;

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

function renderChart() {
  if (typeof Chart === "undefined") return;

  const expenseByCategory = {};
  transactions
    .filter((t) => t.type === "expense")
    .forEach((t) => {
      expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
    });

  const labels = Object.keys(expenseByCategory);
  const values = Object.values(expenseByCategory);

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

saveAndRender();