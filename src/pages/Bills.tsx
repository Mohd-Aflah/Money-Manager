import { storage } from "@/lib/storage";
import { useState } from "react";
import { useListBills, useCreateBill, useDeleteBill, usePayBill, useUpdateBill, useListCategories, useCreateTransaction } from "../api-client";
import { getListBillsQueryKey, getGetUpcomingBillsQueryKey, getGetDashboardSummaryQueryKey } from "../api-client";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatDate } from "@/lib/api";
import { Plus, Trash2, Check, Loader2, Receipt, RefreshCw, X, ChevronDown, Edit2 } from "lucide-react";
import { AccountSelector } from "@/components/AccountSelector";

const TABS = [
  { key:"pending", label:"Pending", color:"#FF9500" },
  { key:"overdue", label:"Overdue", color:"#FF3B30" },
  { key:"paid",    label:"Paid",    color:"#34C759" },
];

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

const inp: React.CSSProperties = { background:"var(--c-input-bg)", border:"1px solid var(--c-input-border)", borderRadius:"12px", padding:"12px 14px", fontSize:"15px", color:"var(--c-text)", outline:"none", width:"100%", fontFamily:"inherit", transition:"all 0.18s ease" };
const fi = (e:any)=>{ e.target.style.borderColor="var(--c-input-focus)"; e.target.style.boxShadow="0 0 0 3px var(--c-input-focus-shadow)"; e.target.style.background="var(--c-surface-2)"; };
const fo = (e:any)=>{ e.target.style.borderColor="var(--c-input-border)"; e.target.style.boxShadow="none"; e.target.style.background="var(--c-input-bg)"; };

export default function Bills() {
  const qc = useQueryClient();
  const [tab, setTab] = useState("pending");
  const [showModal, setShowModal] = useState(false);
  const user = (JSON.parse(storage.getItem("mm_user") || "{}") || {});
  const [form, setForm] = useState({ name:"", amount:"", currency:user.currency??"USD", dueDate:"", isRecurring:false, recurringInterval:"monthly", notes:"", categoryId:"" });

  const { data: bills, isLoading } = useListBills({ status: tab as any });
  const { data: categories } = useListCategories({ type:"expense" });
  const billList = Array.isArray(bills) ? bills : [];

  const createMutation = useCreateBill({ mutation: { onSuccess:()=>{ setShowModal(false); setForm({name:"",amount:"",currency:user.currency??"USD",dueDate:"",isRecurring:false,recurringInterval:"monthly",notes:"",categoryId:""}); qc.invalidateQueries({queryKey:getListBillsQueryKey({})}); qc.invalidateQueries({queryKey:getGetDashboardSummaryQueryKey({})}); } } });
  const updateMutation = useUpdateBill({ mutation: { onSuccess:()=>{ setShowModal(false); setEditingBillId(null); setForm({name:"",amount:"",currency:user.currency??"USD",dueDate:"",isRecurring:false,recurringInterval:"monthly",notes:"",categoryId:""}); qc.invalidateQueries({queryKey:getListBillsQueryKey({})}); qc.invalidateQueries({queryKey:getGetDashboardSummaryQueryKey({})}); } } });
  const deleteMutation = useDeleteBill({ mutation: { onSuccess:()=>qc.invalidateQueries({queryKey:getListBillsQueryKey({})}) } });
  const payMutation    = usePayBill({    mutation: { onSuccess:()=>{ qc.invalidateQueries({queryKey:getListBillsQueryKey({})}); qc.invalidateQueries({queryKey:getGetUpcomingBillsQueryKey()}); qc.invalidateQueries({queryKey:getGetDashboardSummaryQueryKey({})}); } } });
  const createTxMutation = useCreateTransaction({ mutation: { onSuccess: () => { qc.invalidateQueries({queryKey: ["/api/transactions"]}); } } });

  const [editingBillId, setEditingBillId] = useState<number | null>(null);
  const [billToPay, setBillToPay] = useState<any>(null);
  
  const [payAccountId, setPayAccountId] = useState("");
  const [accountsList, setAccountsList] = useState<any[]>([]);
  const [cardsList, setCardsList] = useState<any[]>([]);

  const openPayModal = (b: any) => {
    const a = JSON.parse(storage.getItem("mm_accounts") || "[]");
    const c = JSON.parse(storage.getItem("mm_cards") || "[]");
    setAccountsList(a);
    setCardsList(c);
    
    let defaultAccId = "";
    const defA = a.find((x:any)=>x.isDefault);
    const defC = c.find((x:any)=>x.isDefault);
    if (defA) defaultAccId = defA.id;
    else if (defC) defaultAccId = defC.id;
    else if (a.length > 0) defaultAccId = a[0].id;
    else if (c.length > 0) defaultAccId = c[0].id;

    setPayAccountId(defaultAccId);
    setBillToPay(b);
  };

  const openAddModal = () => {
    setEditingBillId(null);
    setForm({name:"",amount:"",currency:user.currency??"USD",dueDate:"",isRecurring:false,recurringInterval:"monthly",notes:"",categoryId:""});
    setShowModal(true);
  };

  const openEditModal = (b: any) => {
    setEditingBillId(b.id);
    setForm({
      name: b.name,
      amount: String(b.amount),
      currency: b.currency,
      dueDate: b.dueDate,
      isRecurring: b.isRecurring,
      recurringInterval: b.recurringInterval || "monthly",
      notes: b.notes || "",
      categoryId: b.categoryId ? String(b.categoryId) : ""
    });
    setShowModal(true);
  };

  const handleCategoryChange = (val: string) => {
    if (val === "new") {
      const newCat = prompt("Enter new expense category name:");
      if (newCat && newCat.trim() !== "") {
        const cats = JSON.parse(storage.getItem("mm_local_categories") || "[]");
        const newId = Date.now();
        cats.push({ id: newId, type: "expense", name: newCat.trim(), icon: "tag" });
        storage.setItem("mm_local_categories", JSON.stringify(cats));
        qc.invalidateQueries({queryKey: ["/api/categories"]});
        setForm(f => ({...f, categoryId: String(newId)}));
      }
    } else {
      setForm(f => ({...f, categoryId: val}));
    }
  };

  return (
    <div className="page-bg pb-10">
      <div className="px-5 pt-6 pb-4 flex items-end justify-between">
        <div>
          <h1 className="text-[22px] font-bold" style={{color:"var(--c-text)",letterSpacing:"-0.4px"}}>Bills</h1>
          <p className="text-[13px] mt-0.5" style={{color:"var(--c-muted)"}}>Track your payments</p>
        </div>
        <button onClick={openAddModal} className="purple-btn flex items-center gap-1.5 px-4 py-2.5 text-[14px]" style={{borderRadius:"16px"}}>
          <Plus className="h-4 w-4"/>Add
        </button>
      </div>

      {/* Tab bar */}
      <div className="px-5 mb-4">
        <div className="flex rounded-2xl p-1" style={{background:"var(--c-surface)",border:"1px solid var(--c-divider)"}}>
          {TABS.map(t=>(
            <button key={t.key} onClick={()=>setTab(t.key)} className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold transition-all"
              style={{background:tab===t.key?"var(--bubble-bg)":"transparent",color:tab===t.key?t.color:"var(--c-muted)",border:"none",cursor:"pointer",
                      boxShadow:tab===t.key?`0 2px 8px ${t.color}22, inset 0 1px 0 var(--bubble-highlight)`:"none"}}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5">
        {isLoading ? (
          <div className="flex justify-center py-16"><div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{borderColor:"var(--c-accent-solid) transparent transparent transparent"}}/></div>
        ) : billList.length === 0 ? (
          <div className="bubble rounded-[22px] flex flex-col items-center justify-center py-16">
            <Receipt className="h-10 w-10 mb-3" style={{color:"var(--c-dim)"}}/>
            <p className="text-[15px] font-semibold" style={{color:"var(--c-muted)"}}>No {tab} bills</p>
            <p className="text-[13px] mt-1" style={{color:"var(--c-dim)"}}>
              {tab === "pending" ? "Tap Add to record a bill" : tab === "overdue" ? "No overdue bills" : "No paid bills yet"}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {billList.map((bill:any)=>{
              const tabColor = TABS.find(t=>t.key===bill.status)?.color ?? "var(--c-muted)";
              const catName = bill.category?.name ?? (bill.categoryId ? categories && Array.isArray(categories) ? (categories as any[]).find((c:any)=>String(c.id)===String(bill.categoryId))?.name : null : null);
              return (
                <div key={bill.id} className="bubble rounded-[22px] p-4 flex items-center gap-4">
                  <div className="h-11 w-11 rounded-2xl flex items-center justify-center flex-shrink-0" style={{background:`${tabColor}18`}}>
                    {bill.isRecurring?<RefreshCw className="h-5 w-5" style={{color:tabColor}}/>:<Receipt className="h-5 w-5" style={{color:tabColor}}/>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-[15px] font-bold truncate" style={{color:"var(--c-text)"}}>{bill.name}</p>
                      {bill.isRecurring&&<span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full capitalize" style={{background:"var(--pill-active-bg)",color:"var(--c-accent)"}}>{(bill.recurringInterval || "").replace("_", " ")}</span>}
                      {catName&&<span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full" style={{background:"rgba(191,90,242,0.12)",color:"#BF5AF2"}}>{catName}</span>}
                    </div>
                    <p className="text-[12px] mt-0.5 truncate" style={{color:"var(--c-dim)"}}>Due {formatDate(bill.dueDate)}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <p className="text-[15px] font-bold" style={{color:"var(--c-text)"}}>{formatCurrency(bill.amount,bill.currency)}</p>
                    {bill.status!=="paid"&&(
                      <button onClick={()=>openPayModal(bill)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-bold transition-transform active:scale-95" style={{background:"var(--c-accent)",color:"white",border:"none",cursor:"pointer"}}>
                      <Check className="h-3.5 w-3.5"/> Pay
                    </button>
                    )}
                    <button onClick={()=>openEditModal(bill)} className="h-8 w-8 rounded-xl flex items-center justify-center transition-opacity" style={{background:"rgba(59,130,246,0.10)",color:"#3b82f6",border:"none",cursor:"pointer"}}><Edit2 className="h-3.5 w-3.5"/></button>
                    <button onClick={()=>deleteMutation.mutate({id:bill.id})} className="h-8 w-8 rounded-xl flex items-center justify-center"
                      style={{background:"rgba(255,59,48,0.10)",color:"#ff7b72",border:"none",cursor:"pointer"}}>
                      <Trash2 className="h-3.5 w-3.5"/>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center">
          <div className="absolute inset-0" style={{background:"var(--c-overlay)",backdropFilter:"blur(8px)"}} onClick={()=>setShowModal(false)}/>
          <div className="relative w-full sm:max-w-[440px] rounded-t-[32px] sm:rounded-[28px] p-6 pb-[calc(24px+env(safe-area-inset-bottom))] overflow-y-auto max-h-[90svh] scroll-ios"
            style={{background:"var(--c-modal)",backdropFilter:"blur(60px)",WebkitBackdropFilter:"blur(60px)",border:"1px solid var(--c-modal-border)",boxShadow:"0 -8px 60px rgba(0,0,0,0.25)"}}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[18px] font-bold" style={{color:"var(--c-text)"}}>{editingBillId ? "Edit" : "Add"} Bill</h2>
              <button onClick={()=>setShowModal(false)} className="h-8 w-8 rounded-full flex items-center justify-center" style={{background:"var(--c-surface-2)",border:"none",cursor:"pointer"}}><X className="h-4 w-4" style={{color:"var(--c-muted)"}}/></button>
            </div>
            <form onSubmit={(e)=>{
              e.preventDefault();
              const payload = {name:form.name,amount:Number(form.amount),currency:form.currency,dueDate:form.dueDate,isRecurring:form.isRecurring,recurringInterval:form.isRecurring?form.recurringInterval as any:undefined,notes:form.notes||undefined,categoryId:form.categoryId?Number(form.categoryId):undefined};
              if (editingBillId) {
                updateMutation.mutate({ id: editingBillId, data: payload as any });
              } else {
                createMutation.mutate({ data: payload as any });
              }
            }} className="space-y-3">
              <input placeholder="Bill name" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} required style={inp} onFocus={fi} onBlur={fo}/>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input type="number" min="0" step="0.01" placeholder="Amount" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} required style={inp} onFocus={fi} onBlur={fo}/>
                <input type="date" value={form.dueDate} onChange={e=>setForm(f=>({...f,dueDate:e.target.value}))} required style={inp} onFocus={fi} onBlur={fo}/>
              </div>

              {/* Category */}
              <div className="relative">
                <select
                  value={form.categoryId}
                  onChange={e=>handleCategoryChange(e.target.value)}
                  style={{...inp,appearance:"none",WebkitAppearance:"none",paddingRight:"30px",cursor:"pointer"}}
                  onFocus={fi}
                  onBlur={fo}
                >
                  <option value="" style={{background:"var(--c-modal)"}}>Category (optional)</option>
                  {Array.isArray(categories)&&(categories as any[]).map((c:any)=><option key={c.id} value={String(c.id)} style={{background:"var(--c-modal)"}}>{c.name}</option>)}
                  <option value="new" style={{background:"var(--c-modal)",color:"var(--c-accent)",fontWeight:"bold"}}>+ Add New Category</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none" style={{color:"var(--c-dim)"}}/>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl" style={{background:"var(--c-surface)",border:"1px solid var(--c-divider)"}}>
                <p className="text-[14px] font-medium" style={{color:"var(--c-text)"}}>Recurring bill</p>
                <button type="button" onClick={()=>setForm(f=>({...f,isRecurring:!f.isRecurring}))} className="relative h-7 w-12 rounded-full"
                  style={{background:form.isRecurring?"linear-gradient(135deg,#c058f5,#7c3aed)":"var(--c-surface-2)",border:"none",cursor:"pointer",transition:"background 0.2s"}}>
                  <span className="absolute top-1 h-5 w-5 rounded-full bg-white transition-all" style={{left:form.isRecurring?"calc(100% - 24px)":"4px",boxShadow:"0 1px 4px rgba(0,0,0,0.3)"}}/>
                </button>
              </div>
              {form.isRecurring&&(
                <div className="relative">
                  <select value={form.recurringInterval} onChange={e=>setForm(f=>({...f,recurringInterval:e.target.value}))} style={{...inp,appearance:"none",WebkitAppearance:"none",paddingRight:"30px",cursor:"pointer"}} onFocus={fi} onBlur={fo}>
                    {[
                      {v:"weekly",l:"Weekly"}, {v:"monthly",l:"Monthly"}, 
                      {v:"2_months",l:"Every 2 Months"}, {v:"3_months",l:"Every 3 Months"}, 
                      {v:"6_months",l:"Every 6 Months"}, {v:"yearly",l:"Yearly"}
                    ].map(opt=><option key={opt.v} value={opt.v} style={{background:"var(--c-modal)"}}>{opt.l}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none" style={{color:"var(--c-dim)"}}/>
                </div>
              )}
              <input placeholder="Notes (optional)" value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} style={inp} onFocus={fi} onBlur={fo}/>
              <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="purple-btn w-full flex items-center justify-center gap-2 py-3.5 text-[15px]" style={{borderRadius:"16px"}}>
                {(createMutation.isPending || updateMutation.isPending)?<><Loader2 className="h-4 w-4 animate-spin"/>Saving…</>:(editingBillId ? "Save Changes" : "Add Bill")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Pay Confirmation Modal */}
      {billToPay && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div className="absolute inset-0" style={{background:"var(--c-overlay)",backdropFilter:"blur(8px)"}} onClick={()=>setBillToPay(null)}/>
          <div className="relative w-full max-w-[340px] rounded-[24px] p-6"
            style={{background:"var(--c-modal)",backdropFilter:"blur(60px)",border:"1px solid var(--c-modal-border)",boxShadow:"0 8px 32px rgba(0,0,0,0.2)"}}>
            <h3 className="text-[18px] font-bold text-center mb-2" style={{color:"var(--c-text)"}}>Pay Bill</h3>
            <p className="text-[14px] text-center mb-6" style={{color:"var(--c-muted)"}}>
              Mark <strong>{billToPay.name}</strong> as paid?
            </p>

            <div className="flex flex-col gap-3">
              <div className="mb-2">
                <AccountSelector 
                  value={payAccountId} 
                  onChange={val => setPayAccountId(val)} 
                  accounts={accountsList} 
                  cards={cardsList} 
                />
              </div>

              <button 
                onClick={()=>{
                  payMutation.mutate({id:billToPay.id});
                  createTxMutation.mutate({
                    data: {
                      type: "expense",
                      amount: Number(billToPay.amount),
                      description: billToPay.name,
                      categoryId: billToPay.categoryId ? Number(billToPay.categoryId) : undefined,
                      currency: billToPay.currency,
                      date: new Date().toISOString().slice(0, 10)
                    }
                  }, {
                    onSuccess: (res: any) => {
                      const newId = res?.id ?? res?.data?.id;
                      if (payAccountId) {
                        adjustAccountBalance(payAccountId, Number(billToPay.amount), "expense");
                        if (newId) {
                          const txAccs = JSON.parse(storage.getItem("mm_transaction_accounts") || "{}");
                          txAccs[newId] = payAccountId;
                          storage.setItem("mm_transaction_accounts", JSON.stringify(txAccs));
                        }
                      }
                    }
                  });
                  setBillToPay(null);
                }} 
                disabled={payMutation.isPending}
                className="w-full py-3.5 rounded-xl font-bold text-[14px] text-white flex items-center justify-center gap-2 transition-transform active:scale-95" 
                style={{background:"var(--c-accent-solid)"}}
              >
                {payMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin"/> : "Pay & Add to Transactions"}
              </button>
              
              <button 
                onClick={()=>{
                  payMutation.mutate({id:billToPay.id});
                  setBillToPay(null);
                }} 
                disabled={payMutation.isPending}
                className="w-full py-3.5 rounded-xl font-bold text-[14px] flex items-center justify-center transition-transform active:scale-95" 
                style={{background:"var(--c-surface-2)", color:"var(--c-text)"}}
              >
                Just Mark as Paid
              </button>
              
              <button 
                onClick={()=>{
                  payMutation.mutate({id:billToPay.id});
                  setBillToPay(null);
                }} 
                disabled={payMutation.isPending}
                className="w-full py-3.5 rounded-xl font-bold text-[14px] flex items-center justify-center gap-2 transition-transform active:scale-95" 
                style={{background:"var(--c-surface)",color:"var(--c-text)"}}
              >
                {payMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin"/> : "Pay Only"}
              </button>

              <button 
                onClick={()=>setBillToPay(null)} 
                className="w-full py-2 mt-1 rounded-xl font-semibold text-[13px] transition-colors hover:text-[var(--c-text)]" 
                style={{color:"var(--c-dim)"}}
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
