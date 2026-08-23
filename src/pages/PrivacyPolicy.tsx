export default function PrivacyPolicy() {
  return (
    <div
      className="min-h-screen py-10 px-5 md:px-20 lg:px-40"
      style={{ background: "var(--body-bg)", color: "var(--c-text)" }}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-4xl font-bold mb-8">Privacy Policy</h1>
        
        <p className="text-sm" style={{ color: "var(--c-muted)" }}>
          Last updated: May 2026
        </p>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold mt-6">1. Introduction</h2>
          <p>
            Welcome to <strong>Money Manager</strong>. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our mobile application and our website hosted at <a href="https://moneymanager.aflah.xyz" className="text-blue-500 hover:underline">moneymanager.aflah.xyz</a>.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold mt-6">2. Information We Collect</h2>
          <p>
            Money Manager is designed with privacy in mind. Most of your financial data, including transactions and budgets, is processed and stored locally on your device unless you actively participate in online syncing features (like Shared Groups).
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Local Data:</strong> Your budgets, bills, and local transactions remain on your device.</li>
            <li><strong>Account Data:</strong> If you use cloud features, we collect your basic profile information (Name, Email).</li>
            <li><strong>Usage Data:</strong> We may collect anonymous crash reports and analytics to improve the app.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold mt-6">3. How We Use Your Information</h2>
          <p>
            We use the information we collect to:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Provide, operate, and maintain our application.</li>
            <li>Synchronize your shared group expenses.</li>
            <li>Improve, personalize, and expand our services.</li>
            <li>Send you technical notices, updates, and support messages.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold mt-6">4. Data Safety & Security</h2>
          <p>
            We use administrative, technical, and physical security measures to help protect your personal information. However, please be aware that no security measures are perfect or impenetrable, and no method of data transmission can be guaranteed against any interception or other type of misuse.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold mt-6">5. Contact Us</h2>
          <p>
            If you have questions or comments about this Privacy Policy, please contact us at:
          </p>
          <p>
            <strong>Developer</strong><br />
            Email: <a href="mailto:support@aflah.xyz" className="text-blue-500 hover:underline">support@aflah.xyz</a><br />
            Website: <a href="https://aflah.xyz" className="text-blue-500 hover:underline">aflah.xyz</a>
          </p>
        </section>

        <div className="pt-10 pb-5">
          <button 
            onClick={() => window.history.back()}
            className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
            style={{ background: "var(--c-surface)", border: "1px solid var(--c-border)" }}
          >
            ← Back to App
          </button>
        </div>
      </div>
    </div>
  );
}
