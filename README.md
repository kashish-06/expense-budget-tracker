# Expense & Budget Tracker

A responsive, keyboard-friendly personal finance and expense tracking web application built with Vanilla JavaScript, Chart.js, and SheetJS.

**Live Demo:** [https://kashish-06.github.io/expense-budget-tracker/](https://kashish-06.github.io/expense-budget-tracker/)

## Features
- **Live Financial KPIs:** Real-time calculation of Remaining Balance, Total Income, and Total Expenses formatted in INR (`₹`).
- **Automated Spending Insights:** Automatically identifies your top spending category, calculates average expense per entry, and tracks total logged entries.
- **Visual Spending Breakdown:** Interactive doughnut chart powered by Chart.js (with a built-in percentage bar fallback).
- **Transaction Management:** Add, filter by category, and delete transactions with automatic `localStorage` persistence.
- **Keyboard-Centric Entry:** Navigate field-by-field using the `Enter` key for fast data entry.
- **Data Export:** Export your full transaction ledger directly to `.csv` or Excel `.xlsx` format.

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Data Visualization:** Chart.js
- **Spreadsheet Export:** SheetJS (`xlsx`)
- **Storage:** Browser `localStorage`