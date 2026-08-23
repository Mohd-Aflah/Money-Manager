import { createRoot } from "react-dom/client";
import { registerSW } from 'virtual:pwa-register';
import App from "./App";
import "./index.css";
import { setBaseUrl } from "./api-client";

let apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || null;

if (apiBaseUrl) {
  try {
    const url = new URL(apiBaseUrl);
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
      const host = (globalThis as any)?.location?.hostname || window.location.hostname;
      url.hostname = host;
      apiBaseUrl = url.toString().replace(/\/+$/, "");
    }
  } catch (e) {
  }
}

setBaseUrl(apiBaseUrl);

if (import.meta.env.PROD) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById("root")!).render(<App />);
