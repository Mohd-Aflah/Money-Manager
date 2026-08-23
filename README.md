<div align="center">
  <img src="public/Money-Manager-Logo.svg" alt="Money Manager Logo" width="128" height="128">
  
  # Money Manager

  **A fast, offline-first personal finance tracking application.**
</div>

## Features

- **Offline-First:** All your financial data stays strictly on your device using local storage. 
- **Bank Accounts & Credit Cards:** Manage multiple accounts and track their separate balances.
- **Transactions:** Log all your income and expenses. Filter, search, and categorize to understand your cash flow.
- **Budgets:** Set spending limits on categories and track your progress throughout the month.
- **Bills:** Add recurring bills and get automatic reminders for upcoming and overdue payments.
- **Piggy Bank:** Set savings goals and contribute towards them.
- **Data & Sync:** Export a complete XML backup of your data, or generate a PDF report of your finances.
- **Cross Platform:** Fully responsive PWA built with React, Vite, and Tailwind CSS. Capable of being wrapped into native apps via Capacitor.

## Development

The project is structured as a standard Vite React application.

### Prerequisites

- Node.js (v18 or higher)
- npm

### Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:5173`.

3. Build for production:
   ```bash
   npm run build
   ```
   The output will be generated in the `dist` folder.

## Capacitor (Mobile Apps)

The project includes Capacitor for native mobile app generation.

To sync the web build with your native projects:
```bash
npx cap sync
```

To open the Android or iOS project in their respective IDEs:
```bash
npm run cap:open:android
npm run cap:open:ios
```

## Privacy

Money Manager is designed with privacy in mind. There are no external databases, tracking analytics, or cloud syncs beyond what you manually export. Your data is yours.

---
**Developed by [mohd-aflah](https://aflah.xyz)**
