import { storage } from "@/lib/storage";
import { useState, useEffect } from "react";
import { Plus, Trash2, Edit2, Target, DollarSign, X, AlertTriangle, ChevronDown } from "lucide-react";
import { formatCurrency } from "@/lib/api";

const inp: React.CSSProperties = { background:"var(--c-input-bg)", border:"1px solid var(--c-input-border)", borderRadius:"12px", padding:"12px 14px", fontSize:"15px", color:"var(--c-text)", outline:"none", width:"100%", fontFamily:"inherit", transition:"all 0.18s ease" };
const fi = (e:any)=>{ e.target.style.borderColor="var(--c-input-focus)"; e.target.style.boxShadow="0 0 0 3px var(--c-input-focus-shadow)"; e.target.style.background="var(--c-surface-2)"; };
const fo = (e:any)=>{ e.target.style.borderColor="var(--c-input-border)"; e.target.style.boxShadow="none"; e.target.style.background="var(--c-input-bg)"; };

const barColor = (pct:number) => pct>=100?"#34C759":pct>=50?"#FF9500":"#BF5AF2";

export default function PiggyBank() {
  const [goals, setGoals] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const user = (JSON.parse(storage.getItem("mm_user") || "{}") || {});
  
  const [form, setForm] = useState({ name: "", targetAmount: "", currentAmount: "", currency: user.currency ?? "USD", deadline: "", accountId: "" });

  const [addFundsId, setAddFundsId] = useState<number | null>(null);
  const [addFundsAmount, setAddFundsAmount] = useState("");

  useEffect(() => {
    const saved = JSON.parse(storage.getItem("mm_piggy_bank") || "[]");
    setGoals(saved);
    const savedAcc = JSON.parse(storage.getItem("mm_accounts") || "[]");
    setAccounts(savedAcc);
  }, []);

  const saveGoals = (newGoals: any[]) => {
    setGoals(newGoals);
    storage.setItem("mm_piggy_bank", JSON.stringify(newGoals));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      targetAmount: Number(form.targetAmount),
      currentAmount: Number(form.currentAmount) || 0,
      currency: form.currency,
      deadline: form.deadline || undefined,
      accountId: form.accountId || undefined,
    };

    if (editingId) {
      saveGoals(goals.map(g => g.id === editingId ? { ...g, ...payload } : g));
    } else {
      saveGoals([...goals, { id: Date.now(), ...payload, createdAt: new Date().toISOString() }]);
    }
    setShowModal(false);
  };

  const handleDelete = (id: number) => {
    saveGoals(goals.filter(g => g.id !== id));
  };

  const handleAddFunds = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addFundsId || !addFundsAmount) return;
    const amt = Number(addFundsAmount);
    saveGoals(goals.map(g => g.id === addFundsId ? { ...g, currentAmount: (g.currentAmount || 0) + amt } : g));
    setAddFundsId(null);
    setAddFundsAmount("");
  };

  return (
    <div className="page-bg pb-10">
      <div className="px-5 pt-6 pb-4 flex items-end justify-between">
        <div>
          <h1 className="text-[22px] font-bold flex items-center gap-2" style={{color:"var(--c-text)",letterSpacing:"-0.4px"}}>
            <Target className="w-6 h-6 text-purple-500" /> Piggy Bank
          </h1>
          <p className="text-[13px] mt-0.5" style={{color:"var(--c-muted)"}}>Track your savings goals</p>
        </div>
        <button onClick={()=>{
            setEditingId(null);
            setForm({ name: "", targetAmount: "", currentAmount: "", currency: user.currency ?? "USD", deadline: "", accountId: "" });
            setShowModal(true);
        }} className="purple-btn flex items-center gap-1.5 px-4 py-2.5 text-[14px]" style={{borderRadius:"16px"}}>
          <Plus className="h-4 w-4"/>Add
        </button>
      </div>

      <div className="px-5 space-y-4">
        {goals.length === 0 ? (
          <div className="bubble rounded-[22px] flex flex-col items-center justify-center py-16">
            <Target className="h-10 w-10 mb-3" style={{color:"var(--c-dim)"}}/>
            <p className="text-[15px] font-semibold" style={{color:"var(--c-muted)"}}>No goals yet</p>
            <p className="text-[13px] mt-1" style={{color:"var(--c-dim)"}}>Tap Add to create a savings goal</p>
          </div>
        ) : goals.map(g => {
          const pct = Math.min(100, ((g.currentAmount||0) / g.targetAmount) * 100) || 0;
          const bc = barColor(pct);
          const linkedAccount = g.accountId ? accounts.find(a => a.id === g.accountId) : null;
          const shortfall = linkedAccount && linkedAccount.balance < (g.currentAmount || 0);

          return (
            <div key={g.id} className="bubble rounded-[22px] p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0 pr-4">
                  <p className="text-[16px] font-bold truncate" style={{color:"var(--c-text)"}}>{g.name}</p>
                  <p className="text-[13px] mt-0.5" style={{color:"var(--c-muted)"}}>
                    Saved <strong style={{color:"var(--c-text)"}}>{formatCurrency(g.currentAmount||0, g.currency)}</strong> of {formatCurrency(g.targetAmount, g.currency)}
                  </p>
                  {g.deadline && <p className="text-[11px] mt-1" style={{color:"var(--c-dim)"}}>Goal by {new Date(g.deadline).toLocaleDateString()}</p>}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button onClick={()=>{
                    setEditingId(g.id);
                    setForm({ name: g.name, targetAmount: String(g.targetAmount), currentAmount: String(g.currentAmount||0), currency: g.currency, deadline: g.deadline || "", accountId: g.accountId || "" });
                    setShowModal(true);
                  }} className="h-8 w-8 rounded-xl flex items-center justify-center transition-opacity" style={{background:"rgba(59,130,246,0.10)",color:"#3b82f6",border:"none",cursor:"pointer"}}><Edit2 className="h-3.5 w-3.5"/></button>
                  <button onClick={()=>handleDelete(g.id)} className="h-8 w-8 rounded-xl flex items-center justify-center" style={{background:"rgba(255,59,48,0.10)",color:"#ff7b72",border:"none",cursor:"pointer"}}><Trash2 className="h-3.5 w-3.5"/></button>
                </div>
              </div>
              
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-1 h-3.5 rounded-full overflow-hidden" style={{background:"var(--c-surface-2)"}}>
                  <div className="h-full rounded-full transition-all duration-1000" style={{width:`${pct}%`,background:`linear-gradient(90deg,${bc},${bc}bb)`,boxShadow:`0 0 12px ${bc}44`}}/>
                </div>
                <span className="text-[13px] font-bold w-10 text-right" style={{color:bc}}>{pct.toFixed(0)}%</span>
              </div>

              {shortfall && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl mb-3" style={{background:"rgba(255,149,0,0.1)", color:"#FF9500"}}>
                  <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                  <p className="text-[12px] font-semibold leading-tight">
                    Warning: Linked account "{linkedAccount.name}" has a balance of {formatCurrency(linkedAccount.balance, linkedAccount.currency)}, which is lower than the {formatCurrency(g.currentAmount || 0, g.currency)} saved for this goal.
                  </p>
                </div>
              )}

              {pct >= 100 ? (
                <div className="text-center py-2 rounded-xl text-[13px] font-bold" style={{background:"rgba(52,199,89,0.10)",color:"#34C759"}}>
                  Goal Reached! 🎉
                </div>
              ) : (
                <button 
                  onClick={()=>setAddFundsId(g.id)}
                  className="w-full py-2.5 rounded-xl font-bold text-[13px] flex items-center justify-center gap-2 transition-transform active:scale-95" 
                  style={{background:"var(--c-surface)",color:"var(--c-text)",border:"1px solid var(--c-divider)"}}
                >
                  <DollarSign className="w-4 h-4"/> Add Funds
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Goal Edit/Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center">
          <div className="absolute inset-0" style={{background:"var(--c-overlay)",backdropFilter:"blur(8px)"}} onClick={()=>setShowModal(false)}/>
          <div className="relative w-full sm:max-w-[420px] rounded-t-[32px] sm:rounded-[28px] p-6 pb-[calc(24px+env(safe-area-inset-bottom))] max-h-[90dvh] overflow-y-auto scroll-ios"
            style={{background:"var(--c-modal)",backdropFilter:"blur(60px)",WebkitBackdropFilter:"blur(60px)",border:"1px solid var(--c-modal-border)",boxShadow:"0 -8px 60px rgba(0,0,0,0.25)"}}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[18px] font-bold" style={{color:"var(--c-text)"}}>{editingId ? "Edit" : "Create"} Goal</h2>
              <button onClick={()=>setShowModal(false)} className="h-8 w-8 rounded-full flex items-center justify-center" style={{background:"var(--c-surface-2)",border:"none",cursor:"pointer"}}><X className="h-4 w-4" style={{color:"var(--c-muted)"}}/></button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <input placeholder="Goal name (e.g. Vacation)" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} required style={inp} onFocus={fi} onBlur={fo}/>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input type="number" min="0" step="0.01" placeholder="Target Amount" value={form.targetAmount} onChange={e=>setForm(f=>({...f,targetAmount:e.target.value}))} required style={inp} onFocus={fi} onBlur={fo}/>
                <input type="number" min="0" step="0.01" placeholder="Current Saved" value={form.currentAmount} onChange={e=>setForm(f=>({...f,currentAmount:e.target.value}))} style={inp} onFocus={fi} onBlur={fo}/>
              </div>
              <div className="relative">
                <select value={form.accountId} onChange={e=>setForm(f=>({...f,accountId:e.target.value}))} style={{...inp, appearance:"none"}} onFocus={fi} onBlur={fo}>
                  <option value="" style={{background:"var(--c-modal)"}}>No Linked Account</option>
                  {accounts.map(a => (
                    <option key={a.id} value={a.id} style={{background:"var(--c-modal)"}}>
                      Link to: {a.name} ({formatCurrency(a.balance, a.currency)})
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none" style={{ color: "var(--c-dim)" }} />
              </div>
              <input type="date" placeholder="Deadline (Optional)" value={form.deadline} onChange={e=>setForm(f=>({...f,deadline:e.target.value}))} style={inp} onFocus={fi} onBlur={fo}/>
              <button type="submit" className="purple-btn w-full flex items-center justify-center gap-2 py-3.5 text-[15px]" style={{borderRadius:"16px", marginTop:"20px"}}>
                {editingId ? "Save Changes" : "Create Goal"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Funds Modal */}
      {addFundsId && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div className="absolute inset-0" style={{background:"var(--c-overlay)",backdropFilter:"blur(8px)"}} onClick={()=>setAddFundsId(null)}/>
          <div className="relative w-full max-w-[340px] rounded-[24px] p-6"
            style={{background:"var(--c-modal)",backdropFilter:"blur(60px)",border:"1px solid var(--c-modal-border)",boxShadow:"0 8px 32px rgba(0,0,0,0.2)"}}>
            <h3 className="text-[18px] font-bold text-center mb-2" style={{color:"var(--c-text)"}}>Add Funds</h3>
            <p className="text-[14px] text-center mb-6" style={{color:"var(--c-muted)"}}>
              How much are you adding to <strong>{goals.find(g=>g.id===addFundsId)?.name}</strong>?
            </p>
            <form onSubmit={handleAddFunds}>
              <input type="number" min="0.01" step="0.01" placeholder="Amount" value={addFundsAmount} onChange={e=>setAddFundsAmount(e.target.value)} required style={{...inp,fontSize:"22px",fontWeight:"700",textAlign:"center",marginBottom:"20px"}} autoFocus onFocus={fi} onBlur={fo}/>
              <div className="flex gap-2">
                <button type="button" onClick={()=>setAddFundsId(null)} className="flex-1 py-3 rounded-xl font-bold text-[14px]" style={{background:"var(--c-surface)",color:"var(--c-text)"}}>Cancel</button>
                <button type="submit" className="flex-1 py-3 rounded-xl font-bold text-[14px] text-white" style={{background:"var(--c-accent-solid)"}}>Add</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
