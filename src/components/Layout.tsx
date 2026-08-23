import { Link, useRoute, useLocation } from "wouter";
import { useState, useEffect, useRef } from "react";
import { useListNotifications } from "../api-client";
import { clearSession } from "@/lib/api";
import { NotificationCenter } from "./NotificationCenter";
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  Receipt,
  Bell,
  Settings,
  Menu,
  X,
  DollarSign,
  CreditCard,
  Calculator,
  AlertCircle,
  Target
} from "lucide-react";

function TopReminder() {
  const [messages, setMessages] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    try {
      const msgs: string[] = [];
      const budgets = JSON.parse(localStorage.getItem("mm_budgets") || "[]");
      const bills = JSON.parse(localStorage.getItem("mm_bills") || "[]");
      
      budgets.forEach((b: any) => {
        if (b.limit > 0 && b.spent >= b.limit * 0.8) {
          const pct = Math.round((b.spent / b.limit) * 100);
          msgs.push(`Alert: You've used ${pct}% of your "${b.name}" budget!`);
        }
      });
      
      const today = new Date().toISOString().slice(0, 10);
      bills.forEach((b: any) => {
        if (!b.isPaid) {
          if (b.date === today) msgs.push(`Reminder: Bill "${b.name}" is due today!`);
          else if (b.date < today) msgs.push(`Warning: Bill "${b.name}" is overdue!`);
        }
      });


      setMessages(msgs);
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (messages.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % messages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [messages.length]);

  if (messages.length === 0) return null;

  return (
    <div className="bg-gradient-to-r from-purple-600/10 to-indigo-600/10 border-b border-purple-500/20 px-5 py-2 flex items-center justify-center gap-2 flex-shrink-0 animate-fadeIn">
      <AlertCircle className="w-4 h-4 text-purple-500 flex-shrink-0" />
      <p className="text-[12px] font-bold text-purple-600 truncate transition-all duration-300">
        {messages[currentIndex]}
      </p>
    </div>
  );
}

const navItems = [
  { href: "/", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/accounts", icon: CreditCard, label: "Accounts" },
  { href: "/transactions", icon: ArrowLeftRight, label: "Transactions" },
  { href: "/budgets", icon: PieChart, label: "Budgets" },
  { href: "/piggy-bank", icon: Target, label: "Piggy Bank" },
  { href: "/bills", icon: Receipt, label: "Bills" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

function NavItem({
  href,
  icon: Icon,
  label,
  badge,
  onClick,
}: {
  href: string;
  icon: any;
  label: string;
  badge?: number;
  onClick?: () => void;
}) {
  const [isActive] = useRoute(href === "/" ? "/" : `${href}*`);
  return (
    <Link href={href} onClick={onClick}>
      <div
        className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl cursor-pointer transition-all duration-150 ${isActive ? "nav-active" : ""}`}
        style={!isActive ? { color: "var(--nav-color)" } : undefined}
        onMouseEnter={(e) => {
          if (!isActive)
            (e.currentTarget as HTMLElement).style.background =
              "var(--nav-hover-bg)";
        }}
        onMouseLeave={(e) => {
          if (!isActive) (e.currentTarget as HTMLElement).style.background = "";
        }}
      >
        <div
          className={`h-11 w-11 rounded-[14px] flex items-center justify-center transition-all ${isActive ? "bg-purple-500/20" : ""}`}
        >
          <Icon
            className="h-6 w-6 flex-shrink-0"
            style={{
              color: isActive ? "var(--nav-active-color)" : "var(--nav-color)",
            }}
          />
        </div>
        <span
          className="text-[17px] tracking-tight"
          style={{
            color: isActive ? "var(--nav-active-color)" : "var(--nav-color)",
            fontWeight: isActive ? 600 : 400,
          }}
        >
          {label}
        </span>
        {badge != null && badge > 0 && (
          <div
            className="ml-auto h-5 min-w-5 rounded-full flex items-center justify-center px-1.5"
            style={{ background: "linear-gradient(135deg,#c058f5,#9333ea)" }}
          >
            <span className="text-[10px] font-bold text-white leading-none">
              {badge > 99 ? "99+" : badge}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}

function BottomNavItem({ href, icon: Icon, label }: { href: string; icon: any; label: string }) {
  const [isActive] = useRoute(href === "/" ? "/" : `${href}*`);
  return (
    <Link href={href}>
      <div 
        className="flex flex-col items-center gap-1 p-2 min-w-[70px] cursor-pointer transition-all" 
      >
        <div className={`p-1.5 rounded-xl ${isActive ? "bg-purple-500/20 text-purple-500" : "text-[var(--nav-color)]"}`}>
          <Icon className="w-6 h-6" />
        </div>
        <span className="text-[11px]" style={{ color: isActive ? "var(--nav-active-color)" : "var(--nav-color)", fontWeight: isActive ? 600 : 500 }}>{label}</span>
      </div>
    </Link>
  );
}

function BottomNav() {
  const bottomNavItems = navItems.slice(0, 4);
  return (
    <nav 
      className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] flex items-center justify-around px-2 pb-[calc(12px+env(safe-area-inset-bottom))] pt-2"
      style={{
        background: "var(--c-sidebar)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        borderTop: "1px solid var(--c-sidebar-border)",
      }}
    >
      {bottomNavItems.map((item) => (
        <BottomNavItem key={item.href} href={item.href} icon={item.icon} label={item.label} />
      ))}
    </nav>
  );
}

interface LayoutProps {
  children: React.ReactNode;
  user: any;
}

export default function Layout({ children, user }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const { data: notifications } = useListNotifications({ unreadOnly: true });
  const unreadCount = Array.isArray(notifications) ? notifications.length : 0;
  const [location] = useLocation();
  
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [location]);

  const currentNav = navItems.find((n) =>
    n.href === "/" ? location === "/" : location.startsWith(n.href),
  );
  const handleLogout = () => {
    clearSession();
    window.location.href = "/login";
  };

  const sidebar = (
    <div
      className="flex flex-col h-full sidebar-glass"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {/* Logo */}
      <div className="flex items-center gap-4 px-5 py-5 flex-shrink-0">
        <img src="/Money-Manager-Logo.svg" fetchPriority="high" alt="Money Manager Logo" className="h-11 w-11 object-contain flex-shrink-0 drop-shadow-[0_4px_16px_rgba(191,90,242,0.45)] hover:scale-105 transition-transform" />
        <div>
          <p
            className="text-xl font-bold tracking-tight"
            style={{ color: "var(--c-text)" }}
          >
            Money Manager
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-1 space-y-0.5 overflow-y-auto scroll-ios">
        {navItems.map((item) => (
          <NavItem
            key={item.href}
            {...item}
            badge={item.href === "/notifications" ? unreadCount : undefined}
            onClick={() => setSidebarOpen(false)}
          />
        ))}
      </nav>

      {/* User row + copyright */}
      <div
        className="px-3 pb-3 pt-2 flex-shrink-0"
        style={{ borderTop: "1px solid var(--c-divider)" }}
      >
        <div
          className="flex items-center gap-3 px-3 py-2.5 rounded-2xl"
          style={{ background: "var(--c-surface)" }}
        >
          <div
            className="h-8 w-8 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold text-white overflow-hidden"
            style={{ background: "linear-gradient(135deg,#c058f5,#7c3aed)" }}
          >
            {user?.avatar_url ? <img src={user.avatar_url} alt="Avatar" className="w-full h-full object-cover" /> : (user?.name?.charAt(0)?.toUpperCase() ?? "U")}
          </div>
          <div className="flex-1 min-w-0">
            <p
              className="text-sm font-semibold truncate leading-tight"
              style={{ color: "var(--c-text)" }}
            >
              {user?.name || "Local User"}
            </p>
            <p
              className="text-[11px] truncate"
              style={{ color: "var(--c-dim)" }}
            >
              {user?.email || "Local Usage"}
            </p>
          </div>
        </div>

      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 flex overflow-hidden"
      style={{ background: "var(--body-bg)" }}
    >
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-56 flex-shrink-0 flex-col">
        {sidebar}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-[200] flex lg:hidden">
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity" onClick={() => setSidebarOpen(false)} />
            <aside className="relative w-64 max-w-[80vw] h-full flex flex-col shadow-2xl animate-in slide-in-from-left duration-200" style={{ background: "var(--c-sidebar)" }}>
              <button aria-label="Close menu" title="Close menu" onClick={() => setSidebarOpen(false)} className="absolute top-4 right-4 p-3 rounded-lg bg-black/5 active:bg-black/10 dark:bg-white/5 dark:active:bg-white/10 text-[var(--c-text)] z-[201]">
                <span className="sr-only">Close menu</span>
                <X className="w-8 h-8" />
              </button>
              {sidebar}
            </aside>
          </div>
        )}

        {/* Mobile topbar */}
        <header
          className="lg:hidden flex items-center justify-between gap-4 px-5 pb-4 pt-[calc(16px+env(safe-area-inset-top))] flex-shrink-0 sticky top-0 z-[100]"
          style={{
            background: "var(--c-sidebar)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            borderBottom: "1px solid var(--c-sidebar-border)",
          }}
        >
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <button aria-label="Open menu" title="Open menu" onClick={() => setSidebarOpen(true)} className="p-2 -ml-2 rounded-lg active:bg-black/10 dark:active:bg-white/10 text-[var(--c-text)] flex-shrink-0">
              <span className="sr-only">Open menu</span>
              <Menu className="w-8 h-8 lg:w-10 lg:h-10" />
            </button>
            <img src="/Money-Manager-Logo.svg" fetchPriority="high" alt="Money Manager" className="h-8 w-8 lg:h-10 lg:w-10 object-contain drop-shadow-[0_4px_16px_rgba(191,90,242,0.45)] flex-shrink-0" />
            <span className="text-lg lg:text-xl font-bold flex-1 truncate" style={{ color: "var(--c-text)" }}>
              {currentNav?.label ?? "Money Manager"}
            </span>
          </div>
          <div className="flex-shrink-0">
            <NotificationCenter />
          </div>
        </header>

        {/* Desktop topbar with notification center */}
        <div
          className="hidden lg:flex items-center justify-end gap-3 px-6 py-3 flex-shrink-0 relative z-[100]"
          style={{
            background: "var(--c-sidebar)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            borderBottom: "1px solid var(--c-sidebar-border)",
          }}
        >
          <NotificationCenter />
        </div>

        {/* Floating notification center for mobile was moved into header */}
        <TopReminder />

        <main
          ref={mainRef}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden scroll-ios overscroll-y-contain max-lg:pb-[calc(90px+env(safe-area-inset-bottom))] lg:pb-6"
        >
          {children}
        </main>

        <BottomNav />
      </div>
    </div>
  );
}
