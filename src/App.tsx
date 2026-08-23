import { QueryClientProvider } from "@tanstack/react-query";
import {
  Switch,
  Route,
  Router as WouterRouter,
  Redirect,
  useLocation,
} from "wouter";
import { Toaster } from "sonner";
import React, { useState, useEffect, Suspense, lazy } from "react";
import { queryClient } from "@/lib/queryClient";
import { getCurrentUser, setCurrentUser } from "@/lib/api";
import { initTheme } from "@/lib/theme";
import Layout from "@/components/Layout";
import { Seo } from "@/components/Seo";
import { SplashScreen } from "@/components/SplashScreen";
import { PrivacyProvider } from "@/lib/PrivacyContext";
import { Loader2 } from "lucide-react";
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { seedDemoData } from "@/lib/local-db";

// Seed demo data on first launch
seedDemoData();

const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Transactions = lazy(() => import("@/pages/Transactions"));
const Budgets = lazy(() => import("@/pages/Budgets"));
const Bills = lazy(() => import("@/pages/Bills"));
const Notifications = lazy(() => import("@/pages/Notifications"));
const Settings = lazy(() => import("@/pages/Settings"));
const PrivacyPolicy = lazy(() => import("@/pages/PrivacyPolicy"));
const Accounts = lazy(() => import("@/pages/Accounts"));
const PiggyBank = lazy(() => import("@/pages/PiggyBank"));

function RouteSeo() {
  const [location] = useLocation();

  if (location === "/") {
    return (
      <Seo
        title="Money Manager | Personal Finance Tracker"
        description="Track transactions, budgets, bills, investments, and shared expenses in one fast, private personal finance app."
        path="/"
        keywords="personal finance app, budget tracker, expense tracker, bill reminder, investment tracker, shared expenses, Money Manager"
        structuredData={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Money Manager",
          url: "https://moneymanager.aflah.xyz/",
          description:
            "Track transactions, budgets, bills, investments, and shared expenses in one private finance app.",
          creator: {
            "@type": "Organization",
            name: "mohd-aflah",
            url: "https://aflah.xyz/",
          },
          publisher: {
            "@type": "Organization",
            name: "mohd-aflah",
            url: "https://aflah.xyz/",
          },
        }}
      />
    );
  }

  if (location === "/privacy") {
    return (
      <Seo
        title="Privacy Policy | Money Manager"
        description="Read how Money Manager handles local-first financial data, shared group syncing, and account information."
        path="/privacy"
      />
    );
  }

  if (location === "/transactions") {
    return (
      <Seo
        title="Transactions | Money Manager"
        description="Review income and expenses, search your history, and keep your financial records organized in Money Manager."
        path="/transactions"
        noIndex
      />
    );
  }

  if (location === "/budgets") {
    return (
      <Seo
        title="Budgets | Money Manager"
        description="Set spending limits, track budget usage, and monitor monthly progress inside Money Manager."
        path="/budgets"
        noIndex
      />
    );
  }

  if (location === "/bills") {
    return (
      <Seo
        title="Bills | Money Manager"
        description="Track upcoming payments, recurring bills, and overdue reminders in one clean view."
        path="/bills"
        noIndex
      />
    );
  }

  if (location === "/accounts") {
    return (
      <Seo
        title="Accounts | Money Manager"
        description="Manage your bank accounts, credit cards, and track balances effortlessly."
        path="/accounts"
        noIndex
      />
    );
  }

  if (location === "/piggy-bank") {
    return (
      <Seo
        title="Piggy Bank | Money Manager"
        description="Save money for specific goals and track your progress in your Piggy Bank."
        path="/piggy-bank"
        noIndex
      />
    );
  }


  if (location === "/notifications") {
    return (
      <Seo
        title="Notifications | Money Manager"
        description="Keep track of bill reminders, group updates, and finance activity notifications."
        path="/notifications"
        noIndex
      />
    );
  }

  if (location === "/settings") {
    return (
      <Seo
        title="Settings | Money Manager"
        description="Manage your profile, currency, theme, and account preferences in Money Manager."
        path="/settings"
        noIndex
      />
    );
  }

  return null;
}

function AppRouter() {
  const [user, setUser] = useState(() => getCurrentUser());
  const [showSplash, setShowSplash] = useState(true);

  const handleLogin = (userData: any, token: string) => {
    setCurrentUser(userData, token);
    setUser(userData);
  };


  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  return (
    <Switch>
      <Route path="/faq">
        <Redirect to="/settings#faq" />
      </Route>
      <Route path="/privacy">
        <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-[var(--c-accent)]" /></div>}>
          <PrivacyPolicy />
        </Suspense>
      </Route>
      <Route>
        <Layout user={user}>
          <Suspense fallback={<div className="flex h-full w-full items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[var(--c-accent)]" /></div>}>
            <Switch>
              <Route path="/" component={Dashboard} />
              <Route path="/transactions" component={Transactions} />
              <Route path="/budgets" component={Budgets} />
              <Route path="/piggy-bank" component={PiggyBank} />
              <Route path="/bills" component={Bills} />
              <Route path="/notifications" component={Notifications} />
              <Route path="/accounts" component={Accounts} />
              <Route path="/settings" component={Settings} />
              <Route>
                <div className="flex flex-col items-center justify-center h-full gap-3 py-20">
                  <p
                    className="text-4xl font-bold"
                    style={{ color: "var(--c-accent)" }}
                  >
                    404
                  </p>
                  <p className="text-sm" style={{ color: "var(--c-muted)" }}>
                    Page not found
                  </p>
                </div>
              </Route>
            </Switch>
          </Suspense>
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  useEffect(() => {
    initTheme();

    CapacitorApp.addListener('appUrlOpen', (event) => {
      if (event.url.includes('login-callback')) {
        Browser.close().catch(() => {});
        const url = new URL(event.url);
        if (url.hash || url.search) {
          window.location.replace(`/${url.search}${url.hash}`);
        }
      }
    });
  }, []);

  return (
    <PrivacyProvider>
      <QueryClientProvider client={queryClient}>
          <WouterRouter base={import.meta.env.BASE_URL === "/" ? undefined : import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <RouteSeo />
            <AppRouter />
          </WouterRouter>
          <Toaster />
      </QueryClientProvider>
    </PrivacyProvider>
  );
}

export default App;
