import { storage } from "@/lib/storage";
import { useState } from "react";
import { useListBudgets, useCreateBudget, useDeleteBudget, useUpdateBudget, useListCategories } from "../api-client";
import { getListBudgetsQueryKey } from "../api-client";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/api";
import { Plus, Trash2, Loader2, X, ChevronDown, PieChart, Edit2 } from "lucide-react";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const inp: React.CSSProperties = { background:"var(--c-input-bg)", border:"1px solid var(--c-input-border)", borderRadius:"12px", padding:"12px 14px", fontSize:"15px", color:"var(--c-text)", outline:"none", width:"100%", fontFamily:"inherit", transition:"all 0.18s ease" };
const fi = (e:any)=>{ e.target.style.borderColor="var(--c-input-focus)"; e.target.style.boxShadow="0 0 0 3px var(--c-input-focus-shadow)"; e.target.style.background="var(--c-surface-2)"; };
const fo = (e:any)=>{ e.target.style.borderColor="var(--c-input-border)"; e.target.style.boxShadow="none"; e.target.style.background="var(--c-input-bg)"; };

const barColor = (pct:number) => pct>=100?"#FF3B30":pct>=80?"#FF9500":"#34C759";

export default function Budgets() {
  const qc = useQueryClient();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth()+1);
  const [year,  setYear]  = useState(now.getFullYear());
  const [showModal, setShowModal] = useState(false);
  const user = (JSON.parse(storage.getItem("mm_user") || "{}") || {});
  const [form, setForm] = useState({ categoryId:"", amount:"", currency:user.currency??"USD" });

  const params = { month, year };
  const { data: budgets, isLoading } = useListBudgets(params);
  const { data: categories } = useListCategories({ type:"expense" });

  const createMutation = useCreateBudget({ mutation: { onSuccess:()=>{ setShowModal(false); setForm({categoryId:"",amount:"",currency:user.currency??"USD"}); qc.invalidateQueries({queryKey:getListBudgetsQueryKey(params)}); } } });
  const updateMutation = useUpdateBudget({ mutation: { onSuccess:()=>{ setShowModal(false); setEditingBudgetId(null); setForm({categoryId:"",amount:"",currency:user.currency??"USD"}); qc.invalidateQueries({queryKey:getListBudgetsQueryKey(params)}); } } });
  const deleteMutation = useDeleteBudget({ mutation: { onSuccess:()=>qc.invalidateQueries({queryKey:getListBudgetsQueryKey(params)}) } });

  const [editingBudgetId, setEditingBudgetId] = useState<number | null>(null);

  const openAddModal = () => {
    setEditingBudgetId(null);
    setForm({categoryId:"",amount:"",currency:user.currency??"USD"});
    setShowModal(true);
  };

  const openEditModal = (b: any) => {
    setEditingBudgetId(b.id);
    setForm({
      categoryId: b.categoryId ? String(b.categoryId) : "",
      amount: String(b.amount),
      currency: b.currency
    });
    setShowModal(true);
  };

  const list = Array.isArray(budgets) ? budgets : [];
  const totalBudget = list.reduce((s:number,b:any)=>s+b.amount,0);
  const totalSpent  = list.reduce((s:number,b:any)=>s+b.spent,0);
  const overallPct  = totalBudget>0 ? Math.min(100,(totalSpent/totalBudget)*100) : 0;

  // Category add inline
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
          <h1 className="text-[22px] font-bold" style={{color:"var(--c-text)",letterSpacing:"-0.4px"}}>Budgets</h1>
          <p className="text-[13px] mt-0.5" style={{color:"var(--c-muted)"}}>Track your limits</p>
        </div>
        <button onClick={openAddModal} className="purple-btn flex items-center gap-1.5 px-4 py-2.5 text-[14px]" style={{borderRadius:"16px"}}>
          <Plus className="h-4 w-4"/>Add
        </button>
      </div>

      <div className="px-5 mb-4 flex gap-2.5">
        <div className="relative flex-1">
          <select value={month} onChange={e=>setMonth(Number(e.target.value))} style={{...inp,appearance:"none",WebkitAppearance:"none",paddingRight:"30px",cursor:"pointer"}} onFocus={fi} onBlur={fo}>
            {MONTHS.map((m,i)=><option key={i+1} value={i+1} style={{background:"var(--c-modal)"}}>{m}</option>)}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none" style={{color:"var(--c-dim)"}}/>
        </div>
        <div className="relative w-[100px]">
          <select value={year} onChange={e=>setYear(Number(e.target.value))} style={{...inp,appearance:"none",WebkitAppearance:"none",paddingRight:"28px",cursor:"pointer"}} onFocus={fi} onBlur={fo}>
            {[now.getFullYear()-1,now.getFullYear(),now.getFullYear()+1].map(y=><option key={y} value={y} style={{background:"var(--c-modal)"}}>{y}</option>)}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none" style={{color:"var(--c-dim)"}}/>
        </div>
      </div>

      <div className="px-5 space-y-3">
        {/* Overall */}
        {list.length > 0 && (
          <div className="bubble rounded-[22px] p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[15px] font-bold" style={{color:"var(--c-text)"}}>Overall Budget</p>
              <span className="text-[13px] font-bold" style={{color:barColor(overallPct)}}>{overallPct.toFixed(0)}%</span>
            </div>
            <div className="h-3 rounded-full overflow-hidden" style={{background:"var(--c-surface-2)"}}>
              <div className="h-full rounded-full transition-all duration-700" style={{width:`${overallPct}%`,background:`linear-gradient(90deg,${barColor(overallPct)},${barColor(overallPct)}bb)`,boxShadow:`0 0 12px ${barColor(overallPct)}55`}}/>
            </div>
            <div className="flex justify-between mt-2">
              <span className="text-[12px]" style={{color:"var(--c-muted)"}}>Spent {formatCurrency(totalSpent,user.currency)}</span>
              <span className="text-[12px]" style={{color:"var(--c-muted)"}}>of {formatCurrency(totalBudget,user.currency)}</span>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-12"><div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{borderColor:"var(--c-accent-solid) transparent transparent transparent"}}/></div>
        ) : list.length === 0 ? (
          <div className="bubble rounded-[22px] flex flex-col items-center justify-center py-16">
            <PieChart className="h-10 w-10 mb-3" style={{color:"var(--c-dim)"}}/>
            <p className="text-[15px] font-semibold" style={{color:"var(--c-muted)"}}>No budgets yet</p>
            <p className="text-[13px] mt-1" style={{color:"var(--c-dim)"}}>Tap Add to set a limit</p>
          </div>
        ) : list.map((b:any)=>{
          const pct=Math.min(100,b.percentage??0);
          const bc=barColor(pct);
          return (
            <div key={b.id} className="bubble rounded-[22px] p-5">
              <div className="flex items-start justify-between mb-3 gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-bold truncate" style={{color:"var(--c-text)"}}>{b.category?.name??"All Expenses"}</p>
                  <p className="text-[12px] mt-0.5 truncate" style={{color:"var(--c-muted)"}}>{formatCurrency(b.spent??0,b.currency)} of {formatCurrency(b.amount,b.currency)}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {pct>=100&&<span className="text-[11px] font-bold px-2 py-1 rounded-full" style={{background:"rgba(255,59,48,0.12)",color:"#ff7b72"}}>Over budget</span>}
                  {pct>=80&&pct<100&&<span className="text-[11px] font-bold px-2 py-1 rounded-full" style={{background:"rgba(255,149,0,0.10)",color:"#FF9500"}}>⚠ Warning</span>}
                  <button onClick={()=>openEditModal(b)} className="h-7 w-7 rounded-xl flex items-center justify-center transition-opacity" style={{background:"rgba(59,130,246,0.10)",color:"#3b82f6",border:"none",cursor:"pointer"}}><Edit2 className="h-3.5 w-3.5"/></button>
                  <button onClick={()=>deleteMutation.mutate({id:b.id})} className="h-7 w-7 rounded-xl flex items-center justify-center" style={{background:"rgba(255,59,48,0.10)",color:"#ff7b72",border:"none",cursor:"pointer"}}><Trash2 className="h-3.5 w-3.5"/></button>
                </div>
              </div>
              <div className="h-3 rounded-full overflow-hidden" style={{background:"var(--c-surface-2)"}}>
                <div className="h-full rounded-full transition-all duration-700" style={{width:`${pct}%`,background:`linear-gradient(90deg,${bc},${bc}bb)`,boxShadow:`0 0 12px ${bc}44`}}/>
              </div>
              <p className="text-[11px] mt-2" style={{color:"var(--c-muted)"}}>
                {pct>=100?`${formatCurrency((b.spent??0)-b.amount,b.currency)} over limit`:`${formatCurrency(b.remaining??0,b.currency)} remaining`}
              </p>
            </div>
          );
        })}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center">
          <div className="absolute inset-0" style={{background:"var(--c-overlay)",backdropFilter:"blur(8px)"}} onClick={()=>setShowModal(false)}/>
          <div className="relative w-full sm:max-w-[420px] rounded-t-[32px] sm:rounded-[28px] p-6 pb-[calc(24px+env(safe-area-inset-bottom))] max-h-[90dvh] overflow-y-auto scroll-ios"
            style={{background:"var(--c-modal)",backdropFilter:"blur(60px)",WebkitBackdropFilter:"blur(60px)",border:"1px solid var(--c-modal-border)",boxShadow:"0 -8px 60px rgba(0,0,0,0.25)"}}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[18px] font-bold" style={{color:"var(--c-text)"}}>{editingBudgetId ? "Edit" : "Create"} Budget</h2>
              <button onClick={()=>setShowModal(false)} className="h-8 w-8 rounded-full flex items-center justify-center" style={{background:"var(--c-surface-2)",border:"none",cursor:"pointer"}}><X className="h-4 w-4" style={{color:"var(--c-muted)"}}/></button>
            </div>
            <form onSubmit={(e)=>{
              e.preventDefault();
              const payload = {amount:Number(form.amount),month,year,categoryId:form.categoryId?Number(form.categoryId):undefined,currency:form.currency};
              if (editingBudgetId) {
                updateMutation.mutate({ id: editingBudgetId, data: payload as any });
              } else {
                createMutation.mutate({ data: payload as any });
              }
            }} className="space-y-3">
              {/* Category dropdown with add new */}
              <div className="relative">
                <select
                  value={form.categoryId}
                  onChange={e=>handleCategoryChange(e.target.value)}
                  style={{...inp,appearance:"none",WebkitAppearance:"none",paddingRight:"30px",cursor:"pointer"}}
                  onFocus={fi}
                  onBlur={fo}
                >
                  <option value="" style={{background:"var(--c-modal)"}}>All expenses</option>
                  {Array.isArray(categories)&&categories.map((c:any)=><option key={c.id} value={String(c.id)} style={{background:"var(--c-modal)"}}>{c.name}</option>)}
                  <option value="new" style={{background:"var(--c-modal)",color:"var(--c-accent)",fontWeight:"bold"}}>+ Add New Category</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none" style={{color:"var(--c-dim)"}}/>
              </div>
              <input type="number" min="0" step="0.01" placeholder="Budget amount" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} required style={{...inp,fontSize:"22px",fontWeight:"700",textAlign:"center"}} onFocus={fi} onBlur={fo}/>
              <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="purple-btn w-full flex items-center justify-center gap-2 py-3.5 text-[15px]" style={{borderRadius:"16px"}}>
                {(createMutation.isPending || updateMutation.isPending)?<><Loader2 className="h-4 w-4 animate-spin"/>Saving…</>:(editingBudgetId ? "Save Changes" : "Create Budget")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
