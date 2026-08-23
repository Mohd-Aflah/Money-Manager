// API base URL utility
export const API_BASE = "/api";

export function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("mm_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function getCurrentUser() {
  const raw = localStorage.getItem("mm_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setCurrentUser(user: any, token: string) {
  localStorage.setItem("mm_user", JSON.stringify(user));
  localStorage.setItem("mm_token", token);
}

export function clearSession() {
  localStorage.removeItem("mm_user");
  localStorage.removeItem("mm_token");
}

export function formatCurrency(amount: number, currency = "USD"): string {
  let safeCurrency = currency && typeof currency === "string" && currency.trim().length === 3 ? currency.toUpperCase() : "USD";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: safeCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
  } catch (err) {
    return `$${Number(amount || 0).toFixed(2)}`;
  }
}

export function formatDate(date: string | Date): string {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}
