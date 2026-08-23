// Replaced backend hooks with local storage logic.
import { formatCurrency, formatDate } from "@/lib/api";
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  ArrowUpRight,
  ArrowDownRight,
  Receipt,
  TrendingUp,
  Eye,
  EyeOff,
  Target,
  Filter,
  ArrowRightLeft,
  Landmark,
  CreditCard,
  Wallet,
  PieChart as PieChartIcon
} from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { usePrivacy } from "@/lib/PrivacyContext";
import { storage, getActiveProfile } from "@/lib/storage";
import { useLocation } from "wouter";

const PIE_COLORS = [
  "#10b981", // Emerald 500
  "#059669", // Emerald 600
  "#34d399", // Emerald 400
  "#a1a1aa", // Zinc 400
  "#71717a", // Zinc 500
  "#52525b", // Zinc 600
  "#3f3f46", // Zinc 700
  "#e4e4e7", // Zinc 200
];

function Bubble({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bubble rounded-[22px] card-hover-lift ${className}`}>
      {children}
    </div>
  );
}

function StatCard({ label, value, sub, icon: Icon, color }: any) {
  return (
    <Bubble>
      <div className="p-5">
        <div
          className="h-10 w-10 rounded-2xl flex items-center justify-center mb-3"
          style={{ background: `${color}1a` }}
        >
          <Icon className="h-5 w-5" style={{ color }} />
        </div>
        <p
          className="text-[22px] font-bold"
          style={{ color: "var(--c-text)", letterSpacing: "-0.4px" }}
        >
          {value}
        </p>
        <p
          className="text-[12px] font-medium mt-1"
          style={{ color: "var(--c-muted)" }}
        >
          {label}
        </p>
        {sub && (
          <p className="text-[11px] mt-0.5" style={{ color }}>
            {sub}
          </p>
        )}
      </div>
    </Bubble>
  );
}

function useLocalDashboardData() {
  const [data, setData] = useState<any>({ summary: null, trends: [], breakdown: [], recentTxs: [], upcomingBills: [] });

  useEffect(() => {
    const load = () => {
      try {
        let txs = [];
        let bills = [];
        let budgets = [];
        let accounts = [];
        let cats = [];
        try { txs = JSON.parse(storage.getItem("mm_local_transactions") || "[]"); } catch(e){}
        try { bills = JSON.parse(storage.getItem("mm_local_bills") || "[]"); } catch(e){}
        try { budgets = JSON.parse(storage.getItem("mm_local_budgets") || "[]"); } catch(e){}
        try { accounts = JSON.parse(storage.getItem("mm_accounts") || "[]"); } catch(e){}
        try { cats = JSON.parse(storage.getItem("mm_local_categories") || "[]"); } catch(e){}

        txs = Array.isArray(txs) ? txs : [];
        bills = Array.isArray(bills) ? bills : [];
        budgets = Array.isArray(budgets) ? budgets : [];
        accounts = Array.isArray(accounts) ? accounts : [];
        cats = Array.isArray(cats) ? cats : [];

        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        // Summary
        let income = 0;
        let expenses = 0;
        txs.forEach((tx:any) => {
          if (!tx) return;
          const d = new Date(tx.date);
          if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
            if (tx.type === "income") income += Number(tx.amount || 0);
            if (tx.type === "expense") expenses += Number(tx.amount || 0);
          }
        });
        
        let portValue = 0;
        accounts.forEach((a:any) => {
          if (a) portValue += Number(a.balance || 0);
        });

        let budgetTotal = 0;
        let budgetUsed = 0;
        budgets.forEach((b:any) => {
          if (!b) return;
          budgetTotal += Number(b.amount || 0);
          budgetUsed += Number(b.spent || 0);
        });

        const pendingBills = bills.filter((b:any) => b && b.status !== "paid");
        const overdueBills = pendingBills.filter((b:any) => b && new Date(b.dueDate).getTime() < now.getTime());

        const summary = {
          netSavings: income - expenses,
          totalIncome: income,
          totalExpenses: expenses,
          savingsRate: income > 0 ? ((income - expenses) / income) * 100 : 0,
          pendingBills: pendingBills.length,
          investmentValue: portValue,
          budgetTotal,
          budgetUsed,
          overdueBills: overdueBills.length
        };

        // Breakdown
        const bdMap: Record<string, number> = {};
        txs.forEach((tx:any) => {
          if (!tx) return;
          if (tx.type === "expense") {
            const cat = tx.categoryId || tx.category || "Uncategorized";
            bdMap[cat] = (bdMap[cat] || 0) + Number(tx.amount || 0);
          }
        });
        const bdTotal = Object.values(bdMap).reduce((a, b) => a + b, 0);
        const catMap = Object.fromEntries(cats.map((c:any) => [c?.id || "unknown", c?.name || "Unknown"]));
        const breakdown = Object.entries(bdMap).map(([id, amt]) => ({
          categoryName: catMap[id] || id,
          amount: amt,
          percentage: bdTotal > 0 ? (amt / bdTotal) * 100 : 0
        })).sort((a, b) => b.amount - a.amount);

        // Trends
        const validTxs = txs.filter(t => t && t.date);
        let oldestDate = now;
        if (validTxs.length > 0) {
          const dates = validTxs.map(t => new Date(t.date).getTime()).filter(t => !isNaN(t));
          if (dates.length > 0) {
            oldestDate = new Date(Math.min(...dates));
          }
        }
        
        let monthsDiff = (now.getFullYear() - oldestDate.getFullYear()) * 12 + (now.getMonth() - oldestDate.getMonth());
        monthsDiff = Math.max(0, Math.min(5, monthsDiff)); // Max 6 months (0 to 5)

        const trends = [];
        for (let i = monthsDiff; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const monthName = d.toLocaleString('default', { month: 'short' });
          let inc = 0, exp = 0;
          txs.forEach((tx:any) => {
            if (!tx) return;
            const td = new Date(tx.date);
            if (td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear()) {
              if (tx.type === "income") inc += Number(tx.amount || 0);
              if (tx.type === "expense") exp += Number(tx.amount || 0);
            }
          });
          trends.push({ month: monthName, income: inc, expenses: exp });
        }

        // Recent Txs
        const recentTxs = [...txs].filter(Boolean).sort((a:any, b:any) => new Date(b?.date).getTime() - new Date(a?.date).getTime() || b?.id - a?.id);
        
        setData({ summary, breakdown, trends, recentTxs, upcomingBills: pendingBills });
      } catch (err) {
        console.error("Dashboard calculation error:", err);
        // Fallback to zeros so the UI at least renders instead of blanking out entirely
        setData({ 
          summary: { netSavings: 0, totalIncome: 0, totalExpenses: 0, savingsRate: 0, pendingBills: 0, investmentValue: 0, budgetTotal: 0, budgetUsed: 0, overdueBills: 0 },
          breakdown: [], 
          trends: [], 
          recentTxs: [], 
          upcomingBills: [] 
        });
      }
    };

    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);

  return data;
}

export default function Dashboard() {
  const { isPrivacyMode, togglePrivacyMode } = usePrivacy();
  const { summary, trends, breakdown, recentTxs, upcomingBills } = useLocalDashboardData();
  const sumLoading = summary === null;
  const [piggyBank, setPiggyBank] = useState<any[]>([]);
  const [defaultAccount, setDefaultAccount] = useState<any>(null);
  const [txFilter, setTxFilter] = useState("all");
  const [, setLocation] = useLocation();

  const filteredTxs = useMemo(() => {
    if (!Array.isArray(recentTxs)) return [];
    const now = new Date();
    const filtered = recentTxs.filter((tx: any) => {
      if (txFilter === "all") return true;
      const txDate = new Date(tx.date);
      if (txFilter === "daily") {
        return txDate.getDate() === now.getDate() && txDate.getMonth() === now.getMonth() && txDate.getFullYear() === now.getFullYear();
      } else if (txFilter === "weekly") {
        const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return txDate >= oneWeekAgo;
      } else if (txFilter === "monthly") {
        return txDate.getMonth() === now.getMonth() && txDate.getFullYear() === now.getFullYear();
      } else if (txFilter === "yearly") {
        return txDate.getFullYear() === now.getFullYear();
      }
      return true;
    });
    return filtered.sort((a: any, b: any) => {
      const dateDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
      if (dateDiff === 0) return b.id - a.id;
      return dateDiff;
    });
  }, [recentTxs, txFilter]);

  useEffect(() => {
    try {
      const pb = JSON.parse(storage.getItem("mm_piggy_bank") || "[]");
      setPiggyBank(Array.isArray(pb) ? pb : []);
      let accs = JSON.parse(storage.getItem("mm_accounts") || "[]");
      let crds = JSON.parse(storage.getItem("mm_cards") || "[]");
      accs = Array.isArray(accs) ? accs : [];
      crds = Array.isArray(crds) ? crds : [];
      
      const defA = accs.find((a:any) => a.isDefault);
      const defC = crds.find((c:any) => c.isDefault);
      setDefaultAccount(defA || defC || accs[0] || crds[0] || null);
    } catch(e) {}
  }, []);

  const user = (JSON.parse(storage.getItem("mm_user") || "{}") || {});
  const activeProfile = getActiveProfile();
  const currency = activeProfile.currency ?? user?.currency ?? "USD";
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const tooltipStyle = {
    background: "var(--c-modal)",
    backdropFilter: "blur(20px)",
    border: "1px solid var(--c-modal-border)",
    borderRadius: "14px",
    fontSize: "12px",
    fontFamily: "inherit",
    color: "var(--c-text)",
    boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
  };

  return (
    <div className="page-bg pb-10">
      <div className="px-5 pt-6 pb-4">
        <p
          className="text-[13px] font-medium"
          style={{ color: "var(--c-muted)" }}
        >
          {greeting}
        </p>
        <h1
          className="text-[26px] font-bold mt-0.5"
          style={{ color: "var(--c-text)", letterSpacing: "-0.5px" }}
        >
          {user?.name?.split(" ")[0] ?? "Dashboard"} 👋
        </h1>
      </div>

      {/* Quick Navigation Cards */}
      <div className="flex gap-2.5 overflow-x-auto px-5 mb-5 hide-scrollbar pb-1" style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
        {[
          { name: "Transactions", icon: ArrowRightLeft, path: "/transactions", color: "#3b82f6" },
          { name: "Accounts", icon: Landmark, path: "/accounts", color: "#10b981" },
          { name: "Bills", icon: Receipt, path: "/bills", color: "#f59e0b" },
          { name: "Budgets", icon: PieChartIcon, path: "/budgets", color: "#8b5cf6" },
          { name: "Piggy Bank", icon: Target, path: "/piggy-bank", color: "#ec4899" },
        ].map(item => (
          <button
            key={item.name}
            onClick={() => setLocation(item.path)}
            className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl flex-shrink-0 min-w-[72px] transition-transform active:scale-95"
            style={{ background: "var(--c-surface)", border: "1px solid var(--c-divider)" }}
          >
            <div className="w-10 h-10 rounded-full flex items-center justify-center mb-0.5" style={{ background: `${item.color}15`, color: item.color }}>
              <item.icon className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--c-text)" }}>{item.name}</span>
          </button>
        ))}
      </div>

      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
      `}</style>

      {/* Hero balance */}
      {defaultAccount && (
        <div className="px-5 mb-4 animate-slideInUp">
          <div
            className="rounded-[28px] p-6 relative overflow-hidden card-hover-lift"
            style={{
              background: defaultAccount.limit ? "linear-gradient(135deg, #1e1e1e 0%, #2d2d2d 100%)" : "linear-gradient(135deg, var(--c-accent-solid) 0%, #4c1d95 100%)",
              backdropFilter: "blur(40px)",
              border: "1px solid rgba(255,255,255,0.1)",
              boxShadow: "0 12px 40px rgba(0,0,0,0.15)",
            }}
          >
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none opacity-20" style={{ background: "radial-gradient(circle, white 0%, transparent 70%)", transform: "translate(20%, -30%)" }} />
            
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg" style={{ background: "rgba(255,255,255,0.15)" }}>
                  {defaultAccount.limit ? <CreditCard className="w-4 h-4 text-white" /> : <Landmark className="w-4 h-4 text-white" />}
                </div>
                <p className="text-[14px] font-medium text-white/90">
                  {defaultAccount.name} {defaultAccount.isDefault ? "(Default)" : ""}
                </p>
              </div>
              <button aria-label={isPrivacyMode ? "Show balances" : "Hide balances"} onClick={togglePrivacyMode} className="text-white hover:text-white/80 transition-colors">
                {isPrivacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            
            <p className="text-[12px] font-medium text-white/70 uppercase tracking-wider mb-1">
              {defaultAccount.limit ? "Outstanding Balance" : "Available Balance"}
            </p>
            <p className="text-[36px] font-bold text-white leading-none tracking-tight mb-4">
              {isPrivacyMode ? "******" : formatCurrency(defaultAccount.balance, defaultAccount.currency)}
            </p>

            {defaultAccount.limit > 0 && (
              <div>
                <div className="flex justify-between text-[11px] font-medium text-white/70 mb-1.5">
                  <span>Credit Limit: {formatCurrency(defaultAccount.limit, defaultAccount.currency)}</span>
                  <span>{((defaultAccount.balance / defaultAccount.limit) * 100).toFixed(0)}% Utilized</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.2)" }}>
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, (defaultAccount.balance / defaultAccount.limit) * 100)}%`, background: (defaultAccount.balance / defaultAccount.limit) > 0.8 ? "#FF3B30" : "white" }} />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {!sumLoading && summary && (
        <div className="px-5 mb-5 animate-slideInUp">
          <div
            className="rounded-[28px] p-6 relative overflow-hidden card-hover-lift"
            style={{
              background: "var(--c-accent)",
              backdropFilter: "blur(40px)",
              WebkitBackdropFilter: "blur(40px)",
              border: "1px solid rgba(255,255,255,0.1)",
              boxShadow: "0 16px 56px rgba(16,185,129,0.15), 0 4px 16px rgba(0,0,0,0.1)",
            }}
          >
            <div
              className="absolute -top-12 -right-12 w-48 h-48 rounded-full pointer-events-none"
              style={{
                background: "radial-gradient(circle,rgba(255,255,255,0.15) 0%,transparent 70%)",
              }}
            />
            <div
              className="absolute -bottom-10 -left-10 w-36 h-36 rounded-full pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle,rgba(255,255,255,0.06) 0%,transparent 70%)",
              }}
            />
            <div className="flex items-center justify-between mb-1">
              <p className="text-[13px] font-medium text-white">
                Net Savings ·{" "}
                {new Date().toLocaleString("default", {
                  month: "long",
                  year: "numeric",
                })}
              </p>
              <button 
                aria-label={isPrivacyMode ? "Show balances" : "Hide balances"}
                onClick={togglePrivacyMode} 
                className="text-white hover:text-white/80 transition-colors"
              >
                {isPrivacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p
              className="text-[38px] font-bold text-white"
              style={{ letterSpacing: "-1px" }}
            >
              {isPrivacyMode ? "******" : formatCurrency(summary.netSavings, currency)}
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4">
              {[
                {
                  label: "Income",
                  value: isPrivacyMode ? "****" : formatCurrency(summary.totalIncome, currency),
                },
                {
                  label: "Expenses",
                  value: isPrivacyMode ? "****" : formatCurrency(summary.totalExpenses, currency),
                },
                {
                  label: "Savings Rate",
                  value: `${summary.savingsRate.toFixed(0)}%`,
                },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-4">
                  {i > 0 && <div className="w-px h-7 bg-white/15" />}
                  <div>
                    <p className="text-[10px] text-white/80 font-medium uppercase tracking-wide">
                      {item.label}
                    </p>
                    <p className="text-[15px] font-bold text-white mt-0.5">
                      {item.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Stat cards */}
      <div className="px-5 mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {sumLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-[22px] skeleton-loader w-full"
              style={{ background: "var(--c-surface)", minHeight: "148px" }}
            />
          ))
        ) : (
          <>
            <StatCard
              label="Bills Pending"
              value={summary?.pendingBills ?? 0}
              sub="tap to view"
              icon={Receipt}
              color="#d97706"
            />
            <StatCard
              label="Portfolio"
              value={isPrivacyMode ? "****" : formatCurrency(summary?.investmentValue ?? 0, currency)}
              sub="total value"
              icon={TrendingUp}
              color="#059669"
            />
            <StatCard
              label="Budget Used"
              value={`${summary && summary.budgetTotal > 0 ? ((summary.budgetUsed / summary.budgetTotal) * 100).toFixed(0) : 0}%`}
              sub={isPrivacyMode ? "****" : formatCurrency(summary?.budgetUsed ?? 0, currency)}
              icon={ArrowUpRight}
              color="#0284c7"
            />
            <StatCard
              label="Overdue Bills"
              value={summary?.overdueBills ?? 0}
              sub={summary?.overdueBills ? "needs attention" : "all clear ✓"}
              icon={ArrowDownRight}
              color={summary?.overdueBills ? "#dc2626" : "#16a34a"}
            />
          </>
        )}
      </div>

      {/* Trend chart */}
      <div className="px-5 mb-5">
        <Bubble>
          <div className="p-5 pb-2">
            <p
              className="text-[15px] font-bold"
              style={{ color: "var(--c-text)" }}
            >
              Income vs Expenses
            </p>
            <p
              className="text-[12px] mt-0.5"
              style={{ color: "var(--c-muted)" }}
            >
              Last 6 months
            </p>
          </div>
          <div className="px-2 pb-2">
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart
                data={Array.isArray(trends) ? trends : []}
                margin={{ top: 8, right: 8, left: -22, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gi" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34C759" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#34C759" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ge" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#BF5AF2" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#BF5AF2" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--c-divider)"
                />
                <XAxis
                  dataKey="month"
                  tick={{
                    fontSize: 10,
                    fill: "var(--c-muted)",
                    fontFamily: "inherit",
                  }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{
                    fontSize: 10,
                    fill: "var(--c-muted)",
                    fontFamily: "inherit",
                  }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v: number) => formatCurrency(v, currency)}
                  labelStyle={{ color: "var(--c-muted)" }}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  stroke="#34C759"
                  strokeWidth={2.5}
                  fill="url(#gi)"
                  name="Income"
                  dot={false}
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  stroke="#BF5AF2"
                  strokeWidth={2.5}
                  fill="url(#ge)"
                  name="Expenses"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-5 px-5 pb-4">
            {[
              ["#34C759", "Income"],
              ["#BF5AF2", "Expenses"],
            ].map(([c, l]) => (
              <div key={l} className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full flex-shrink-0"
                  style={{ background: c }}
                />
                <span
                  className="text-[11px] font-medium"
                  style={{ color: "var(--c-muted)" }}
                >
                  {l}
                </span>
              </div>
            ))}
          </div>
        </Bubble>
      </div>

      {/* Recent + Breakdown */}
      <div className="px-5 grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
        <Bubble>
          <div className="p-5 pb-3">
            <p
              className="text-[15px] font-bold"
              style={{ color: "var(--c-text)" }}
            >
              Recent Transactions
            </p>
          </div>
          {Array.isArray(recentTxs) && recentTxs.length > 0 ? (
            recentTxs.slice(0, 6).map((tx: any) => (
              <div
                key={tx.id}
                className="flex items-center gap-3 px-5 py-3"
                style={{ borderTop: "1px solid var(--c-divider)" }}
              >
                <div
                  className="h-9 w-9 rounded-2xl flex items-center justify-center flex-shrink-0"
                  style={{
                    background:
                      tx.type === "income"
                        ? "rgba(52,199,89,0.14)"
                        : "rgba(191,90,242,0.14)",
                  }}
                >
                  {tx.type === "income" ? (
                    <ArrowUpRight
                      className="h-4 w-4"
                      style={{ color: "#34C759" }}
                    />
                  ) : (
                    <ArrowDownRight
                      className="h-4 w-4"
                      style={{ color: "#BF5AF2" }}
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p
                    className="text-[14px] font-semibold truncate"
                    style={{ color: "var(--c-text)" }}
                  >
                    {tx.description}
                  </p>
                  <p className="text-[11px]" style={{ color: "var(--c-dim)" }}>
                    {formatDate(tx.date)}
                  </p>
                </div>
                <span
                  className="text-[14px] font-bold flex-shrink-0"
                  style={{
                    color: tx.type === "income" ? "#34C759" : "#BF5AF2",
                  }}
                >
                  {tx.type === "income" ? "+" : "-"}
                  {formatCurrency(tx.amount, tx.currency)}
                </span>
              </div>
            ))
          ) : (
            <div
              className="px-5 py-10 text-center text-[13px]"
              style={{ color: "var(--c-dim)" }}
            >
              No transactions yet
            </div>
          )}
          <div className="h-4" />
        </Bubble>

        <Bubble>
          <div className="p-5 pb-3">
            <p
              className="text-[15px] font-bold"
              style={{ color: "var(--c-text)" }}
            >
              Spending Breakdown
            </p>
          </div>
          {Array.isArray(breakdown) && breakdown.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={145}>
                <PieChart>
                  <Pie
                    data={breakdown}
                    dataKey="amount"
                    nameKey="categoryName"
                    cx="50%"
                    cy="50%"
                    innerRadius={38}
                    outerRadius={60}
                    paddingAngle={3}
                  >
                    {breakdown.map((_: any, i: number) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => formatCurrency(v, currency)}
                    contentStyle={tooltipStyle}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="px-5 pb-5 space-y-2">
                {breakdown.slice(0, 4).map((cat: any, i: number) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full flex-shrink-0"
                        style={{
                          background: PIE_COLORS[i % PIE_COLORS.length],
                        }}
                      />
                      <span
                        className="text-[12px] font-medium truncate flex-1 min-w-0"
                        style={{ color: "var(--c-muted)" }}
                      >
                        {cat.categoryName}
                      </span>
                    </div>
                    <span
                      className="text-[12px] font-bold"
                      style={{ color: "var(--c-text)" }}
                    >
                      {cat.percentage.toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div
              className="px-5 py-10 text-center text-[13px]"
              style={{ color: "var(--c-dim)" }}
            >
              No data yet
            </div>
          )}
        </Bubble>
      </div>

      {/* Upcoming bills */}
      {Array.isArray(upcomingBills) && upcomingBills.length > 0 && (
        <div className="px-5">
          <Bubble>
            <div className="p-5 pb-3">
              <p
                className="text-[15px] font-bold"
                style={{ color: "var(--c-text)" }}
              >
                Upcoming Bills
              </p>
            </div>
            {[...upcomingBills].sort((a: any, b: any) => {
              const dateDiff = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
              if (dateDiff === 0) return b.id - a.id;
              return dateDiff;
            }).slice(0, 5).map((bill: any) => {
              const d = Math.ceil(
                (new Date(bill.dueDate).getTime() - Date.now()) / 86400000,
              );
              const urgent = d <= 3;
              return (
                <div
                  key={bill.id}
                  className="flex items-center gap-3 px-5 py-3"
                  style={{ borderTop: "1px solid var(--c-divider)" }}
                >
                  <div
                    className="h-9 w-9 rounded-2xl flex items-center justify-center flex-shrink-0"
                    style={{
                      background: urgent
                        ? "rgba(255,59,48,0.12)"
                        : "rgba(255,149,0,0.10)",
                    }}
                  >
                    <Receipt
                      className="h-4 w-4"
                      style={{ color: urgent ? "#FF3B30" : "#FF9500" }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-[14px] font-semibold truncate"
                      style={{ color: "var(--c-text)" }}
                    >
                      {bill.name}
                    </p>
                    <p
                      className="text-[11px]"
                      style={{ color: "var(--c-dim)" }}
                    >
                      Due {formatDate(bill.dueDate)}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p
                      className="text-[14px] font-bold"
                      style={{ color: "var(--c-text)" }}
                    >
                      {formatCurrency(bill.amount, bill.currency)}
                    </p>
                    {urgent && (
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                        style={{
                          background: "rgba(255,59,48,0.12)",
                          color: "#ff7b72",
                        }}
                      >
                        {d === 0 ? "Today" : `${d}d`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
            <div className="h-4" />
          </Bubble>
        </div>
      )}
    </div>
  );
}
