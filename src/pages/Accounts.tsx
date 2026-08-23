import { useState, useEffect } from "react";
import { storage } from "@/lib/storage";
import { usePrivacy } from "@/lib/PrivacyContext";
import { CreditCard, Landmark, Plus, Eye, EyeOff, Edit2, Trash2, X, AlertTriangle, ChevronDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { DEFAULT_CURRENCIES } from "@/components/CurrencySelector";
import { useListTransactions } from "../api-client";
import { formatDate } from "@/lib/api";

interface Account {
  id: string;
  name: string;
  type: string;
  balance: number;
  currency: string;
  mask: string;
  isDefault?: boolean;
}

interface Card {
  id: string;
  name: string;
  type: string;
  balance: number;
  limit: number;
  currency: string;
  mask: string;
  isDefault?: boolean;
}

const inp: React.CSSProperties = {
  background: "var(--c-input-bg)",
  border: "1px solid var(--c-input-border)",
  borderRadius: "12px",
  padding: "12px 14px",
  fontSize: "15px",
  color: "var(--c-text)",
  outline: "none",
  width: "100%",
  fontFamily: "inherit",
  transition: "all 0.18s ease",
};
const fi = (e: any) => { e.target.style.borderColor = "var(--c-input-focus)"; e.target.style.boxShadow = "0 0 0 3px var(--c-input-focus-shadow)"; e.target.style.background = "var(--c-surface-2)"; };
const fo = (e: any) => { e.target.style.borderColor = "var(--c-input-border)"; e.target.style.boxShadow = "none"; e.target.style.background = "var(--c-input-bg)"; };

export default function Accounts() {
  const { isPrivacyMode, togglePrivacyMode } = usePrivacy();
  const { toast } = useToast();
  
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [piggyBank, setPiggyBank] = useState<any[]>([]);

  const { data: txData } = useListTransactions({ limit: 100 });

  useEffect(() => {
    const storedAcc = storage.getItem("mm_accounts");
    const storedCards = storage.getItem("mm_cards");
    const pb = storage.getItem("mm_piggy_bank");
    if (storedAcc) setAccounts(JSON.parse(storedAcc));
    if (storedCards) setCards(JSON.parse(storedCards));
    if (pb) setPiggyBank(JSON.parse(pb));
  }, []);

  useEffect(() => { if (accounts.length > 0) storage.setItem("mm_accounts", JSON.stringify(accounts)); }, [accounts]);
  useEffect(() => { if (cards.length > 0) storage.setItem("mm_cards", JSON.stringify(cards)); }, [cards]);

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency }).format(amount);
  };

  const totalBankBalance = accounts.reduce((acc, a) => acc + a.balance, 0);
  const totalCardBalance = cards.reduce((acc, c) => acc + c.balance, 0);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"account" | "card">("account");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingDetails, setViewingDetails] = useState<{type: "account" | "card", id: string} | null>(null);

  const [formData, setFormData] = useState({ name: "", balance: "", limit: "", mask: "", currency: "USD", isDefault: false });

  // Delete Confirmation State
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: "account" | "card", id: string } | null>(null);

  const openModal = (type: "account" | "card", id?: string) => {
    setModalType(type);
    if (id) {
      setEditingId(id);
      if (type === "account") {
        const a = accounts.find(x => x.id === id);
        if (a) setFormData({ name: a.name, balance: a.balance.toString(), limit: "", mask: a.mask, currency: a.currency, isDefault: !!a.isDefault });
      } else {
        const c = cards.find(x => x.id === id);
        if (c) setFormData({ name: c.name, balance: c.balance.toString(), limit: c.limit.toString(), mask: c.mask, currency: c.currency, isDefault: !!c.isDefault });
      }
    } else {
      setEditingId(null);
      setFormData({ name: "", balance: "", limit: "", mask: "", currency: "USD", isDefault: false });
    }
    setModalOpen(true);
  };

  const closeModal = () => setModalOpen(false);

  const handleSave = () => {
    let nextAccounts = [...accounts];
    let nextCards = [...cards];

    if (formData.isDefault) {
      nextAccounts = nextAccounts.map(a => ({ ...a, isDefault: false }));
      nextCards = nextCards.map(c => ({ ...c, isDefault: false }));
    }

    if (modalType === "account") {
      if (editingId) {
        nextAccounts = nextAccounts.map(a => a.id === editingId ? { ...a, name: formData.name, balance: parseFloat(formData.balance)||0, mask: formData.mask, currency: formData.currency, isDefault: formData.isDefault } : a);
      } else {
        nextAccounts.push({ id: Date.now().toString(), name: formData.name, type: "Bank", balance: parseFloat(formData.balance)||0, currency: formData.currency, mask: formData.mask, isDefault: formData.isDefault });
      }
    } else {
      if (editingId) {
        nextCards = nextCards.map(c => c.id === editingId ? { ...c, name: formData.name, balance: parseFloat(formData.balance)||0, limit: parseFloat(formData.limit)||0, mask: formData.mask, currency: formData.currency, isDefault: formData.isDefault } : c);
      } else {
        nextCards.push({ id: Date.now().toString(), name: formData.name, type: "Credit Card", balance: parseFloat(formData.balance)||0, limit: parseFloat(formData.limit)||0, currency: formData.currency, mask: formData.mask, isDefault: formData.isDefault });
      }
    }

    setAccounts(nextAccounts);
    setCards(nextCards);
    toast({
      title: "Success",
      description: `${modalType === "account" ? "Account" : "Card"} saved successfully.`,
    });
    closeModal();
  };

  const handleDeleteRequest = (type: "account" | "card", id: string) => {
    setDeleteConfirm({ type, id });
  };

  const confirmDelete = () => {
    if (!deleteConfirm) return;
    const { type, id } = deleteConfirm;
    if (type === "account") {
      setAccounts(accounts.filter(a => a.id !== id));
      setPiggyBank(pb => {
        const p = pb.filter(g => g.accountId !== id);
        storage.setItem("mm_piggy_bank", JSON.stringify(p));
        return p;
      });
      const txAccs = JSON.parse(storage.getItem("mm_transaction_accounts") || "{}");
      delete txAccs[id];
      storage.setItem("mm_transaction_accounts", JSON.stringify(txAccs));
    }
    else setCards(cards.filter(c => c.id !== id));
    setDeleteConfirm(null);
    toast({
      title: "Deleted",
      description: `${type === "account" ? "Account" : "Card"} has been deleted.`,
      variant: "destructive"
    });
  };

  const adjustAccount = (id: string, delta: number) => {
    setAccounts(prev => {
      const updated = prev.map(a => a.id === id ? { ...a, balance: Math.max(0, +(a.balance + delta).toFixed(2)) } : a);
      storage.setItem("mm_accounts", JSON.stringify(updated));
      return updated;
    });
  };

  const adjustCard = (id: string, delta: number) => {
    setCards(prev => {
      const updated = prev.map(c => c.id === id ? { ...c, balance: Math.max(0, +(c.balance + delta).toFixed(2)) } : c);
      storage.setItem("mm_cards", JSON.stringify(updated));
      return updated;
    });
  };

  const ACC_CHIPS = [1, 10, 100, 1000];
  const CARD_CHIPS = [1, 10, 100, 1000];

  return (
    <div className="page-bg pb-10">
      <div className="px-5 pt-6 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-[26px] font-bold" style={{ color: "var(--c-text)", letterSpacing: "-0.5px" }}>
            Accounts & Cards
          </h1>
          <p className="text-[13px] font-medium mt-0.5" style={{ color: "var(--c-muted)" }}>
            Manage your banks and credit cards
          </p>
        </div>
        <button 
          onClick={togglePrivacyMode} 
          className="h-10 w-10 rounded-xl flex items-center justify-center transition-all"
          style={{ background: "var(--c-surface-2)", color: "var(--c-text)" }}
        >
          {isPrivacyMode ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
      </div>

      {/* Bank Accounts */}
      <div className="px-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[18px] font-bold" style={{ color: "var(--c-text)" }}>Bank Accounts</h2>
          <button
            onClick={() => openModal("account")}
            className="flex items-center gap-1.5 text-[13px] font-semibold px-3 py-1.5 rounded-xl transition-all"
            style={{ color: "var(--c-accent)", background: "var(--pill-active-bg)" }}
            onMouseEnter={e => (e.currentTarget.style.opacity = "0.75")}
            onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
        
        <div className="bubble p-5 mb-4 border-l-4" style={{ borderLeftColor: "var(--c-accent)" }}>
          <p className="text-[12px] font-medium uppercase tracking-wide" style={{ color: "var(--c-muted)" }}>Total Balance</p>
          <p className="text-[24px] font-bold mt-1" style={{ color: "var(--c-text)" }}>
            {isPrivacyMode ? "******" : formatAmount(totalBankBalance, "USD")}
          </p>
        </div>

        <div className="grid gap-3">
          {[...accounts].sort((a,b) => (b.isDefault?1:0) - (a.isDefault?1:0)).map(acc => (
            <div key={acc.id} className="bubble p-4 relative group cursor-pointer" onClick={(e) => { if ((e.target as HTMLElement).closest('button')) return; setViewingDetails({type: "account", id: acc.id}); }}>
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "var(--nav-active-bg)", color: "var(--c-accent)" }}>
                  <Landmark className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-bold truncate flex items-center gap-2" style={{ color: "var(--c-text)" }}>
                    {acc.name}
                    {acc.isDefault && <span className="text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider font-bold" style={{background: "var(--pill-active-bg)", color: "var(--c-accent)"}}>Default</span>}
                  </p>
                  <p className="text-[12px] font-mono mt-0.5" style={{ color: "var(--c-muted)" }}>
                    •••• {isPrivacyMode ? "****" : acc.mask}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-[16px] font-bold" style={{ color: "var(--c-text)" }}>
                    {isPrivacyMode ? "****" : formatAmount(acc.balance, acc.currency)}
                  </p>
                </div>
                <div className="flex gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity bg-[var(--c-surface)] pl-2">
                  <button onClick={() => openModal("account", acc.id)} className="p-1 text-blue-500 bg-blue-500/10 rounded hover:bg-blue-500/20"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => handleDeleteRequest("account", acc.id)} className="p-1 text-red-500 bg-red-500/10 rounded hover:bg-red-500/20"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              
              {(() => {
                const linkedGoals = piggyBank.filter((g: any) => g.accountId === acc.id);
                const totalLinkedSaved = linkedGoals.reduce((sum: number, g: any) => sum + (g.currentAmount || 0), 0);
                if (totalLinkedSaved > acc.balance) {
                  return (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl mt-3" style={{background:"rgba(255,149,0,0.1)", color:"#FF9500"}}>
                      <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                      <p className="text-[12px] font-semibold leading-tight">
                        Warning: Balance is lower than the {formatAmount(totalLinkedSaved, acc.currency)} saved across your linked Piggy Bank goals.
                      </p>
                    </div>
                  );
                }
                return null;
              })()}

              {/* Quick adjust chips - two rows */}
              <div className="mt-3 space-y-1.5">
                <div className="flex gap-1.5">
                  {ACC_CHIPS.map(v => (
                    <button
                      key={`+${v}`}
                      onClick={() => adjustAccount(acc.id, v)}
                      className="w-[42px] py-1.5 rounded-xl text-[11px] font-bold transition-all active:scale-95 flex items-center justify-center flex-shrink-0"
                      style={{ background: "rgba(52,199,89,0.13)", color: "#34C759", border: "1px solid rgba(52,199,89,0.2)" }}
                      onMouseEnter={e => { e.currentTarget.style.background = "rgba(52,199,89,0.25)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "rgba(52,199,89,0.13)"; e.currentTarget.style.transform = ""; }}
                    >+{v}</button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  {ACC_CHIPS.map(v => (
                    <button
                      key={`-${v}`}
                      onClick={() => adjustAccount(acc.id, -v)}
                      className="w-[42px] py-1.5 rounded-xl text-[11px] font-bold transition-all active:scale-95 flex items-center justify-center flex-shrink-0"
                      style={{ background: "rgba(255,59,48,0.10)", color: "#ff7b72", border: "1px solid rgba(255,59,48,0.18)" }}
                      onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,59,48,0.22)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,59,48,0.10)"; e.currentTarget.style.transform = ""; }}
                    >-{v}</button>
                  ))}
                </div>
              </div>
            </div>
          ))}
          {accounts.length === 0 && <p className="text-center text-[13px] text-[var(--c-muted)] py-4">No accounts added</p>}
        </div>
      </div>

      {/* Credit Cards */}
      <div className="px-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[18px] font-bold" style={{ color: "var(--c-text)" }}>Credit Cards</h2>
          <button
            onClick={() => openModal("card")}
            className="flex items-center gap-1.5 text-[13px] font-semibold px-3 py-1.5 rounded-xl transition-all"
            style={{ color: "#f43f5e", background: "rgba(244,63,94,0.10)" }}
            onMouseEnter={e => (e.currentTarget.style.opacity = "0.75")}
            onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>

        <div className="bubble p-5 mb-4 border-l-4 border-l-red-500">
          <p className="text-[12px] font-medium uppercase tracking-wide" style={{ color: "var(--c-muted)" }}>Total Outstanding</p>
          <p className="text-[24px] font-bold mt-1" style={{ color: "var(--c-text)" }}>
            {isPrivacyMode ? "******" : formatAmount(totalCardBalance, "USD")}
          </p>
        </div>

        <div className="grid gap-3">
          {[...cards].sort((a,b) => (b.isDefault?1:0) - (a.isDefault?1:0)).map(card => (
            <div key={card.id} className="bubble p-4 relative group cursor-pointer" onClick={(e) => { if ((e.target as HTMLElement).closest('button')) return; setViewingDetails({type: "card", id: card.id}); }}>
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(244,63,94,0.1)", color: "#f43f5e" }}>
                  <CreditCard className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-bold truncate flex items-center gap-2" style={{ color: "var(--c-text)" }}>
                    {card.name}
                    {card.isDefault && <span className="text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider font-bold" style={{background: "var(--pill-active-bg)", color: "var(--c-accent)"}}>Default</span>}
                  </p>
                  <p className="text-[12px] font-mono mt-0.5" style={{ color: "var(--c-muted)" }}>
                    •••• {isPrivacyMode ? "****" : card.mask}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-[16px] font-bold" style={{ color: "var(--c-text)" }}>
                    {isPrivacyMode ? "****" : formatAmount(card.balance, card.currency)}
                  </p>
                  <p className="text-[11px] mt-0.5" style={{ color: "var(--c-dim)" }}>
                    {isPrivacyMode ? "****" : `${formatAmount(card.limit - card.balance, card.currency)} Available`}
                  </p>
                </div>
                <div className="flex gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity bg-[var(--c-surface)] pl-2">
                  <button onClick={() => openModal("card", card.id)} className="p-1 text-blue-500 bg-blue-500/10 rounded hover:bg-blue-500/20"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => handleDeleteRequest("card", card.id)} className="p-1 text-red-500 bg-red-500/10 rounded hover:bg-red-500/20"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>

              {/* Progress bar for limit */}
              {card.limit > 0 && (
                <div className="mt-4 mb-2">
                  <div className="flex justify-between items-center mb-1.5 px-0.5">
                    <p className="text-[11px] font-semibold" style={{ color: "var(--c-dim)" }}>
                      Limit: {isPrivacyMode ? "****" : formatAmount(card.limit, card.currency)}
                    </p>
                    <p className="text-[11px] font-bold" style={{ color: (card.balance / card.limit) > 0.9 ? "#FF3B30" : (card.balance / card.limit) > 0.5 ? "#FF9500" : "#34C759" }}>
                      {((card.balance / card.limit) * 100).toFixed(0)}% Used
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "var(--c-surface-2)" }}>
                      <div 
                        className="h-full rounded-full transition-all duration-500" 
                        style={{ 
                          width: `${Math.min(100, (card.balance / card.limit) * 100)}%`, 
                          background: (card.balance / card.limit) > 0.9 ? "#FF3B30" : (card.balance / card.limit) > 0.5 ? "#FF9500" : "#34C759"
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Quick adjust chips - two rows */}
              <div className="mt-3 space-y-1.5">
                <div className="flex gap-1.5">
                  {CARD_CHIPS.map(v => (
                    <button
                      key={`+${v}`}
                      onClick={() => adjustCard(card.id, v)}
                      className="w-[42px] py-1.5 rounded-xl text-[11px] font-bold transition-all active:scale-95 flex items-center justify-center flex-shrink-0"
                      style={{ background: "rgba(255,59,48,0.10)", color: "#ff7b72", border: "1px solid rgba(255,59,48,0.18)" }}
                      onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,59,48,0.22)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,59,48,0.10)"; e.currentTarget.style.transform = ""; }}
                    >+{v}</button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  {CARD_CHIPS.map(v => (
                    <button
                      key={`-${v}`}
                      onClick={() => adjustCard(card.id, -v)}
                      className="flex-1 lg:flex-none lg:px-3 py-1.5 lg:py-1 rounded-xl text-[11px] lg:text-[10px] font-bold transition-all active:scale-95"
                      style={{ background: "rgba(52,199,89,0.12)", color: "#34C759", border: "1px solid rgba(52,199,89,0.2)" }}
                      onMouseEnter={e => { e.currentTarget.style.background = "rgba(52,199,89,0.25)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "rgba(52,199,89,0.12)"; e.currentTarget.style.transform = ""; }}
                    >-{v}</button>
                  ))}
                </div>
              </div>
            </div>
          ))}
          {cards.length === 0 && <p className="text-center text-[13px] text-[var(--c-muted)] py-4">No cards added</p>}
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center px-4" style={{ background: "var(--c-overlay)", backdropFilter: "blur(4px)" }}>
          <div className="w-full max-w-sm rounded-2xl p-5 max-h-[90dvh] overflow-y-auto scroll-ios" style={{ background: "var(--c-modal)", border: "1px solid var(--c-modal-border)", boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-[18px] text-[var(--c-text)]">
                {editingId ? "Edit" : "Add"} {modalType === "account" ? "Account" : "Card"}
              </h3>
              <button onClick={closeModal} className="text-[var(--c-muted)] hover:text-[var(--c-text)]"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-[12px] font-semibold mb-1 block text-[var(--c-dim)]">Name</label>
                <input placeholder={modalType === "account" ? "e.g. Emirates NBD" : "e.g. Visa Platinum"} value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} style={inp} onFocus={fi} onBlur={fo} />
              </div>
              <div>
                <label className="text-[12px] font-semibold mb-1 block text-[var(--c-dim)]">{modalType === "card" ? "Amount Used" : "Balance"}</label>
                <input type="number" placeholder="0.00" value={formData.balance} onChange={e => setFormData({...formData, balance: e.target.value})} style={inp} onFocus={fi} onBlur={fo} />
              </div>
              {modalType === "card" && (
                <div>
                  <label className="text-[12px] font-semibold mb-1 block text-[var(--c-dim)]">Credit Limit</label>
                  <input type="number" placeholder="0.00" value={formData.limit} onChange={e => setFormData({...formData, limit: e.target.value})} style={inp} onFocus={fi} onBlur={fo} />
                </div>
              )}
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-[12px] font-semibold mb-1 block text-[var(--c-dim)]">Last 4 Digits</label>
                  <input placeholder="1234" maxLength={4} value={formData.mask} onChange={e => setFormData({...formData, mask: e.target.value})} style={inp} onFocus={fi} onBlur={fo} />
                </div>
                <div className="flex-1">
                  <label className="text-[12px] font-semibold mb-1 block text-[var(--c-dim)]">Currency</label>
                  <div className="relative">
                    <select
                      value={formData.currency}
                      onChange={e => setFormData({...formData, currency: e.target.value})}
                      style={{ ...inp, appearance: "none", paddingRight: "32px", cursor: "pointer" }}
                      onFocus={fi} onBlur={fo}
                    >
                      {DEFAULT_CURRENCIES.map(c => (
                        <option key={c.code} value={c.code} style={{ background: "var(--c-modal)" }}>
                          {c.code} - {c.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none" style={{ color: "var(--c-dim)" }} />
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 mt-4 pt-4" style={{borderTop: "1px solid var(--c-divider)"}}>
                <input 
                  type="checkbox" 
                  id="isDefault" 
                  checked={formData.isDefault} 
                  onChange={e => setFormData({...formData, isDefault: e.target.checked})}
                  className="w-4 h-4 rounded text-blue-500 bg-[var(--c-input-bg)] border-[var(--c-input-border)] focus:ring-0 cursor-pointer"
                />
                <label htmlFor="isDefault" className="text-[13px] font-semibold cursor-pointer select-none text-[var(--c-text)]">
                  Set as Default Account
                </label>
              </div>

              <button 
                onClick={handleSave} 
                disabled={!formData.name}
                className="w-full mt-2 py-3 rounded-xl font-bold text-white transition-opacity disabled:opacity-50"
                style={{ background: "var(--c-accent-solid)" }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center px-4 animate-in fade-in" style={{ background: "var(--c-overlay)", backdropFilter: "blur(4px)" }}>
          <div className="w-full max-w-sm rounded-2xl p-5 shadow-2xl scale-in" style={{ background: "var(--c-modal)", border: "1px solid var(--c-modal-border)" }}>
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-12 h-12 rounded-full flex items-center justify-center bg-red-500/10 text-red-500">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-[18px] text-[var(--c-text)]">Delete {deleteConfirm.type === "account" ? "Account" : "Card"}?</h3>
                <p className="text-[13px] text-[var(--c-muted)] mt-1">This action cannot be undone. Are you sure you want to proceed?</p>
              </div>
              <div className="flex gap-3 w-full mt-2">
                <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-3 rounded-xl font-semibold text-[var(--c-text)] bg-[var(--c-surface-2)] transition-opacity hover:opacity-80">
                  Cancel
                </button>
                <button onClick={confirmDelete} className="flex-1 py-3 rounded-xl font-bold text-white bg-red-500 transition-opacity hover:opacity-90">
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Account Details Viewing Modal */}
      {viewingDetails && (() => {
        const detail = viewingDetails.type === "account" 
          ? accounts.find(a => a.id === viewingDetails.id) 
          : cards.find(c => c.id === viewingDetails.id);
        
        if (!detail) return null;
        
        const isCard = viewingDetails.type === "card";
        const cDetail = detail as Card;

        return (
          <div className="fixed inset-0 z-[300] flex items-center justify-center px-4 animate-in fade-in" style={{ background: "var(--c-overlay)", backdropFilter: "blur(4px)" }} onClick={() => setViewingDetails(null)}>
            <div className="w-full max-w-sm rounded-3xl p-6 shadow-2xl scale-in" style={{ background: "var(--c-modal)", border: "1px solid var(--c-modal-border)" }} onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl flex items-center justify-center" style={{ background: isCard ? "rgba(244,63,94,0.1)" : "var(--nav-active-bg)", color: isCard ? "#f43f5e" : "var(--c-accent)" }}>
                    {isCard ? <CreditCard className="w-7 h-7" /> : <Landmark className="w-7 h-7" />}
                  </div>
                  <div>
                    <h3 className="font-bold text-[20px] text-[var(--c-text)] leading-tight">{detail.name}</h3>
                    <p className="text-[13px] font-mono mt-1 text-[var(--c-muted)]">•••• {detail.mask}</p>
                    {detail.isDefault && <span className="inline-block mt-1.5 text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider font-bold" style={{background: "var(--pill-active-bg)", color: "var(--c-accent)"}}>Default</span>}
                  </div>
                </div>
                <button onClick={() => setViewingDetails(null)} className="text-[var(--c-muted)] hover:text-[var(--c-text)] p-1 -m-1"><X className="w-5 h-5"/></button>
              </div>

              <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
                <div className="p-4 rounded-2xl" style={{background: "var(--c-surface)"}}>
                  <p className="text-[12px] font-medium text-[var(--c-dim)] uppercase tracking-wide mb-1">{isCard ? "Outstanding Balance" : "Current Balance"}</p>
                  <p className="text-[28px] font-bold text-[var(--c-text)]">{formatAmount(detail.balance, detail.currency)}</p>
                </div>

                {isCard && cDetail.limit > 0 && (
                  <div className="p-4 rounded-2xl" style={{background: "var(--c-surface)"}}>
                    <div className="flex justify-between mb-1">
                      <p className="text-[12px] font-medium text-[var(--c-dim)] uppercase tracking-wide">Credit Limit</p>
                      <p className="text-[12px] font-bold text-[var(--c-text)]">{formatAmount(cDetail.limit, detail.currency)}</p>
                    </div>
                    <div className="flex justify-between mb-3">
                      <p className="text-[12px] font-medium text-[var(--c-dim)] uppercase tracking-wide">Available</p>
                      <p className="text-[12px] font-bold text-[var(--c-text)]">{formatAmount(cDetail.limit - cDetail.balance, detail.currency)}</p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "var(--c-surface-2)" }}>
                        <div 
                          className="h-full rounded-full transition-all duration-500" 
                          style={{ 
                            width: `${Math.min(100, (cDetail.balance / cDetail.limit) * 100)}%`, 
                            background: (cDetail.balance / cDetail.limit) > 0.9 ? "#FF3B30" : (cDetail.balance / cDetail.limit) > 0.5 ? "#FF9500" : "#34C759"
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-bold w-8 text-right" style={{ color: (cDetail.balance / cDetail.limit) > 0.9 ? "#FF3B30" : (cDetail.balance / cDetail.limit) > 0.5 ? "#FF9500" : "#34C759" }}>
                        {((cDetail.balance / cDetail.limit) * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                )}

                {/* Linked Piggy Banks */}
                {(() => {
                  const linkedPiggy = piggyBank.filter(p => p.accountId === detail.id);
                  if (linkedPiggy.length === 0) return null;
                  return (
                    <div className="p-4 rounded-2xl space-y-3" style={{background: "var(--c-surface)"}}>
                      <p className="text-[12px] font-medium text-[var(--c-dim)] uppercase tracking-wide">Linked Piggy Banks</p>
                      {linkedPiggy.map(p => (
                        <div key={p.id} className="flex justify-between items-center pb-2 border-b border-[var(--c-divider)] last:border-0 last:pb-0">
                          <div>
                            <p className="text-[14px] font-bold text-[var(--c-text)]">{p.name}</p>
                            <p className="text-[11px] text-[var(--c-muted)]">Goal: {formatAmount(p.targetAmount, p.currency || "USD")}</p>
                          </div>
                          <p className="text-[13px] font-bold text-[var(--c-accent)]">{formatAmount(p.currentAmount || 0, p.currency || "USD")}</p>
                        </div>
                      ))}
                    </div>
                  );
                })()}

                {/* Linked Transactions */}
                {(() => {
                  if (!txData || !txData.data) return null;
                  const txAccs = JSON.parse(storage.getItem("mm_transaction_accounts") || "{}");
                  const linkedTxs = txData.data.filter((t:any) => txAccs[t.id] === detail.id);
                  if (linkedTxs.length === 0) return null;
                  
                  // Sort newest first, take top 5
                  const topTxs = linkedTxs.sort((a:any,b:any) => new Date(b.date).getTime() - new Date(a.date).getTime() || b.id - a.id).slice(0,5);

                  return (
                    <div className="p-4 rounded-2xl space-y-3" style={{background: "var(--c-surface)"}}>
                      <p className="text-[12px] font-medium text-[var(--c-dim)] uppercase tracking-wide">Recent Transactions</p>
                      {topTxs.map((t:any) => (
                        <div key={t.id} className="flex justify-between items-center pb-2 border-b border-[var(--c-divider)] last:border-0 last:pb-0">
                          <div>
                            <p className="text-[14px] font-bold text-[var(--c-text)] truncate flex-1 min-w-0">{t.description}</p>
                            <p className="text-[11px] text-[var(--c-muted)]">{formatDate(t.date)}</p>
                          </div>
                          <p className="text-[13px] font-bold" style={{color: t.type === "income" ? "#34C759" : "#BF5AF2"}}>
                            {t.type === "income" ? "+" : "-"}{formatAmount(t.amount, t.currency)}
                          </p>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              <div className="flex gap-2 mt-6">
                <button 
                  onClick={() => { setViewingDetails(null); openModal(viewingDetails.type, viewingDetails.id); }}
                  className="flex-1 py-3 rounded-xl font-bold text-white transition-opacity bg-blue-500 hover:opacity-90 flex items-center justify-center gap-2"
                >
                  <Edit2 className="w-4 h-4" /> Edit
                </button>
                <button 
                  onClick={() => { setViewingDetails(null); handleDeleteRequest(viewingDetails.type, viewingDetails.id); }}
                  className="flex-1 py-3 rounded-xl font-bold text-red-500 transition-opacity bg-red-500/10 hover:bg-red-500/20 flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
