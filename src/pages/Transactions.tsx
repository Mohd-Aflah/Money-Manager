import { storage } from "@/lib/storage";
import { useState, useEffect, useMemo } from "react";
import { useListTransactions, useCreateTransaction, useDeleteTransaction, useUpdateTransaction, useListCategories } from "../api-client";
import { getListTransactionsQueryKey, getGetDashboardSummaryQueryKey, getGetRecentTransactionsQueryKey, getGetCategoryBreakdownQueryKey } from "../api-client";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatDate } from "@/lib/api";
import { Plus, Trash2, Search, ArrowUpRight, ArrowDownRight, Loader2, X, ChevronDown, Edit2, Settings2 } from "lucide-react";
import { AccountSelector } from "@/components/AccountSelector";

interface QuickAdd {
  id: string;
  name: string;
  amount: number;
  type: "income" | "expense";
  categoryId?: string;
  accountId?: string;
}

const adjustAccountBalance = (accountId: string, amount: number, type: "income" | "expense", isRevert: boolean = false) => {
  if (!accountId) return;
  const accounts = JSON.parse(storage.getItem("mm_accounts") || "[]");
  const cards = JSON.parse(storage.getItem("mm_cards") || "[]");
  
  let bankEffect = type === "expense" ? -amount : amount;
  if (isRevert) bankEffect = -bankEffect;

  let cardEffect = type === "expense" ? amount : -amount;
  if (isRevert) cardEffect = -cardEffect;

  let found = false;
  const nextAccounts = accounts.map((a: any) => {
    if (a.id === accountId) {
      found = true;
      return { ...a, balance: a.balance + bankEffect };
    }
    return a;
  });

  if (found) {
    storage.setItem("mm_accounts", JSON.stringify(nextAccounts));
    return;
  }

  const nextCards = cards.map((c: any) => {
    if (c.id === accountId) {
       return { ...c, balance: c.balance + cardEffect };
    }
    return c;
  });

  storage.setItem("mm_cards", JSON.stringify(nextCards));
};

const PAGE_SIZE = 20;

const inp: React.CSSProperties = { background:"var(--c-input-bg)", border:"1px solid var(--c-input-border)", borderRadius:"14px", padding:"12px 14px", fontSize:"15px", color:"var(--c-text)", outline:"none", width:"100%", fontFamily:"inherit", transition:"all 0.18s ease" };
const fi = (e:any)=>{ e.target.style.borderColor="var(--c-input-focus)"; e.target.style.boxShadow="0 0 0 3px var(--c-input-focus-shadow)"; e.target.style.background="var(--c-surface-2)"; };
const fo = (e:any)=>{ e.target.style.borderColor="var(--c-input-border)"; e.target.style.boxShadow="none"; e.target.style.background="var(--c-input-bg)"; };

export default function Transactions() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const user = (JSON.parse(storage.getItem("mm_user") || "{}") || {});
  const [form, setForm] = useState({ type:"expense" as "income"|"expense", amount:"", description:"", notes:"", date:new Date().toISOString().slice(0,10), categoryId:"", accountId:"", currency:user.currency??"USD" });

  const [accountsList, setAccountsList] = useState<any[]>([]);
  const [cardsList, setCardsList] = useState<any[]>([]);
  const [quickAdds, setQuickAdds] = useState<QuickAdd[]>([]);
  const [showManageQA, setShowManageQA] = useState(false);
  const [qaForm, setQaForm] = useState<QuickAdd>({ id: "", name: "", amount: 0, type: "expense", categoryId: "", accountId: "" });
  const [editingQaId, setEditingQaId] = useState<string | null>(null);
  const [pendingQuickAdd, setPendingQuickAdd] = useState<QuickAdd | null>(null);
  const [qaAccountId, setQaAccountId] = useState("");

  useEffect(() => {
    const a = JSON.parse(storage.getItem("mm_accounts") || "[]");
    const c = JSON.parse(storage.getItem("mm_cards") || "[]");
    setAccountsList(a);
    setCardsList(c);
  }, [showModal, showManageQA]);

  const params: any = { page, limit: PAGE_SIZE };
  if (search) params.search = search;
  if (typeFilter !== "all") params.type = typeFilter;

  const { data, isLoading } = useListTransactions(params);
  const { data: categories } = useListCategories({});

  const createMutation = useCreateTransaction({ mutation: { onSuccess: ()=>{ setShowModal(false); setForm({type:"expense",amount:"",description:"",notes:"",date:new Date().toISOString().slice(0,10),categoryId:"",accountId:"",currency:user.currency??"USD"}); qc.invalidateQueries({queryKey:getListTransactionsQueryKey(params)}); qc.invalidateQueries({queryKey:getGetDashboardSummaryQueryKey({})}); qc.invalidateQueries({queryKey:getGetRecentTransactionsQueryKey()}); qc.invalidateQueries({queryKey:getGetCategoryBreakdownQueryKey({})}); } } });
  const deleteMutation = useDeleteTransaction({ mutation: { onSuccess: ()=>{ qc.invalidateQueries({queryKey:getListTransactionsQueryKey(params)}); qc.invalidateQueries({queryKey:getGetDashboardSummaryQueryKey({})}); } } });
  const updateMutation = useUpdateTransaction({ mutation: { onSuccess: ()=>{ setShowModal(false); setEditingTxId(null); setForm({type:"expense",amount:"",description:"",notes:"",date:new Date().toISOString().slice(0,10),categoryId:"",accountId:"",currency:user.currency??"USD"}); qc.invalidateQueries({queryKey:getListTransactionsQueryKey(params)}); qc.invalidateQueries({queryKey:getGetDashboardSummaryQueryKey({})}); qc.invalidateQueries({queryKey:getGetRecentTransactionsQueryKey()}); qc.invalidateQueries({queryKey:getGetCategoryBreakdownQueryKey({})}); } } });

  const [editingTxId, setEditingTxId] = useState<number | null>(null);

  const openAddModal = () => {
    setEditingTxId(null);
    let defaultAccId = "";
    const a = JSON.parse(storage.getItem("mm_accounts") || "[]");
    const c = JSON.parse(storage.getItem("mm_cards") || "[]");
    const defA = a.find((x:any)=>x.isDefault);
    const defC = c.find((x:any)=>x.isDefault);
    if (defA) defaultAccId = defA.id;
    else if (defC) defaultAccId = defC.id;
    else if (a.length > 0) defaultAccId = a[0].id;
    else if (c.length > 0) defaultAccId = c[0].id;

    setForm({type:"expense",amount:"",description:"",notes:"",date:new Date().toISOString().slice(0,10),categoryId:"",accountId:defaultAccId,currency:user.currency??"USD"});
    setShowModal(true);
  };

  const openEditModal = (tx: any) => {
    setEditingTxId(tx.id);
    const txAccounts = JSON.parse(storage.getItem("mm_transaction_accounts") || "{}");
    setForm({
      type: tx.type,
      amount: String(tx.amount),
      description: tx.description,
      notes: tx.notes || "",
      date: tx.date,
      categoryId: tx.categoryId ? String(tx.categoryId) : "",
      accountId: txAccounts[tx.id] || "",
      currency: tx.currency
    });
    setShowModal(true);
  };


  useEffect(() => {
    const saved = storage.getItem("mm_quick_adds");
    if (saved) {
      setQuickAdds(JSON.parse(saved));
    } else {
      const defaultQA: QuickAdd[] = [
        { id: "1", name: "Coffee", amount: 5, type: "expense" },
        { id: "2", name: "Groceries", amount: 50, type: "expense" },
        { id: "3", name: "Salary", amount: 1000, type: "income" }
      ];
      setQuickAdds(defaultQA);
      storage.setItem("mm_quick_adds", JSON.stringify(defaultQA));
    }
  }, []);

  const saveQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    let updated;
    if (editingQaId) {
      updated = quickAdds.map(q => q.id === editingQaId ? { ...qaForm, id: editingQaId } : q);
    } else {
      updated = [...quickAdds, { ...qaForm, id: Date.now().toString() }];
    }
    setQuickAdds(updated);
    storage.setItem("mm_quick_adds", JSON.stringify(updated));
    setQaForm({ id: "", name: "", amount: 0, type: "expense", categoryId: "", accountId: "" });
    setEditingQaId(null);
  };

  const deleteQuickAdd = (id: string) => {
    const updated = quickAdds.filter(q => q.id !== id);
    setQuickAdds(updated);
    storage.setItem("mm_quick_adds", JSON.stringify(updated));
  };

  const txList = useMemo(() => {
    const list = data?.data ?? [];
    return [...list].sort((a: any, b: any) => {
      const dateDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
      if (dateDiff === 0) return b.id - a.id;
      return dateDiff;
    });
  }, [data]);
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="page-bg pb-10">
      <div className="px-5 pt-6 pb-4 flex items-end justify-between">
        <div>
          <h1 className="text-[22px] font-bold" style={{color:"var(--c-text)",letterSpacing:"-0.4px"}}>Transactions</h1>
          <p className="text-[13px] mt-0.5" style={{color:"var(--c-muted)"}}>{total} total</p>
        </div>
        <button onClick={openAddModal} className="purple-btn flex items-center gap-1.5 px-4 py-2.5 text-[14px]" style={{borderRadius:"16px"}}>
          <Plus className="h-4 w-4"/>Add
        </button>
      </div>

      {/* Quick Adds */}
      <div className="px-5 mb-4">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2">
          {quickAdds.map(qa => (
            <button
              key={qa.id}
              onClick={() => {
                let defaultId = qa.accountId || "";
                if (!defaultId) {
                  const a = accountsList;
                  const c = cardsList;
                  const defA = a.find((x:any)=>x.isDefault);
                  const defC = c.find((x:any)=>x.isDefault);
                  if (defA) defaultId = defA.id;
                  else if (defC) defaultId = defC.id;
                  else if (a.length > 0) defaultId = a[0].id;
                  else if (c.length > 0) defaultId = c[0].id;
                }
                setQaAccountId(defaultId);
                setPendingQuickAdd(qa);
              }}
              className="flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-[12px] font-semibold transition-all active:scale-95 w-full sm:w-auto"
              style={{
                background: qa.type === "income" ? "rgba(52,199,89,0.15)" : "rgba(191,90,242,0.15)",
                color: qa.type === "income" ? "#34C759" : "var(--c-accent)",
                border: `1px solid ${qa.type === "income" ? "rgba(52,199,89,0.2)" : "rgba(191,90,242,0.2)"}`
              }}
              disabled={createMutation.isPending}
            >
              {qa.type === "income" ? <ArrowUpRight className="h-3.5 w-3.5 flex-shrink-0"/> : <ArrowDownRight className="h-3.5 w-3.5 flex-shrink-0"/>}
              <span className="truncate">{qa.name}</span> {formatCurrency(qa.amount, user.currency ?? "USD")}
            </button>
          ))}
          <button 
            onClick={() => setShowManageQA(true)}
            className="flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-full transition-opacity active:scale-95 w-full sm:w-auto text-[11px] sm:text-[12px] font-semibold"
            style={{background:"var(--c-surface-2)", color:"var(--c-text)"}}
          >
            <Settings2 className="h-3.5 w-3.5 flex-shrink-0" /> Manage
          </button>
        </div>
      </div>

      <div className="px-5 mb-4 flex gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none" style={{color:"var(--c-dim)"}}/>
          <input placeholder="Search…" value={search} onChange={(e)=>{setSearch(e.target.value);setPage(1);}} style={{...inp,paddingLeft:"36px"}} onFocus={fi} onBlur={fo}/>
        </div>
        <div className="relative">
          <select value={typeFilter} onChange={(e)=>{setTypeFilter(e.target.value);setPage(1);}} style={{...inp,padding:"12px 34px 12px 14px",width:"auto",appearance:"none",WebkitAppearance:"none",cursor:"pointer"}} onFocus={fi} onBlur={fo}>
            <option value="all" style={{background:"var(--c-modal)"}}>All</option>
            <option value="income" style={{background:"var(--c-modal)"}}>Income</option>
            <option value="expense" style={{background:"var(--c-modal)"}}>Expense</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none" style={{color:"var(--c-dim)"}}/>
        </div>
      </div>

      <div className="px-5">
        <div className="bubble rounded-[22px] overflow-hidden">
          {isLoading ? (
            <div className="flex justify-center py-16"><div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{borderColor:"var(--c-accent-solid) transparent transparent transparent"}}/></div>
          ) : txList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <p className="text-[15px] font-semibold" style={{color:"var(--c-muted)"}}>No transactions</p>
              <p className="text-[13px] mt-1" style={{color:"var(--c-dim)"}}>Tap Add to record one</p>
            </div>
          ) : (
            txList.map((tx:any)=>(
              <div key={tx.id} className="flex items-center gap-3 px-5 py-3.5 group" style={{borderBottom:"1px solid var(--c-divider)"}}>
                <div className="h-10 w-10 rounded-2xl flex items-center justify-center flex-shrink-0" style={{background:tx.type==="income"?"rgba(52,199,89,0.12)":"rgba(191,90,242,0.12)"}}>
                  {tx.type==="income"?<ArrowUpRight className="h-5 w-5" style={{color:"#34C759"}}/>:<ArrowDownRight className="h-5 w-5" style={{color:"#BF5AF2"}}/>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-semibold truncate" style={{color:"var(--c-text)"}}>{tx.description}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[11px]" style={{color:"var(--c-dim)"}}>{formatDate(tx.date)}</span>
                    {tx.category&&<span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{background:"var(--pill-active-bg)",color:"var(--c-accent)"}}>{tx.category.name}</span>}
                  </div>
                </div>
                <span className="text-[14px] font-bold flex-shrink-0 mr-2" style={{color:tx.type==="income"?"#34C759":"#BF5AF2"}}>
                  {tx.type==="income"?"+":"-"}{formatCurrency(tx.amount,tx.currency)}
                </span>
                <div className="flex gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity bg-[var(--c-surface)] pl-2">
                  <button onClick={() => openEditModal(tx)} className="h-7 w-7 rounded-xl flex items-center justify-center transition-opacity" style={{background:"rgba(59,130,246,0.10)",color:"#3b82f6",border:"none",cursor:"pointer"}}>
                    <Edit2 className="h-3.5 w-3.5"/>
                  </button>
                  <button onClick={()=>{
                    const txAccs = JSON.parse(storage.getItem("mm_transaction_accounts") || "{}");
                    const accId = txAccs[tx.id];
                    if (accId) adjustAccountBalance(accId, Number(tx.amount), tx.type, true);
                    deleteMutation.mutate({id:tx.id});
                  }} className="h-7 w-7 rounded-xl flex items-center justify-center transition-opacity" style={{background:"rgba(255,59,48,0.10)",color:"#ff7b72",border:"none",cursor:"pointer"}}>
                    <Trash2 className="h-3.5 w-3.5"/>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <span className="text-[12px]" style={{color:"var(--c-dim)"}}>Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              {[{l:"Previous",d:page===1,a:()=>setPage(p=>p-1)},{l:"Next",d:page===totalPages,a:()=>setPage(p=>p+1)}].map(({l,d,a})=>(
                <button key={l} disabled={d} onClick={a} className="px-4 py-2 rounded-xl text-[13px] font-semibold"
                  style={{background:d?"var(--c-surface)":"var(--pill-active-bg)",color:d?"var(--c-dim)":"var(--c-accent)",border:"none",cursor:d?"not-allowed":"pointer"}}>{l}</button>
              ))}
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div className="absolute inset-0" style={{background:"var(--c-overlay)",backdropFilter:"blur(8px)"}} onClick={()=>setShowModal(false)}/>
          <div className="relative w-full sm:max-w-[420px] rounded-t-[32px] sm:rounded-[28px] p-6 pb-[calc(24px+env(safe-area-inset-bottom))] max-h-[90dvh] overflow-y-auto scroll-ios"
            style={{background:"var(--c-modal)",backdropFilter:"blur(60px)",WebkitBackdropFilter:"blur(60px)",border:"1px solid var(--c-modal-border)",boxShadow:"0 -8px 60px rgba(0,0,0,0.3)"}}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[18px] font-bold" style={{color:"var(--c-text)"}}>{editingTxId ? "Edit" : "Add"} Transaction</h2>
              <button onClick={()=>setShowModal(false)} className="h-8 w-8 rounded-full flex items-center justify-center" style={{background:"var(--c-surface-2)",border:"none",cursor:"pointer"}}><X className="h-4 w-4" style={{color:"var(--c-muted)"}}/></button>
            </div>
            <form onSubmit={(e)=>{
              e.preventDefault();
              const payload = {type:form.type,amount:Number(form.amount),description:form.description,notes:form.notes||undefined,date:form.date,categoryId:form.categoryId?Number(form.categoryId):undefined,currency:form.currency};
              if (editingTxId) {
                const oldTx = txList.find((t:any) => t.id === editingTxId);
                const txAccs = JSON.parse(storage.getItem("mm_transaction_accounts") || "{}");
                const oldAccId = txAccs[editingTxId];
                
                updateMutation.mutate({ id: editingTxId, data: payload as any }, {
                  onSuccess: () => {
                    if (oldTx && oldAccId) adjustAccountBalance(oldAccId, Number(oldTx.amount), oldTx.type, true);
                    if (form.accountId) {
                      adjustAccountBalance(form.accountId, Number(form.amount), form.type);
                      txAccs[editingTxId] = form.accountId;
                      storage.setItem("mm_transaction_accounts", JSON.stringify(txAccs));
                    }
                  }
                });
              } else {
                createMutation.mutate({ data: payload as any }, {
                  onSuccess: (res: any) => {
                    const newId = res?.id ?? res?.data?.id;
                    if (form.accountId) {
                      adjustAccountBalance(form.accountId, Number(form.amount), form.type);
                      if (newId) {
                        const txAccs = JSON.parse(storage.getItem("mm_transaction_accounts") || "{}");
                        txAccs[newId] = form.accountId;
                        storage.setItem("mm_transaction_accounts", JSON.stringify(txAccs));
                      }
                    }
                  }
                });
              }
            }} className="space-y-3.5">
              <div className="flex rounded-2xl p-1" style={{background:"var(--c-surface)"}}>
                {(["expense","income"] as const).map(t=>(
                  <button key={t} type="button" onClick={()=>setForm(f=>({...f,type:t}))} className="flex-1 py-2.5 rounded-xl text-[14px] font-semibold transition-all capitalize"
                    style={{background:form.type===t?"var(--pill-active-bg)":"transparent",color:form.type===t?"var(--c-accent)":"var(--c-muted)",border:"none",cursor:"pointer"}}>
                    {t}
                  </button>
                ))}
              </div>
              <input type="number" min="0" step="0.01" placeholder="0.00" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} required style={{...inp,fontSize:"28px",fontWeight:"700",textAlign:"center",padding:"16px"}} onFocus={fi} onBlur={fo}/>
              <input placeholder="Description" value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} required style={inp} onFocus={fi} onBlur={fo}/>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} required style={inp} onFocus={fi} onBlur={fo}/>
                <div className="relative">
                  <select 
                    value={form.categoryId} 
                    onChange={e => {
                      if (e.target.value === "new") {
                        const newCat = prompt("Enter new category name:");
                        if (newCat && newCat.trim() !== "") {
                          const cats = JSON.parse(storage.getItem("mm_local_categories") || "[]");
                          const newId = Date.now();
                          cats.push({ id: newId, type: form.type, name: newCat.trim(), icon: "tag" });
                          storage.setItem("mm_local_categories", JSON.stringify(cats));
                          // Refresh categories
                          qc.invalidateQueries({queryKey: ["/api/categories"]});
                          qc.invalidateQueries({queryKey: ["/api/dashboard/category-breakdown"]});
                          setForm(f => ({...f, categoryId: String(newId)}));
                        } else {
                          // reset to empty if cancelled
                          setForm(f => ({...f, categoryId: ""}));
                        }
                      } else {
                        setForm(f => ({...f, categoryId: e.target.value}));
                      }
                    }} 
                    style={{...inp, appearance: "none", WebkitAppearance: "none", paddingRight: "28px", cursor: "pointer", maxHeight: "250px", overflowY: "auto"}} 
                    onFocus={fi} 
                    onBlur={fo}
                  >
                    <option value="" style={{background:"var(--c-modal)"}}>Category</option>
                    {Array.isArray(categories) && categories.filter((c:any) => c.type === form.type).map((c:any) => (
                      <option key={c.id} value={String(c.id)} style={{background:"var(--c-modal)"}}>{c.name}</option>
                    ))}
                    <option value="new" style={{background:"var(--c-modal)", color: "var(--c-accent)", fontWeight: "bold"}}>+ Add New Category</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none" style={{color:"var(--c-dim)"}}/>
                </div>
              </div>
              <div className="mb-2">
                <p className="text-[13px] font-semibold mb-2" style={{color:"var(--c-text)"}}>Account</p>
                <AccountSelector 
                  value={form.accountId} 
                  onChange={val => setForm(f => ({...f, accountId: val}))} 
                  accounts={accountsList} 
                  cards={cardsList} 
                />
              </div>
              <input placeholder="Notes (optional)" value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} style={inp} onFocus={fi} onBlur={fo}/>
              <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="purple-btn w-full flex items-center justify-center gap-2 py-3.5 text-[15px]" style={{borderRadius:"16px"}}>
                {(createMutation.isPending || updateMutation.isPending)?<><Loader2 className="h-4 w-4 animate-spin"/>Saving…</>:(editingTxId ? "Save Changes" : "Add Transaction")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Manage Quick Adds Modal */}
      {showManageQA && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div className="absolute inset-0" style={{background:"var(--c-overlay)",backdropFilter:"blur(8px)"}} onClick={()=>setShowManageQA(false)}/>
          <div className="relative w-full sm:max-w-[420px] rounded-t-[32px] sm:rounded-[28px] p-6 pb-[calc(24px+env(safe-area-inset-bottom))] max-h-[90vh] overflow-y-auto scroll-ios"
            style={{background:"var(--c-modal)",backdropFilter:"blur(60px)",WebkitBackdropFilter:"blur(60px)",border:"1px solid var(--c-modal-border)",boxShadow:"0 -8px 60px rgba(0,0,0,0.3)"}}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[18px] font-bold" style={{color:"var(--c-text)"}}>Quick Actions</h2>
              <button onClick={()=>setShowManageQA(false)} className="h-8 w-8 rounded-full flex items-center justify-center" style={{background:"var(--c-surface-2)",border:"none",cursor:"pointer"}}><X className="h-4 w-4" style={{color:"var(--c-muted)"}}/></button>
            </div>

            {/* List of current quick adds */}
            <div className="mb-6 space-y-2">
              {quickAdds.length === 0 ? (
                <p className="text-[13px] text-center py-4" style={{color:"var(--c-muted)"}}>No quick actions added yet.</p>
              ) : (
                quickAdds.map(qa => (
                  <div key={qa.id} className="flex items-center justify-between p-3 rounded-xl" style={{background:"var(--c-surface)"}}>
                    <div className="flex items-center gap-3">
                       <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{background:qa.type==="income"?"rgba(52,199,89,0.12)":"rgba(191,90,242,0.12)"}}>
                        {qa.type==="income"?<ArrowUpRight className="h-4 w-4" style={{color:"#34C759"}}/>:<ArrowDownRight className="h-4 w-4" style={{color:"#BF5AF2"}}/>}
                      </div>
                      <div>
                        <p className="text-[14px] font-semibold" style={{color:"var(--c-text)"}}>{qa.name}</p>
                        <p className="text-[12px] font-bold" style={{color:qa.type==="income"?"#34C759":"#BF5AF2"}}>
                           {qa.type==="income"?"+":"-"}{formatCurrency(qa.amount,user.currency??"USD")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={()=>{setQaForm({id:qa.id,name:qa.name,amount:qa.amount,type:qa.type,categoryId:qa.categoryId||""});setEditingQaId(qa.id);}} className="p-1.5 text-blue-500 hover:bg-blue-500/10 rounded-lg"><Edit2 className="h-4 w-4"/></button>
                      <button onClick={()=>deleteQuickAdd(qa.id)} className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg"><Trash2 className="h-4 w-4"/></button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Add/Edit Form */}
            <div className="p-4 rounded-2xl" style={{background:"var(--c-surface-2)"}}>
              <h3 className="text-[14px] font-bold mb-3" style={{color:"var(--c-text)"}}>{editingQaId ? "Edit Quick Action" : "New Quick Action"}</h3>
              <form onSubmit={saveQuickAdd} className="space-y-3">
                <div className="flex rounded-xl p-1" style={{background:"var(--c-surface)"}}>
                  {(["expense","income"] as const).map(t=>(
                    <button key={t} type="button" onClick={()=>setQaForm(f=>({...f,type:t}))} className="flex-1 py-1.5 rounded-lg text-[13px] font-semibold transition-all capitalize"
                      style={{background:qaForm.type===t?"var(--pill-active-bg)":"transparent",color:qaForm.type===t?"var(--c-accent)":"var(--c-muted)",border:"none",cursor:"pointer"}}>
                      {t}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input placeholder="Name (e.g. Coffee)" value={qaForm.name} onChange={e=>setQaForm(f=>({...f,name:e.target.value}))} required style={{...inp,padding:"10px 12px",fontSize:"14px"}} onFocus={fi} onBlur={fo}/>
                  <input type="number" min="0" step="0.01" placeholder="Amount" value={qaForm.amount || ""} onChange={e=>setQaForm(f=>({...f,amount:Number(e.target.value)}))} required style={{...inp,padding:"10px 12px",fontSize:"14px"}} onFocus={fi} onBlur={fo}/>
                </div>
                 <div className="relative">
                  <select 
                    value={qaForm.categoryId} 
                    onChange={e => setQaForm(f => ({...f, categoryId: e.target.value}))} 
                    style={{...inp, padding:"10px 12px", fontSize:"14px", appearance: "none", WebkitAppearance: "none", paddingRight: "28px", cursor: "pointer"}} 
                    onFocus={fi} 
                    onBlur={fo}
                  >
                    <option value="" style={{background:"var(--c-modal)"}}>No Category (Optional)</option>
                    {Array.isArray(categories) && categories.filter((c:any) => c.type === qaForm.type).map((c:any) => (
                      <option key={c.id} value={String(c.id)} style={{background:"var(--c-modal)"}}>{c.name}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none" style={{color:"var(--c-dim)"}}/>
                </div>
                <div className="mb-2">
                  <p className="text-[13px] font-semibold mb-2" style={{color:"var(--c-text)"}}>Default Account (Optional)</p>
                  <AccountSelector 
                    value={qaForm.accountId || ""} 
                    onChange={val => setQaForm(f => ({...f, accountId: val}))} 
                    accounts={accountsList} 
                    cards={cardsList} 
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  {editingQaId && (
                    <button type="button" onClick={()=>{setEditingQaId(null);setQaForm({id:"",name:"",amount:0,type:"expense",categoryId:"",accountId:""});}} className="flex-1 py-2.5 rounded-xl font-semibold text-[13px]" style={{background:"var(--c-surface)",color:"var(--c-text)"}}>Cancel</button>
                  )}
                  <button type="submit" className="flex-1 py-2.5 rounded-xl font-semibold text-[13px] text-white" style={{background:"var(--c-accent-solid)"}}>
                    {editingQaId ? "Save Changes" : "Add Action"}
                  </button>
                </div>
              </form>
            </div>

          </div>
        </div>
      )}

      {/* Quick Add Confirmation Modal */}
      {pendingQuickAdd && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div className="absolute inset-0" style={{background:"var(--c-overlay)",backdropFilter:"blur(8px)"}} onClick={()=>setPendingQuickAdd(null)}/>
          <div className="relative w-full max-w-[340px] rounded-[24px] p-6"
            style={{background:"var(--c-modal)",backdropFilter:"blur(60px)",border:"1px solid var(--c-modal-border)",boxShadow:"0 8px 32px rgba(0,0,0,0.2)"}}>
            <h3 className="text-[18px] font-bold text-center mb-2" style={{color:"var(--c-text)"}}>Quick Add: {pendingQuickAdd.name}</h3>
            <p className="text-[14px] text-center mb-6" style={{color:"var(--c-muted)"}}>
              Select account for {formatCurrency(pendingQuickAdd.amount, user.currency ?? "USD")}
            </p>

            <div className="flex flex-col gap-3">
              <div className="mb-2">
                <AccountSelector 
                  value={qaAccountId} 
                  onChange={val => setQaAccountId(val)} 
                  accounts={accountsList} 
                  cards={cardsList} 
                />
              </div>

              <button 
                onClick={()=>{
                  createMutation.mutate({
                    data: {
                      type: pendingQuickAdd.type,
                      amount: pendingQuickAdd.amount,
                      description: pendingQuickAdd.name,
                      date: new Date().toISOString().slice(0, 10),
                      categoryId: pendingQuickAdd.categoryId ? Number(pendingQuickAdd.categoryId) : undefined,
                      currency: user.currency ?? "USD"
                    }
                  }, {
                    onSuccess: (res: any) => {
                      const newId = res?.id ?? res?.data?.id;
                      if (newId && qaAccountId) {
                        const txAccs = JSON.parse(storage.getItem("mm_transaction_accounts") || "{}");
                        txAccs[newId] = qaAccountId;
                        storage.setItem("mm_transaction_accounts", JSON.stringify(txAccs));
                        adjustAccountBalance(qaAccountId, pendingQuickAdd.amount, pendingQuickAdd.type);
                      }
                    }
                  });
                  setPendingQuickAdd(null);
                }} 
                disabled={createMutation.isPending}
                className="w-full py-3.5 rounded-xl font-bold text-[14px] text-white flex items-center justify-center gap-2 transition-transform active:scale-95" 
                style={{background:"var(--c-accent-solid)"}}
              >
                {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin"/> : "Confirm & Add"}
              </button>
              
              <button 
                onClick={() => setPendingQuickAdd(null)}
                className="w-full py-3.5 rounded-xl font-bold text-[14px] flex items-center justify-center transition-transform active:scale-95" 
                style={{background:"var(--c-surface-2)", color:"var(--c-text)"}}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
