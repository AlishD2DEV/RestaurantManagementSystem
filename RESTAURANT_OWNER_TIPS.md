# Restaurant Owner Tips

Practical, operational tips for running a restaurant — grounded in a standard restaurant-management book and in the live data currently in this Restaurant Management System (RMS).

- **Book referenced:** Douglas Robert Brown, *The Restaurant Manager's Handbook: How to Set Up, Operate, and Manage a Financially Successful Food Service Operation* (Atlantic Publishing Group). Chapter titles are used because numbering differs between editions.
- **Existing data source:** RMS API snapshot taken on **16 December 2026** for the signed-in admin account. The raw snapshot is summarized in [Part 2](#part-2-tips-from-your-existing-rms-data).
  - *Note:* This snapshot was captured before the synthetic chatbot-test dataset was seeded with `pnpm --dir RestaurantBackend seed:dummy` (12 tables, 10 waiters, 6 categories, 25 items, 4 offers, 48 bills). The more detailed Part 2 guidance still describes what the app showed then; the dummy rows are test data, not real trading history.

---

## Part 1 — Tips referenced to the book

### 1. Cost every menu item before you price it
Know the plate cost (ingredients + a fair share of waste and accompaniments) before setting a selling price. Review cost price whenever supplier prices change; otherwise a "best seller" can quietly become a loss-maker.

- **In this app:** Store both `Cost Price` and `Selling Price` on every item, and watch the dashboard's **Profit / margin** card. Items with a missing or outdated cost price distort profit reports.
- **Book reference:** *The Restaurant Manager's Handbook* — **"Profitable Menu Planning"** and **"Food Cost Controls"**.

### 2. Build a small, focused menu first
A short menu with a few reliable categories is easier to buy for, prep, train staff on, and keep consistent. Add dishes only when the menu is profitable and the kitchen can execute them consistently.

- **In this app:** Create a few categories (e.g. Mains, Snacks, Drinks) and add items under them. The billing item picker and category tabs are driven by this setup.
- **Book reference:** *The Restaurant Manager's Handbook* — **"Profitable Menu Planning"**.

### 3. Control inventory with par levels, receiving checks, and FIFO
Set a minimum stock level for every item, check deliveries against the order, and use older stock first. If you only restock when you notice something is empty, you will run out during peak service.

- **In this app:** Use the **Stock Quantity** field on items. The dashboard's **Stock alerts** card flags sellable items at or below 5 units (including out-of-stock items).
- **Book reference:** *The Restaurant Manager's Handbook* — **"Inventory, Receiving, and Storage"** and **"Purchasing"**.

### 4. Schedule staff to forecast demand, not to habit
Use busy and quiet hours to plan shifts. Overstaffing on quiet afternoons erodes labour margin; understaffing at peak times hurts service and table turnover.

- **In this app:** Check the **Sales by Hour** and **Busiest Hours** cards, and ask Sous *"When are our busiest hours?"*
- **Book reference:** *The Restaurant Manager's Handbook* — **"Control Labor Cost Without Sacrificing Service or Quality"**.

### 5. Manage the dining room and waitstaff with clear measures
Track table occupancy, average service time, and average table time alongside each waiter's sales and served orders. Coach the weakest metric — not just the lowest revenue.

- **In this app:** Dashboard **Floor & Service Tracking** shows occupied tables, utilization, average service time and average table time. Ask Sous *"Which table earns the most?"* or *"Who is our best waiter?"*
- **Book reference:** *The Restaurant Manager's Handbook* — **"Managing the Dining Room and Waitstaff"**.

### 6. Increase order value with suggestive selling and smart offers
Train staff to recommend add-ons and pairings, and run targeted offers in genuinely quiet periods. Do not discount your strongest sellers just to look busy — protect contribution margin.

- **In this app:** Create time-limited **Offers** (percentage or exact amount) on slow movers or quiet dayparts. Ask Sous *"Suggest offers from our sales"* for data-grounded ideas.
- **Book reference:** *The Restaurant Manager's Handbook* — **"Increase Order Amount and Your Bottom Line"**.

### 7. Keep daily bookkeeping and reconcile every sale
Record every sale as a bill, reconcile cash/card collections, and review daily sales against your budget. Small leakage — unpaid orders, unrecorded discounts, wrong prices — adds up quickly.

- **In this app:** Settle every order through **Take Order → Bill Table** so a bill is created. The dashboard's revenue and bill counts come from bills, not from orders alone.
- **Book reference:** *The Restaurant Manager's Handbook* — **"Internal Bookkeeping"** and **"Successful Budgeting and Profit Planning"**.

### 8. Use your POS/reporting system as a management tool
A POS is only as good as its item and price data. Keep categories, short names, prices, cost prices and active flags clean so reports can be trusted; review reports weekly and act on them.

- **In this app:** Use **Items** and **Categories** to maintain master data. Use the dashboard's **Revenue Trend**, **Sales by Category**, **Best Sellers** and **Profit** cards for your weekly review.
- **Book reference:** *The Restaurant Manager's Handbook* — **"Computers and Food Service Operations"**.

### 9. Bring customers back with consistency and follow-up
Retention is cheaper than acquisition. Keep service and food quality consistent, remember regulars, and use loyalty ideas or targeted offers to bring guests back — not blanket discounts.

- **In this app:** Track repeat demand through **Best Sellers** and **Sales by Category**; run retention-oriented offers during slow periods.
- **Book reference:** *The Restaurant Manager's Handbook* — **"How to Keep Customers Coming Back for More"**.

### 10. Audit your own operations regularly
Do a short monthly self-audit: compare theoretical stock usage with actual usage, check discounts/offers actually used, review staff productivity, and compare actual revenue with budget.

- **In this app:** Compare **Profit** (selling price − cost price) with revenue, review **Stock Alerts**, and check waiter and table metrics for anomalies.
- **Book reference:** *The Restaurant Manager's Handbook* — **"Perform an Internal Audit on Restaurant and Bar Operations"**.

---

## Part 2 — Tips from your existing RMS data

### Current data snapshot (16 December 2026)

| Area | Current value | What it means |
| --- | --- | --- |
| Categories | 0 | No menu structure yet |
| Items | 0 | Nothing to sell or track for stock |
| Tables | 1 — Table 1, capacity 4, status Available | Floor plan is barely started |
| Waiter / staff accounts | 0 | No waiter activity or performance data can be recorded |
| Offers | 0 | No promotions running |
| Bills | 0 | No sales recorded yet |
| Revenue (today / month / all time) | 0 / 0 / 0 | Dashboard is empty because no bills exist |
| Profit / margin | 0 / 0% | No bills exist; also no cost prices defined yet |
| Stock alerts | 0 | Not a sign of healthy stock — there are no items to flag |
| Best sellers / Sales by hour | Empty / all zeros | No sales history yet |

### What to do first, based on this data

1. **Start with categories, then items.** You have 0 categories and 0 items, so the billing and take-order screens have nothing to sell. Add categories first, then items with name, short name, selling price, cost price and opening stock quantity.
2. **Fill in cost price from day one.** Profit and margin are calculated as selling price minus cost price. With no cost prices, the profit card will stay at zero even after you start billing.
3. **Add your real waiter accounts.** There are currently 0 staff accounts. Create a login for each waiter so orders and sales can be attributed and **Who is our best waiter?** becomes meaningful.
4. **Add the rest of your tables.** You currently have one table (capacity 4). Add every table from your floor plan so occupancy, utilization and service-time metrics reflect the real dining room.
5. **Run a few real orders through the full flow.** Until you create orders and settle them into bills, revenue, best sellers and sales-by-hour charts will stay at zero. Use **Take Order → Bill Table** for each sale.
6. **Hold off on offers until you have sales history.** With 0 items and 0 bills, there is no data to target discounts at. After roughly 2–4 weeks of billing, ask Sous *"Suggest offers from our sales"* so offers are based on actual slow movers and quiet hours.
7. **Re-check stock alerts after adding items.** The alert card is empty only because no sellable items exist. Keep the 5-unit threshold in mind and restock anything that reaches or falls below it.

> Once you have a few weeks of sales, the most useful dashboard checks are: **Profit / margin** (are prices covering costs?), **Best Sellers** (what to keep in stock?), **Sales by Hour** (when to staff up?), and **Stock Alerts** (what to reorder today?).

---

## Part 3 — A 15-minute weekly owner routine

1. **Bills & revenue:** Review the week's bills and revenue trend; investigate unusually high discounts.
2. **Menu profitability:** Check profit/margin and cost prices on best sellers; reprice anything with a thin margin.
3. **Stock:** Clear stock alerts (`≤ 5 units`); check slow-moving items before reordering.
4. **Floor & team:** Compare tables and waiters by revenue, served orders and average service time.
5. **Promotions:** Check which offers are live and whether they are driving sales in target quiet hours.
6. **Next week's plan:** Choose one action for each weak area (menu, staffing, stock, or promotion).

---

## References and sources

- Brown, Douglas Robert. *The Restaurant Manager's Handbook: How to Set Up, Operate, and Manage a Financially Successful Food Service Operation*. Atlantic Publishing Group. Chapters referenced: "Purchasing"; "Inventory, Receiving, and Storage"; "Profitable Menu Planning"; "Food Cost Controls"; "Computers and Food Service Operations"; "Managing the Dining Room and Waitstaff"; "Increase Order Amount and Your Bottom Line"; "Control Labor Cost Without Sacrificing Service or Quality"; "How to Keep Customers Coming Back for More"; "Internal Bookkeeping"; "Successful Budgeting and Profit Planning"; "Perform an Internal Audit on Restaurant and Bar Operations".
- Additional reading: Fields, Roger. *Restaurant Success by the Numbers: A Money-Guy's Guide to Opening the Next New Hot Spot*, 2nd ed. Ten Speed Press, 2014.
- Live data: RMS API endpoints `/api/dashboard/summary`, `/api/dashboard/profit`, `/api/dashboard/stock-alerts`, `/api/dashboard/best-sellers`, `/api/dashboard/sales-by-hour`, `/api/dashboard/service-metrics`, `/api/table`, `/api/product`, `/api/category`, `/api/offer`, `/api/staff`, `/api/bill` (snapshot: 16 December 2026).
