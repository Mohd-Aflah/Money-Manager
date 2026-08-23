import { storage } from "./storage";
const uuidv4 = () => crypto.randomUUID();

// Local storage keys
const KEYS = {
  TRANSACTIONS: "mm_local_transactions",
  BUDGETS: "mm_local_budgets",
  BILLS: "mm_local_bills",
  GROUPS: "mm_local_groups",
  CATEGORIES: "mm_local_categories",
  NOTIFICATIONS: "mm_local_notifications",
  DASHBOARD: "mm_local_dashboard",
};

// ---- DEMO DATA SEEDING ----
export function seedDemoData(force = false) {
  const SEED_KEY = "mm_demo_seeded_v2";
  if (!force && localStorage.getItem(SEED_KEY)) return;

  const now = new Date();
  const d = (daysAgo: number) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - daysAgo);
    return dt.toISOString().slice(0, 10);
  };

  // Accounts
  const accounts = [
    { id: "acc1", name: "Main Checking", type: "checking", balance: 3850.00, currency: "USD", color: "#a855f7", icon: "landmark" },
    { id: "acc2", name: "Savings Account", type: "savings", balance: 12500.00, currency: "USD", color: "#06b6d4", icon: "piggy-bank" },
  ];
  const cards = [
    { id: "card1", name: "Visa Credit Card", type: "credit", balance: -450.00, limit: 5000, currency: "USD", color: "#f59e0b", icon: "credit-card" },
  ];
  localStorage.setItem("mm_accounts", JSON.stringify(accounts));
  localStorage.setItem("mm_cards", JSON.stringify(cards));

  // Categories (also sets via storage key)
  const cats = [
    { id: 1, type: "income", name: "Salary", icon: "briefcase" },
    { id: 2, type: "expense", name: "Food & Dining", icon: "coffee" },
    { id: 3, type: "expense", name: "Transport", icon: "car" },
    { id: 4, type: "expense", name: "Shopping", icon: "shopping-bag" },
    { id: 5, type: "expense", name: "Utilities", icon: "zap" },
    { id: 6, type: "expense", name: "Health", icon: "heart" },
    { id: 7, type: "expense", name: "Entertainment", icon: "tv" },
    { id: 8, type: "income", name: "Freelance", icon: "laptop" },
    { id: 9, type: "expense", name: "Rent", icon: "home" },
    { id: 10, type: "expense", name: "Subscriptions", icon: "repeat" },
  ];
  localStorage.setItem("mm_local_categories", JSON.stringify(cats));

  // Transactions
  const transactions = [
    { id: "t1", type: "income", amount: 4500, description: "Monthly Salary", categoryId: 1, category: cats[0], date: d(1), accountId: "acc1" },
    { id: "t2", type: "expense", amount: 1200, description: "Rent Payment", categoryId: 9, category: cats[8], date: d(2), accountId: "acc1" },
    { id: "t3", type: "expense", amount: 85.50, description: "Grocery Shopping", categoryId: 2, category: cats[1], date: d(3), accountId: "acc1" },
    { id: "t4", type: "expense", amount: 45.00, description: "Uber Rides", categoryId: 3, category: cats[2], date: d(4), accountId: "card1" },
    { id: "t5", type: "expense", amount: 120.00, description: "Online Shopping", categoryId: 4, category: cats[3], date: d(5), accountId: "card1" },
    { id: "t6", type: "expense", amount: 65.00, description: "Electricity Bill", categoryId: 5, category: cats[4], date: d(7), accountId: "acc1" },
    { id: "t7", type: "income", amount: 800, description: "Freelance Project", categoryId: 8, category: cats[7], date: d(8), accountId: "acc1" },
    { id: "t8", type: "expense", amount: 35.00, description: "Netflix & Spotify", categoryId: 10, category: cats[9], date: d(10), accountId: "card1" },
    { id: "t9", type: "expense", amount: 55.00, description: "Doctor Visit", categoryId: 6, category: cats[5], date: d(12), accountId: "acc1" },
    { id: "t10", type: "expense", amount: 90.00, description: "Dinner with Friends", categoryId: 7, category: cats[6], date: d(14), accountId: "card1" },
    { id: "t11", type: "income", amount: 200, description: "Cashback Reward", categoryId: 1, category: cats[0], date: d(15), accountId: "acc1" },
    { id: "t12", type: "expense", amount: 28.00, description: "Coffee & Snacks", categoryId: 2, category: cats[1], date: d(16), accountId: "acc1" },
  ];
  localStorage.setItem("mm_local_transactions", JSON.stringify(transactions));

  // Bills
  const bills = [
    { id: "b1", name: "Monthly Rent", amount: 1200, category: "Rent", dueDate: d(-5), status: "pending", isRecurring: true, frequency: "monthly" },
    { id: "b2", name: "Electricity", amount: 65, category: "Utilities", dueDate: d(-2), status: "pending", isRecurring: true, frequency: "monthly" },
    { id: "b3", name: "Internet Plan", amount: 45, category: "Utilities", dueDate: d(3), status: "pending", isRecurring: true, frequency: "monthly" },
    { id: "b4", name: "Netflix", amount: 15.99, category: "Entertainment", dueDate: d(7), status: "pending", isRecurring: true, frequency: "monthly" },
    { id: "b5", name: "Gym Membership", amount: 35, category: "Health", dueDate: d(10), status: "pending", isRecurring: true, frequency: "monthly" },
  ];
  localStorage.setItem("mm_local_bills", JSON.stringify(bills));

  // Budgets (current month)
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const budgets = [
    { id: "bg1", name: "Food & Dining", amount: 400, categoryId: 2, month, year },
    { id: "bg2", name: "Transport", amount: 200, categoryId: 3, month, year },
    { id: "bg3", name: "Shopping", amount: 300, categoryId: 4, month, year },
    { id: "bg4", name: "Entertainment", amount: 150, categoryId: 7, month, year },
  ];
  localStorage.setItem("mm_local_budgets", JSON.stringify(budgets));

  // Piggy Bank goals
  const piggyBanks = [
    { id: "pg1", name: "Vacation Fund", targetAmount: 5000, currentAmount: 1250, currency: "USD", color: "#a855f7", targetDate: d(-120) },
    { id: "pg2", name: "Emergency Fund", targetAmount: 10000, currentAmount: 4200, currency: "USD", color: "#06b6d4", targetDate: d(-365) },
    { id: "pg3", name: "New Laptop", targetAmount: 1500, currentAmount: 800, currency: "USD", color: "#f59e0b", targetDate: d(-60) },
  ];
  localStorage.setItem("mm_piggy_bank", JSON.stringify(piggyBanks));

  localStorage.setItem(SEED_KEY, "1");
}


function getTable(key: string) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTable(key: string, data: any[]) {
  storage.setItem(key, JSON.stringify(data));
}

// Ensure default categories exist
function getCategories() {
  let cats = getTable(KEYS.CATEGORIES);
  if (cats.length === 0) {
    cats = [
      { id: 1, type: "income", name: "Salary", icon: "briefcase" },
      { id: 2, type: "expense", name: "Food", icon: "coffee" },
      { id: 3, type: "expense", name: "Transport", icon: "car" },
      { id: 4, type: "expense", name: "Shopping", icon: "shopping-bag" },
      { id: 5, type: "expense", name: "Utilities", icon: "zap" },
      { id: 6, type: "expense", name: "Health", icon: "heart" },
      { id: 7, type: "expense", name: "Entertainment", icon: "tv" },
      { id: 8, type: "income", name: "Freelance", icon: "laptop" },
    ];
    saveTable(KEYS.CATEGORIES, cats);
  }
  return cats;
}

function computeBudgets(month: number, year: number) {
  const budgets: any[] = getTable(KEYS.BUDGETS);
  const tx: any[] = getTable(KEYS.TRANSACTIONS);
  const cats = getCategories();

  // filter to this month/year
  const filtered = budgets.filter((b: any) => {
    const bm = b.month != null ? Number(b.month) : null;
    const by = b.year != null ? Number(b.year) : null;
    return bm === month && by === year;
  });

  return filtered.map((b: any) => {
    // calculate spent: sum expenses in this month/year for this category (or all if no cat)
    const spent = tx
      .filter((t: any) => {
        if (t.type !== "expense") return false;
        const d = new Date(t.date);
        if (d.getMonth() + 1 !== month || d.getFullYear() !== year) return false;
        if (b.categoryId) return Number(t.categoryId) === Number(b.categoryId);
        return true;
      })
      .reduce((acc: number, t: any) => acc + Number(t.amount), 0);

    const amount = Number(b.amount);
    const remaining = Math.max(0, amount - spent);
    const percentage = amount > 0 ? (spent / amount) * 100 : 0;
    const category = b.categoryId ? cats.find((c: any) => c.id == b.categoryId) : null;

    return {
      ...b,
      spent,
      remaining,
      percentage,
      category,
    };
  });
}

export function handleLocalMock(method: string, url: string, body?: any) {
  // ---- SESSIONS (local fallback - return empty array) ----
  if (url.includes("/api/users/sessions")) {
    if (method === "DELETE") return { success: true };
    return [];
  }

  if (url.includes("/api/sessions")) {
    return [];
  }

  // ---- CATEGORIES ----
  if (url.includes("/api/categories")) {
    const cats = getCategories();
    // Filter by type if provided
    const urlObj = new URL(url, "http://localhost");
    const type = urlObj.searchParams.get("type");
    if (method === "GET") {
      return type ? cats.filter((c: any) => c.type === type) : cats;
    }
    if (method === "POST") {
      const newCat = {
        ...body,
        id: Date.now(),
        createdAt: new Date().toISOString(),
      };
      const updated = [...cats, newCat];
      saveTable(KEYS.CATEGORIES, updated);
      return newCat;
    }
    if (method === "DELETE") {
      const idStr = url.split("/api/categories/")[1];
      const remaining = cats.filter((c: any) => String(c.id) !== String(idStr));
      saveTable(KEYS.CATEGORIES, remaining);
      return { success: true };
    }
    return cats;
  }

  // ---- DASHBOARD endpoints ----
  if (url.includes("/api/dashboard/summary")) {
    const tx = getTable(KEYS.TRANSACTIONS);
    const bills = getTable(KEYS.BILLS);
    const balance = tx.reduce((acc: number, t: any) => acc + (t.type === "income" ? t.amount : -t.amount), 0);
    const income = tx.filter((t: any) => t.type === "income").reduce((acc: number, t: any) => acc + t.amount, 0);
    const expenses = tx.filter((t: any) => t.type === "expense").reduce((acc: number, t: any) => acc + t.amount, 0);
    const pendingBills = bills.filter((b: any) => b.status === "pending").length;
    const overdueBills = bills.filter((b: any) => b.status === "overdue").length;
    return { balance, totalIncome: income, totalExpenses: expenses, savingsGoal: 0, netSavings: income - expenses, savingsRate: income > 0 ? ((income - expenses) / income) * 100 : 0, pendingBills, investmentValue: 0, budgetUsed: 0, budgetTotal: 0, overdueBills };
  }

  if (url.includes("/api/dashboard/trends")) {
    return [];
  }

  if (url.includes("/api/dashboard/category-breakdown")) {
    const tx = getTable(KEYS.TRANSACTIONS);
    const cats = getCategories();
    const expenses = tx.filter((t: any) => t.type === "expense");
    const totalExpenses = expenses.reduce((acc: number, t: any) => acc + Number(t.amount), 0);
    const grouped: Record<string, number> = {};
    for (const t of expenses) {
      const key = t.categoryId ? String(t.categoryId) : "uncategorized";
      grouped[key] = (grouped[key] || 0) + Number(t.amount);
    }
    return Object.entries(grouped).map(([catId, total]) => {
      const cat = cats.find((c: any) => String(c.id) === catId);
      const percentage = totalExpenses > 0 ? (total / totalExpenses) * 100 : 0;
      return { categoryId: catId, categoryName: cat?.name ?? "Other", total, amount: total, percentage, count: expenses.filter((t: any) => String(t.categoryId) === catId).length };
    });
  }

  if (url.includes("/api/dashboard/recent-transactions")) {
    const tx = getTable(KEYS.TRANSACTIONS);
    return tx.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10);
  }

  if (url.includes("/api/dashboard/upcoming-bills")) {
    const bills = getTable(KEYS.BILLS);
    const now = new Date();
    return bills
      .filter((b: any) => b.status === "pending")
      .sort((a: any, b: any) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      .slice(0, 5);
  }

  // legacy fallback just in case
  if (url.includes("/api/dashboard") && !url.includes("/api/dashboard/")) {
    return { balance: 0, totalIncome: 0, totalExpenses: 0, savingsGoal: 0 };
  }

  // ---- PROFILE ----
  if (url.includes("/api/users/me") || url.includes("/api/users/profile")) {
    const user = storage.getItem("mm_user");
    return user ? JSON.parse(user) : { id: "local", name: "Local User", email: "local@example.com", currency: "USD" };
  }

  // ---- BUDGETS ----
  if (url.includes("/api/budgets")) {
    const urlObj = new URL(url, "http://localhost");
    const month = urlObj.searchParams.get("month");
    const year = urlObj.searchParams.get("year");

    if (method === "GET" && !url.match(/\/api\/budgets\/[^?]+/)) {
      // list
      const m = month ? Number(month) : new Date().getMonth() + 1;
      const y = year ? Number(year) : new Date().getFullYear();
      return computeBudgets(m, y);
    }

    if (method === "POST") {
      const budgets = getTable(KEYS.BUDGETS);
      const newBudget = {
        ...body,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
      };
      budgets.push(newBudget);
      saveTable(KEYS.BUDGETS, budgets);
      return newBudget;
    }

    if (method === "DELETE") {
      const idStr = url.split("/api/budgets/")[1]?.split("?")[0];
      const budgets = getTable(KEYS.BUDGETS).filter((b: any) => String(b.id) !== String(idStr));
      saveTable(KEYS.BUDGETS, budgets);
      return { success: true };
    }

    return [];
  }

  // ---- BILLS ----
  if (url.includes("/api/bills")) {
    const urlObj = new URL(url, "http://localhost");
    const status = urlObj.searchParams.get("status");

    if (method === "GET" && !url.match(/\/api\/bills\/[^?]+/)) {
      // list
      let bills = getTable(KEYS.BILLS);
      // Auto-update overdue status
      const now = new Date();
      bills = bills.map((b: any) => {
        if (b.status === "pending" && new Date(b.dueDate) < now) {
          return { ...b, status: "overdue" };
        }
        return b;
      });
      saveTable(KEYS.BILLS, bills);
      if (status) bills = bills.filter((b: any) => b.status === status);
      return bills;
    }

    if (method === "POST" && url.includes("/pay")) {
      const idStr = url.split("/api/bills/")[1]?.split("/pay")[0];
      const bills = getTable(KEYS.BILLS);
      const idx = bills.findIndex((b: any) => String(b.id) === String(idStr));
      if (idx !== -1) {
        bills[idx] = { ...bills[idx], status: "paid", paidAt: new Date().toISOString() };
        saveTable(KEYS.BILLS, bills);
        return bills[idx];
      }
      return { success: true };
    }

    if (method === "POST") {
      const bills = getTable(KEYS.BILLS);
      const newBill = {
        ...body,
        id: Date.now().toString(),
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      bills.push(newBill);
      saveTable(KEYS.BILLS, bills);
      return newBill;
    }

    if (method === "DELETE") {
      const idStr = url.split("/api/bills/")[1]?.split("?")[0];
      const bills = getTable(KEYS.BILLS).filter((b: any) => String(b.id) !== String(idStr));
      saveTable(KEYS.BILLS, bills);
      return { success: true };
    }

    return [];
  }

  // ---- TRANSACTIONS ----
  if (url.includes("/api/transactions")) {
    const urlObj = new URL(url, "http://localhost");
    const page = Number(urlObj.searchParams.get("page") ?? "1");
    const limit = Number(urlObj.searchParams.get("limit") ?? "20");
    const search = urlObj.searchParams.get("search") ?? "";
    const type = urlObj.searchParams.get("type") ?? "";

    if (method === "GET" && !url.match(/\/api\/transactions\/[^?]+/)) {
      let tx: any[] = getTable(KEYS.TRANSACTIONS);
      if (search) tx = tx.filter((t: any) => t.description?.toLowerCase().includes(search.toLowerCase()));
      if (type) tx = tx.filter((t: any) => t.type === type);
      tx = tx.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
      const total = tx.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const data = tx.slice((page - 1) * limit, page * limit);
      return { data, total, page, limit, totalPages };
    }

    if (method === "POST") {
      const tx = getTable(KEYS.TRANSACTIONS);
      const cats = getCategories();
      const newTx = {
        ...body,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
      };
      if (newTx.categoryId) {
        newTx.category = cats.find((c: any) => c.id == newTx.categoryId) ?? null;
      }
      tx.push(newTx);
      saveTable(KEYS.TRANSACTIONS, tx);
      return newTx;
    }

    if (method === "DELETE") {
      const idStr = url.split("/api/transactions/")[1]?.split("?")[0];
      const tx = getTable(KEYS.TRANSACTIONS).filter((t: any) => String(t.id) !== String(idStr));
      saveTable(KEYS.TRANSACTIONS, tx);
      return { success: true };
    }

    return { data: [], total: 0, page: 1, limit: 20, totalPages: 1 };
  }

  // ---- NOTIFICATIONS ----
  if (url.includes("/api/notifications")) {
    const dismissedKey = "mm_global_dismissed_notifications";
    let dismissed = [];
    try { dismissed = JSON.parse(window.localStorage.getItem(dismissedKey) || "[]"); } catch (e) {}

    // When marking as read / dismissing
    if (method === "PATCH" || method === "DELETE") {
      const match = url.match(/\/api\/notifications\/(.+)/);
      if (match && match[1]) {
        dismissed.push(match[1]);
        window.localStorage.setItem(dismissedKey, JSON.stringify(dismissed));
      }
      return { success: true };
    }

    if (method === "GET") {
      try {
        const profilesStr = window.localStorage.getItem("mm_profiles");
        const profiles = profilesStr ? JSON.parse(profilesStr) : [];
        let allNotifications: any[] = [];
        const today = new Date().getTime();
        
        profiles.forEach((p: any) => {
           // Skip if profile has notifications disabled
           if (p.notificationsEnabled === false) return;
           
           const profileId = p.id;
           const billsStr = window.localStorage.getItem(`mm_${profileId}_bills`);
           if (billsStr) {
             const bills = JSON.parse(billsStr);
             bills.forEach((b: any) => {
               if (!b.nextDueDate || b.status === "paid") return;
               const due = new Date(b.nextDueDate).getTime();
               const diffDays = (due - today) / (1000 * 60 * 60 * 24);
               
               let type = null;
               let title = "";
               let msg = "";
               let notifId = `notif-${profileId}-bill-${b.id}-${b.nextDueDate}`;

               if (diffDays < 0) {
                 type = "alert";
                 title = `Overdue Bill (${p.name})`;
                 msg = `"${b.name}" for ${b.amount} ${p.currency} was due on ${b.nextDueDate}.`;
               } else if (diffDays <= 3) {
                 type = "info";
                 title = `Upcoming Bill (${p.name})`;
                 msg = `"${b.name}" for ${b.amount} ${p.currency} is due on ${b.nextDueDate}.`;
               }

               if (type && !dismissed.includes(notifId)) {
                 allNotifications.push({
                   id: notifId,
                   title,
                   message: msg,
                   type,
                   createdAt: new Date().toISOString()
                 });
               }
             });
           }
        });
        return allNotifications.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      } catch (e) {
        return [];
      }
    }
    return { success: true };
  }

  // Generic CRUD fallback
  const routeMatch = url.match(/\/api\/([a-z]+)\/?([a-zA-Z0-9_-]+)?/);
  if (!routeMatch) return null;
  const tableKey = "mm_local_" + routeMatch[1];
  const id = routeMatch[2];

  let table = getTable(tableKey);

  if (method === "GET") {
    if (id) {
      return table.find((t: any) => t.id == id) || null;
    }
    return { data: table, total: table.length, page: 1, limit: 100, totalPages: 1 };
  }

  if (method === "POST") {
    const newRecord = { ...body, id: Date.now().toString(), createdAt: new Date().toISOString() };
    table.push(newRecord);
    saveTable(tableKey, table);
    return newRecord;
  }

  if (method === "PATCH" || method === "PUT") {
    const idx = table.findIndex((t: any) => t.id == id);
    if (idx !== -1) {
      table[idx] = { ...table[idx], ...body, updatedAt: new Date().toISOString() };
      saveTable(tableKey, table);
      return table[idx];
    }
  }

  if (method === "DELETE") {
    table = table.filter((t: any) => t.id != id);
    saveTable(tableKey, table);
    return { success: true };
  }

  return { data: [], total: 0, page: 1, limit: 100, totalPages: 1 };
}
