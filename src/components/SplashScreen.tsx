import { useEffect, useState } from "react";

export function SplashScreen({ onFinish }: { onFinish: () => void }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setStep(1), 300);
    const t2 = setTimeout(() => onFinish(), 800);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [onFinish]);

  return (
    <div
      className="fixed inset-0 z-[999] flex flex-col items-center justify-center"
      style={{ background: "var(--body-bg)" }}
    >
      <div
        className="flex flex-col items-center gap-4"
        style={{
          opacity: step >= 1 ? 1 : 0,
          transform: step >= 1 ? "scale(1)" : "scale(0.9)",
          transition: "all 0.3s ease",
        }}
      >
        <img
          src="/Money-Manager-Logo.svg"
          alt="Money Manager"
          fetchPriority="high"
          className="h-20 w-20 object-contain drop-shadow-[0_8px_32px_rgba(168,85,247,0.5)]"
        />
        <h1
          className="text-3xl font-bold tracking-tight"
          style={{ color: "var(--c-text)" }}
        >
          Money Manager
        </h1>
        <p className="text-sm font-medium" style={{ color: "var(--c-muted)" }}>
          by mohd-aflah
        </p>
      </div>

      <div className="absolute bottom-8 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: "var(--c-accent)", animation: `pulse 1.2s infinite ${i * 0.2}s` }}
          />
        ))}
      </div>
    </div>
  );
}
