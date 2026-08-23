import React from "react";
import { Landmark, CreditCard, Wallet } from "lucide-react";

interface AccountSelectorProps {
  value: string;
  onChange: (val: string) => void;
  accounts: any[];
  cards: any[];
}

export function AccountSelector({ value, onChange, accounts, cards }: AccountSelectorProps) {
  return (
    <div className="flex gap-2.5 overflow-x-auto pb-2 -mx-1 px-1 scroll-ios hide-scrollbar" style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
      <button
        type="button"
        onClick={() => onChange("")}
        className="flex-shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all active:scale-95"
        style={{
          background: value === "" ? "var(--c-accent-solid)" : "var(--c-surface)",
          color: value === "" ? "white" : "var(--c-text)",
          border: value === "" ? "1px solid var(--c-accent-solid)" : "1px solid var(--c-input-border)",
          boxShadow: value === "" ? "0 4px 12px rgba(124,58,237,0.25)" : "none"
        }}
      >
        <Wallet className="w-4 h-4" />
        <span className="text-[13px] font-bold">Cash</span>
      </button>

      {accounts.map(a => (
        <button
          key={a.id}
          type="button"
          onClick={() => onChange(a.id)}
          className="flex-shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all active:scale-95"
          style={{
            background: value === a.id ? "var(--c-accent-solid)" : "var(--c-surface)",
            color: value === a.id ? "white" : "var(--c-text)",
            border: value === a.id ? "1px solid var(--c-accent-solid)" : "1px solid var(--c-input-border)",
            boxShadow: value === a.id ? "0 4px 12px rgba(124,58,237,0.25)" : "none"
          }}
        >
          <Landmark className="w-4 h-4" />
          <span className="text-[13px] font-bold">{a.name} {a.isDefault ? "★" : ""}</span>
        </button>
      ))}

      {cards.map(c => (
        <button
          key={c.id}
          type="button"
          onClick={() => onChange(c.id)}
          className="flex-shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all active:scale-95"
          style={{
            background: value === c.id ? "var(--c-accent-solid)" : "var(--c-surface)",
            color: value === c.id ? "white" : "var(--c-text)",
            border: value === c.id ? "1px solid var(--c-accent-solid)" : "1px solid var(--c-input-border)",
            boxShadow: value === c.id ? "0 4px 12px rgba(124,58,237,0.25)" : "none"
          }}
        >
          <CreditCard className="w-4 h-4" />
          <span className="text-[13px] font-bold">{c.name} {c.isDefault ? "★" : ""}</span>
        </button>
      ))}
      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
}
