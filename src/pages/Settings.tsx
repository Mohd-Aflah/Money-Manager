import { storage, getProfiles, saveProfiles, getActiveProfileId, setActiveProfileId, type UserProfile } from "@/lib/storage";
import { useState, useEffect } from "react";
import { setCurrentUser } from "@/lib/api";
import { applyTheme, getStoredTheme, type Theme } from "@/lib/theme";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { seedDemoData } from "@/lib/local-db";
import {
  Loader2, ChevronDown, Sun, Moon, Monitor, AlertCircle,
  Trash2, LogOut, Smartphone, User, Shield, HardDrive, Settings2, Cloud,
  Camera, Upload, Download, Undo, FileText, Info, HelpCircle, Lock, RefreshCw
} from "lucide-react";
import { DEFAULT_CURRENCIES } from "@/components/CurrencySelector";

const inp: React.CSSProperties = {
  background: "var(--c-input-bg)", border: "1px solid var(--c-input-border)",
  borderRadius: "12px", padding: "12px 14px", fontSize: "15px", color: "var(--c-text)",
  outline: "none", width: "100%", fontFamily: "inherit", transition: "all 0.18s ease",
};
const fi = (e: any) => { e.target.style.borderColor = "var(--c-input-focus)"; e.target.style.boxShadow = "0 0 0 3px var(--c-input-focus-shadow)"; e.target.style.background = "var(--c-surface-2)"; };
const fo = (e: any) => { e.target.style.borderColor = "var(--c-input-border)"; e.target.style.boxShadow = "none"; e.target.style.background = "var(--c-input-bg)"; };

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void; }) {
  return (
    <button type="button" onClick={() => onChange(!value)} className="relative h-7 w-12 rounded-full flex-shrink-0"
      style={{ background: value ? "var(--c-accent)" : "var(--c-surface-2)", transition: "background 0.2s ease" }}>
      <span className="absolute top-1 h-5 w-5 rounded-full bg-white transition-all" style={{ left: value ? "calc(100% - 24px)" : "4px", boxShadow: "0 1px 4px rgba(0,0,0,0.3)" }} />
    </button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode; }) {
  return (
    <div className="bubble rounded-[16px] overflow-hidden mb-5">
      <div className="px-5 pt-4 pb-1"><p className="section-label">{title}</p></div>
      <div>{children}</div>
    </div>
  );
}

function Row({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode; }) {
  return (
    <div className="px-5 py-3.5" style={{ borderTop: "1px solid var(--c-divider)" }}>
      <label className="text-[12px] font-semibold mb-1.5 block text-[var(--c-dim)]">{label}</label>
      {sub && <p className="text-[11px] mb-1.5 text-[var(--c-dim)]">{sub}</p>}
      {children}
    </div>
  );
}

export default function Settings() {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const localUser = (JSON.parse(storage.getItem("mm_user") || "{}") || {});
  
  const [session, setSession] = useState<any>(null);
  const [editName, setEditName] = useState(localUser?.name ?? "Local User");
  
  const [profile, setProfile] = useState({
    id: localUser?.id ?? "local",
    email: localUser?.email ?? "",
    name: localUser?.name ?? "Local User",
    avatar_url: localUser?.avatar_url ?? "",
    currency: localUser?.currency ?? "USD",
    monthlyIncome: localUser?.monthlyIncome ?? null,
    notificationsEnabled: localUser?.notificationsEnabled ?? true,
    theme: localUser?.theme ?? "system",
  });

  const [activeTab, setActiveTab] = useState<string>("general");
  const [theme, setThemeState] = useState<Theme>(getStoredTheme);

  // Profiles State
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [activeProfileId, setActiveProfileIdState] = useState("");
  const [newProfileName, setNewProfileName] = useState("");
  const [newProfileCurrency, setNewProfileCurrency] = useState("USD");
  const [showAddProfile, setShowAddProfile] = useState(false);

  useEffect(() => {
    setProfiles(getProfiles());
    setActiveProfileIdState(getActiveProfileId());
  }, []);

  // Security State
  // Data State
  const [syncing, setSyncing] = useState(false);
  const [lastExportedDate, setLastExportedDate] = useState<string | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  
  // Avatar Upload
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Delete Account
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    confirmText?: string;
    isDanger?: boolean;
  }>({ isOpen: false, title: "", message: "", onConfirm: () => {} });


    const handleExport = () => {
    try {
      const keys = ['mm_accounts', 'mm_cards', 'mm_local_transactions', 'mm_local_bills', 'mm_local_budgets', 'mm_piggy_bank', 'mm_local_groups', 'mm_profiles'];
      let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<MoneyManagerExport>\n';
      
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && (keys.includes(key) || keys.some((k: string) => key.startsWith(k + '_')))) {
          const val = window.localStorage.getItem(key);
          if (val) {
             const parsed = JSON.parse(val);
             if (Array.isArray(parsed)) {
               xml += '  <Table name="' + key + '">\n';
               parsed.forEach((row: any) => {
                 xml += '    <Row>\n';
                 for (const [k, v] of Object.entries(row)) {
                   let cleanV = String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
                   xml += '      <Column name="' + k + '" value="' + cleanV + '" />\n';
                 }
                 xml += '    </Row>\n';
               });
               xml += '  </Table>\n';
             }
          }
        }
      }
      xml += '</MoneyManagerExport>';
      
      const blob = new Blob([xml], { type: 'application/xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'MoneyManager_Export.xml';
      a.click();
      URL.revokeObjectURL(url);
      
      setLastExportedDate(new Date().toISOString());
      toast({ title: 'Exported XML successfully!' });
    } catch (e) {
      toast({ title: 'Failed to export XML', variant: 'destructive' });
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xml,application/xml';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev: any) => {
        try {
          const xml = ev.target.result;
          const parser = new DOMParser();
          const doc = parser.parseFromString(xml as string, 'application/xml');
          
          if (doc.documentElement.nodeName === 'parsererror') {
            throw new Error('Invalid XML');
          }
          
          const tables = doc.getElementsByTagName('Table');
          for (let i = 0; i < tables.length; i++) {
            const table = tables[i];
            const tableName = table.getAttribute('name');
            if (!tableName) continue;
            
            const rows = table.getElementsByTagName('Row');
            const parsedData = [];
            for (let j = 0; j < rows.length; j++) {
               const row = rows[j];
               const columns = row.getElementsByTagName('Column');
               const rowObj: any = {};
               for (let k = 0; k < columns.length; k++) {
                  const col = columns[k];
                  const colName = col.getAttribute('name');
                  const colVal = col.getAttribute('value');
                  if (colName) {
                     if (colVal === 'true') rowObj[colName] = true;
                     else if (colVal === 'false') rowObj[colName] = false;
                     else if (colVal !== null && !isNaN(Number(colVal)) && colVal !== '') rowObj[colName] = Number(colVal);
                     else rowObj[colName] = colVal;
                  }
               }
               parsedData.push(rowObj);
            }
            window.localStorage.setItem(tableName, JSON.stringify(parsedData));
          }
          toast({ title: 'Import successful! Reloading...' });
          setTimeout(() => window.location.reload(), 1000);
        } catch (e) {
          toast({ title: 'Import failed: Invalid XML format', variant: 'destructive' });
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleUndoExport = () => {
     toast({ title: 'Undo is not supported for XML files' });
  };
  
  const handleLogout = () => {};
  const confirmLogout = (exportData: boolean) => {
    if (exportData) handleExport();
    handleLogout();
  };

  const handleThemeChange = (t: Theme) => {
    setThemeState(t);
    applyTheme(t);
    const stored = (JSON.parse(storage.getItem("mm_user") || "{}") || {});
    setCurrentUser({ ...stored, theme: t }, storage.getItem("mm_token") ?? "");
    toast({ title: "Theme updated" });
  };

  const handleProfileUpdate = async (key: string, value: any) => {
    const updated = { ...profile, [key]: value };
    setProfile(updated);
    storage.setItem("mm_user", JSON.stringify(updated));
    setCurrentUser(updated, storage.getItem("mm_token") ?? "");
    
    if (key === "currency") {
       const activeId = activeProfileId || getActiveProfileId();
       const updatedProfiles = profiles.map(p => p.id === activeId || (activeId === "default" && p.id === "default") ? { ...p, currency: value } : p);
       setProfiles(updatedProfiles);
       saveProfiles(updatedProfiles);
    }
  };

  const handleAvatarUpload = async (e: any) => {
    toast({ title: "Avatar upload not supported in local mode" });
  };

  const handleDeleteAccount = async () => {
    if (deleteInput !== "DELETE") return;
    setDeleting(true);
    storage.clear();
    window.location.href = "/";
  };

  

  // Profile Switching & Creation
  const handleSwitchProfile = (id: string) => {
    setActiveProfileId(id);
    setActiveProfileIdState(id);
    toast({ title: "Switched Profile", description: "Reloading to apply isolated data..." });
    setTimeout(() => window.location.reload(), 800);
  };

  const handleAddProfile = () => {
    if (!newProfileName.trim()) return toast({ title: "Name required" });
    const newProfile: UserProfile = {
      id: "prof_" + Math.random().toString(36).substr(2, 9),
      name: newProfileName,
      currency: newProfileCurrency
    };
    const updated = [...profiles, newProfile];
    saveProfiles(updated);
    setProfiles(updated);
    setNewProfileName("");
    setShowAddProfile(false);
    toast({ title: "Profile created" });
  };

  // Data Actions
  const handleClearLocalData = () => {
    setConfirmModal({
      isOpen: true,
      title: "Clear All Data",
      message: "This will permanently delete ALL your financial data (accounts, transactions, bills, budgets, piggy banks) on this device. Your settings and theme will be kept. This cannot be undone.",
      confirmText: "Clear Everything",
      isDanger: true,
      onConfirm: () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        const dataKeys = [
          "mm_accounts", "mm_cards", "mm_local_transactions", "mm_local_bills",
          "mm_local_budgets", "mm_piggy_bank", "mm_local_groups", "mm_local_categories",
          "mm_local_notifications", "mm_demo_seeded_v2", "mm_global_dismissed_notifications",
        ];
        dataKeys.forEach(k => window.localStorage.removeItem(k));
        toast({ title: "All data cleared!", description: "Reloading..." });
        setTimeout(() => window.location.reload(), 1000);
      }
    });
  };

  const handleResetDemoData = () => {
    setConfirmModal({
      isOpen: true,
      title: "Reset to Demo Data",
      message: "This will replace ALL your current data with sample demo data (accounts, transactions, bills, budgets, and goals). Your settings will be kept.",
      confirmText: "Reset to Demo",
      isDanger: false,
      onConfirm: () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        seedDemoData(true);
        toast({ title: "Demo data loaded!", description: "Reloading..." });
        setTimeout(() => window.location.reload(), 800);
      }
    });
  };





  const handlePdf = async () => {
    try {
     const { default: jsPDF } = await import('jspdf');
     const { default: autoTable } = await import('jspdf-autotable');
     const doc = new jsPDF();
     const allProfiles = JSON.parse(window.localStorage.getItem("mm_profiles") || "[]");
     if (allProfiles.length === 0) allProfiles.push({ id: "default", name: "Main Profile", currency: profile.currency || "USD" });
     
     let logoBase64 = null;
     try {
       const response = await fetch('/Money Manager-Logo.png');
       const blob = await response.blob();
       logoBase64 = await new Promise((resolve) => {
         const reader = new FileReader();
         reader.onloadend = () => resolve(reader.result);
         reader.readAsDataURL(blob);
       });
     } catch(e) {}

     let isFirstPage = true;

     allProfiles.forEach((p: any) => {
       if (!isFirstPage) doc.addPage();
       isFirstPage = false;
       
       // Header
       if (logoBase64) {
         doc.addImage(logoBase64 as string, 'PNG', 14, 14, 12, 12);
       } else {
         doc.setFillColor(191, 90, 242);
         doc.circle(20, 20, 6, 'F');
       }
       doc.setFontSize(26);
       doc.setFont("helvetica", "bold");
       doc.setTextColor(191, 90, 242);
       doc.text("Money Manager", 30, 24);
       
       doc.setDrawColor(230, 230, 230);
       doc.line(14, 35, 196, 35);
       
       doc.setFontSize(14);
       doc.setTextColor(50);
       doc.text(`Financial Profile Report: ${p.name}`, 14, 45);
       
       doc.setFontSize(10);
       doc.setFont("helvetica", "normal");
       doc.setTextColor(120);
       doc.text(`Email: ${profile.email || "Offline"}`, 14, 52);
       doc.text(`Date: ${new Date().toLocaleString()}`, 14, 58);
       doc.text(`Currency: ${p.currency}`, 14, 64);

       // Data Fetching
       const pKey = (k: string) => p.id === "default" ? k : `${k}_${p.id}`;
       const accounts = JSON.parse(window.localStorage.getItem(pKey("mm_accounts")) || "[]");
       const cards = JSON.parse(window.localStorage.getItem(pKey("mm_cards")) || "[]");
       const tx = JSON.parse(window.localStorage.getItem(pKey("mm_local_transactions")) || "[]");
       const bills = JSON.parse(window.localStorage.getItem(pKey("mm_local_bills")) || "[]");
       const budgets = JSON.parse(window.localStorage.getItem(pKey("mm_local_budgets")) || "[]");
       const piggy = JSON.parse(window.localStorage.getItem(pKey("mm_piggy_bank")) || "[]");

       let startY = 75;

       // Accounts & Cards
       if (accounts.length > 0 || cards.length > 0) {
          autoTable(doc, {
             startY,
             head: [['Asset Name', 'Type', 'Balance']],
             body: [
               ...accounts.map((a:any) => [a.name, a.type, `${a.balance.toFixed(2)} ${a.currency}`]),
               ...cards.map((c:any) => [c.name, c.type, `${c.balance.toFixed(2)} ${c.currency}`])
             ],
             theme: 'grid',
             headStyles: { fillColor: [191, 90, 242] },
             styles: { fontSize: 9 }
          });
          startY = (doc as any).lastAutoTable.finalY + 10;
       }

       // Piggy Banks
       if (piggy.length > 0) {
          autoTable(doc, {
             startY,
             head: [['Goal Name', 'Saved', 'Target', 'Progress']],
             body: piggy.map((g:any) => [
               g.name,
               `${g.currentAmount} ${g.currency}`,
               `${g.targetAmount} ${g.currency}`,
               `${((g.currentAmount / g.targetAmount) * 100).toFixed(1)}%`
             ]),
             theme: 'grid',
             headStyles: { fillColor: [255, 149, 0] },
             styles: { fontSize: 9 }
          });
          startY = (doc as any).lastAutoTable.finalY + 10;
       }

       // Budgets
       if (budgets.length > 0) {
          autoTable(doc, {
             startY,
             head: [['Budget Name', 'Limit', 'Spent', 'Remaining']],
             body: budgets.map((b:any) => [
               b.name,
               `${b.limit} ${p.currency}`,
               `${b.spent.toFixed(2)} ${p.currency}`,
               `${(b.limit - b.spent).toFixed(2)} ${p.currency}`
             ]),
             theme: 'grid',
             headStyles: { fillColor: [52, 199, 89] },
             styles: { fontSize: 9 }
          });
          startY = (doc as any).lastAutoTable.finalY + 10;
       }

       // Bills
       if (bills.length > 0) {
          autoTable(doc, {
             startY,
             head: [['Bill Name', 'Category', 'Amount', 'Due Date', 'Status']],
             body: bills.map((b:any) => [
               b.name,
               b.category,
               `${b.amount} ${p.currency}`,
               new Date(b.dueDate).toLocaleDateString(),
               b.isPaid ? 'Paid' : 'Pending'
             ]),
             theme: 'grid',
             headStyles: { fillColor: [255, 59, 48] },
             styles: { fontSize: 9 }
          });
          startY = (doc as any).lastAutoTable.finalY + 10;
       }

       // Transactions (All)
       if (tx.length > 0) {
          autoTable(doc, {
             startY,
             head: [['Date', 'Description', 'Category', 'Amount']],
             body: tx.map((t:any) => [
               new Date(t.date).toLocaleDateString(),
               t.description,
               t.category,
               `${t.type === 'expense' ? '-' : '+'}${t.amount.toFixed(2)} ${p.currency}`
             ]),
             theme: 'striped',
             headStyles: { fillColor: [80, 80, 80] },
             styles: { fontSize: 9 }
          });
       }
     });
     
     const pageCount = (doc as any).internal.getNumberOfPages();
     for(let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`Generated securely by Money Manager • Page ${i} of ${pageCount}`, 14, 290);
        doc.text(`Confidential Financial Report`, 105, 290, { align: 'center' });
     }
     
     doc.save("Money Manager_Complete_Report.pdf");
     toast({ title: "Complete PDF Report Ready!" });
    } catch (err: any) {
      toast({ title: "Failed to generate PDF", description: err.message, variant: "destructive" });
    }
  };

  const TABS = [
    { id: "general", label: "Profile", icon: User },
    { id: "data", label: "Data & Sync", icon: Cloud },
    { id: "security", label: "Security & Prefs", icon: Shield },
    { id: "about", label: "Help", icon: HelpCircle }
  ];

  return (
    <div className="page-bg pb-16">
      <div className="px-5 pt-6 pb-4">
        <h1 className="text-[26px] font-bold" style={{ color: "var(--c-text)", letterSpacing: "-0.5px" }}>Settings</h1>
      </div>


      <div className="px-5 mb-6 overflow-x-auto hide-scrollbar">
        <div className="flex gap-2">
          {TABS.map((tab: any) => {
            const isActive = activeTab === tab.id;
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap transition-all"
                style={{ 
                  background: isActive ? "var(--c-surface-2)" : "transparent",
                  color: isActive ? "var(--c-accent)" : "var(--c-muted)",
                  border: isActive ? "1px solid var(--c-border)" : "1px solid transparent"
                }}>
                <tab.icon className="w-4 h-4" /> {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="px-5 max-w-xl mx-auto space-y-4">
        {activeTab === "general" && (
          <div className="animate-fadeIn">
            <Section title="Personal Information">
              <div className="px-5 py-4 flex items-center gap-4 border-b border-[var(--c-divider)]">
                 <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white text-xl font-bold relative overflow-hidden group">
                   {profile.avatar_url ? <img src={profile.avatar_url} className="w-full h-full object-cover" /> : profile.name.charAt(0).toUpperCase()}
                   {session && (
                     <label className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                       {uploadingAvatar ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
                       <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={uploadingAvatar} />
                     </label>
                   )}
                 </div>
                 <div>
                   <p className="font-bold text-[var(--c-text)]">Profile Picture</p>
                   <p className="text-[12px] text-[var(--c-muted)]">{session ? "Click image to update" : "Log in to set avatar"}</p>
                 </div>
              </div>
              <Row label="Full Name">
                <div className="flex gap-2">
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} style={inp} onFocus={fi} onBlur={fo} />
                  {editName !== profile.name && (
                    <button onClick={() => { handleProfileUpdate("name", editName); toast({ title: "Name saved" }) }} className="px-4 py-2 bg-[var(--c-accent)] text-white rounded-xl text-[13px] font-bold shadow-sm transition-opacity hover:opacity-90">
                      Save
                    </button>
                  )}
                </div>
              </Row>
              <Row label="Email">
                <input value={profile.email || "Local Usage (Not Logged In)"} disabled style={{ ...inp, opacity: 0.5 }} />
              </Row>
            </Section>
            <Section title="Financial Profile">
              <Row label="Default Currency">
                <div className="relative">
                  <select value={profile.currency} onChange={(e) => handleProfileUpdate("currency", e.target.value)} style={{ ...inp, appearance: "none" }} onFocus={fi} onBlur={fo}>
                    {DEFAULT_CURRENCIES.map((c) => <option key={c.code} value={c.code} style={{background:"var(--c-modal)"}}>{c.code} - {c.name}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--c-dim)] pointer-events-none" />
                </div>
              </Row>
            </Section>

            <Section title="Workspaces / Profiles">
              <div className="px-5 py-4 space-y-3">
                {profiles.map(p => (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-xl border" style={{ borderColor: activeProfileId === p.id ? "var(--c-accent)" : "var(--c-divider)", background: activeProfileId === p.id ? "var(--pill-active-bg)" : "var(--c-surface)" }}>
                    <div>
                      <p className="font-bold text-[14px]" style={{ color: "var(--c-text)" }}>{p.name} {activeProfileId === p.id && "(Active)"}</p>
                      <p className="text-[12px]" style={{ color: "var(--c-muted)" }}>Currency: {p.currency}</p>
                    </div>
                    {activeProfileId !== p.id && (
                      <button onClick={() => handleSwitchProfile(p.id)} className="px-3 py-1.5 rounded-lg text-[12px] font-bold transition-all" style={{ background: "var(--c-surface-2)", color: "var(--c-text)" }}>
                        Switch
                      </button>
                    )}
                  </div>
                ))}

                {!showAddProfile ? (
                  <button onClick={() => setShowAddProfile(true)} className="w-full py-2.5 mt-2 rounded-xl border border-dashed border-[var(--c-divider)] text-[13px] font-bold text-[var(--c-accent)] hover:bg-[var(--pill-active-bg)] transition-all">
                    + Add New Profile
                  </button>
                ) : (
                  <div className="p-4 rounded-xl border border-[var(--c-divider)] mt-2 space-y-3" style={{ background: "var(--c-surface)" }}>
                    <div>
                      <label className="text-[11px] font-bold text-[var(--c-muted)] mb-1 block">Profile Name</label>
                      <input value={newProfileName} onChange={e => setNewProfileName(e.target.value)} placeholder="e.g. Euro Trip" style={inp} onFocus={fi} onBlur={fo} />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[var(--c-muted)] mb-1 block">Profile Currency</label>
                      <div className="relative">
                        <select value={newProfileCurrency} onChange={(e) => setNewProfileCurrency(e.target.value)} style={{ ...inp, appearance: "none" }} onFocus={fi} onBlur={fo}>
                          {DEFAULT_CURRENCIES.map((c) => <option key={c.code} value={c.code} style={{background:"var(--c-modal)"}}>{c.code} - {c.name}</option>)}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--c-dim)] pointer-events-none" />
                      </div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button onClick={() => setShowAddProfile(false)} className="flex-1 py-2 rounded-lg font-semibold text-[12px] bg-[var(--c-surface-2)] text-[var(--c-text)]">Cancel</button>
                      <button onClick={handleAddProfile} className="flex-1 py-2 rounded-lg font-bold text-[12px] bg-[var(--c-accent)] text-white">Create</button>
                    </div>
                  </div>
                )}
              </div>
            </Section>
          </div>
        )}

        {activeTab === "security" && (
          <div className="animate-fadeIn space-y-5">
            <Section title="Appearance">
              <div className="px-5 py-4">
                <label className="text-[12px] font-semibold mb-3 block text-[var(--c-dim)]">Theme</label>
                <div className="flex gap-2">
                  {[
                    { key: "light", icon: Sun, label: "Light" },
                    { key: "dark", icon: Moon, label: "Dark" },
                    { key: "system", icon: Monitor, label: "System" },
                  ].map(({ key, icon: Icon, label }) => (
                    <button key={key} onClick={() => handleThemeChange(key as Theme)} className="flex-1 flex flex-col items-center gap-1.5 py-3 rounded-2xl transition-all"
                      style={{ background: theme === key ? "var(--pill-active-bg)" : "var(--c-surface)", border: `1px solid ${theme === key ? "var(--c-input-focus)" : "var(--c-divider)"}`}}>
                      <Icon className="h-4.5 w-4.5" style={{ color: theme === key ? "var(--c-accent)" : "var(--c-muted)" }} />
                      <span className="text-[12px] font-semibold" style={{ color: theme === key ? "var(--c-accent)" : "var(--c-muted)" }}>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </Section>
            <Section title="Alerts">
              <div className="flex items-center justify-between px-5 py-4">
                <div>
                  <p className="text-[15px] font-medium text-[var(--c-text)]">Notifications</p>
                  <p className="text-[12px] mt-0.5 text-[var(--c-muted)]">Bill reminders and budget alerts</p>
                </div>
                <Toggle value={profile.notificationsEnabled} onChange={(v) => handleProfileUpdate("notificationsEnabled", v)} />
              </div>
            </Section>

            {session && (
              <>
            <Section title="Account Security">
               <div className="px-5 py-3.5 space-y-3">
                 <button onClick={handleLogout}
                    className="w-full flex items-center justify-between py-2.5 px-3 rounded-xl border border-[var(--c-divider)] bg-[var(--c-surface)] hover:bg-[var(--c-surface-2)] transition-all">
                    <div className="flex items-center gap-2">
                      <LogOut className="h-4 w-4 text-blue-500" />
                      <div className="text-left">
                        <p className="text-[13px] font-semibold text-[var(--c-text)]">Logout</p>
                        <p className="text-[11px] text-[var(--c-muted)]">Sign out from Supabase Cloud</p>
                      </div>
                    </div>
                 </button>
               </div>
            </Section>
            
            <Section title="Danger Zone">
              <div className="px-5 py-4">
                 <button onClick={() => setShowDeleteModal(true)} className="w-full py-2.5 rounded-xl font-bold text-red-500 bg-red-500/10 hover:bg-red-500/20 transition-all flex items-center justify-center gap-2">
                   <Trash2 className="w-4 h-4" /> Delete Account
                 </button>
              </div>
            </Section>
            
            {showDeleteModal && (
               <div className="fixed inset-0 z-[200] flex items-center justify-center px-4" style={{ background: "var(--c-overlay)", backdropFilter: "blur(4px)" }}>
                 <div className="w-full max-w-sm rounded-2xl p-5 max-h-[90dvh] overflow-y-auto scroll-ios" style={{ background: "var(--c-modal)", border: "1px solid var(--c-modal-border)", boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
                    <h3 className="font-bold text-[18px] text-[var(--c-text)] mb-2 flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-red-500" /> Delete Account
                    </h3>
                    <p className="text-[13px] text-[var(--c-muted)] mb-4">
                      This action will permanently delete your account and all data from the database. Type <strong className="text-red-500">DELETE</strong> to confirm.
                    </p>
                    <input placeholder="Type DELETE" value={deleteInput} onChange={e => setDeleteInput(e.target.value)} style={inp} onFocus={fi} onBlur={fo} className="mb-4" />
                    <div className="flex gap-3">
                      <button onClick={() => { setShowDeleteModal(false); setDeleteInput(""); }} className="flex-1 py-2.5 rounded-xl font-semibold bg-[var(--c-surface-2)] text-[var(--c-text)]">Cancel</button>
                      <button onClick={handleDeleteAccount} disabled={deleteInput !== "DELETE" || deleting} className="flex-1 py-2.5 rounded-xl font-bold bg-red-500 text-white disabled:opacity-50 flex justify-center items-center gap-2">
                        {deleting ? <Loader2 className="w-4 h-4 animate-spin"/> : "Delete"}
                      </button>
                    </div>
                 </div>
               </div>
            )}

            {showLogoutModal && (
               <div className="fixed inset-0 z-[200] flex items-center justify-center px-4" style={{ background: "var(--c-overlay)", backdropFilter: "blur(4px)" }}>
                 <div className="w-full max-w-sm rounded-2xl p-5 max-h-[90dvh] overflow-y-auto scroll-ios" style={{ background: "var(--c-modal)", border: "1px solid var(--c-modal-border)", boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
                    <h3 className="font-bold text-[18px] text-[var(--c-text)] mb-2 flex items-center gap-2">
                      <LogOut className="w-5 h-5 text-blue-500" /> Logout
                    </h3>
                    <p className="text-[13px] text-[var(--c-muted)] mb-4">
                      Do you want to export your data to the cloud before logging out? Logging out will clear all local data on this device.
                    </p>
                    <div className="flex flex-col gap-2">
                      <button onClick={() => confirmLogout(true)} disabled={syncing} className="w-full py-2.5 rounded-xl font-bold bg-[var(--c-accent)] text-white disabled:opacity-50 flex justify-center items-center gap-2 shadow-sm">
                        {syncing ? <Loader2 className="w-4 h-4 animate-spin"/> : "Export & Logout"}
                      </button>
                      <button onClick={() => confirmLogout(false)} disabled={syncing} className="w-full py-2.5 rounded-xl font-bold text-red-500 bg-red-500/10 hover:bg-red-500/20 transition-all disabled:opacity-50">
                        Logout without Exporting
                      </button>
                      <button onClick={() => setShowLogoutModal(false)} disabled={syncing} className="w-full py-2.5 rounded-xl font-semibold bg-[var(--c-surface-2)] text-[var(--c-text)]">
                        Cancel
                      </button>
                    </div>
                 </div>
               </div>
            )}
            </>
            )}
          </div>
        )}

        {activeTab === "data" && (
          <div className="animate-fadeIn">
            <Section title="Data Management">
              <div className="px-5 py-6">
                <div className="pt-6 border-t border-[var(--c-divider)]">
                  <p className="text-[15px] font-bold text-[var(--c-text)] mb-4">Local XML Data</p>
                  
                  <div className="bg-[var(--c-surface)] rounded-2xl border border-[var(--c-border)] p-5 mb-4 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="h-10 w-10 rounded-full flex items-center justify-center bg-[var(--pill-active-bg)] text-[var(--c-accent)] shadow-sm">
                        <Cloud className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[15px] font-bold text-[var(--c-text)]">Local XML Backup</p>
                        <p className="text-[13px] text-[var(--c-dim)] font-medium">Export/Import XML Data</p>
                      </div>
                    </div>
                    
                    {lastExportedDate && (
                      <p className="text-[12px] font-medium text-[var(--c-muted)] mt-4 mb-2">
                        Last Exported: {new Date(lastExportedDate).toLocaleString()}
                      </p>
                    )}
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                      <button onClick={handleExport} disabled={syncing} className="py-2.5 rounded-xl font-bold text-[13px] text-white shadow-sm disabled:opacity-50" style={{background: "var(--c-accent)"}}>
                        {syncing ? <Loader2 className="h-4 w-4 animate-spin mx-auto"/> : "Export XML Data"}
                      </button>
                      <button onClick={handleImport} disabled={syncing} className="py-2.5 rounded-xl font-bold text-[13px] text-[var(--c-accent)] bg-[var(--pill-active-bg)] shadow-sm disabled:opacity-50">
                        {syncing ? <Loader2 className="h-4 w-4 animate-spin mx-auto"/> : "Import XML Data"}
                      </button>
                      <button onClick={handleResetDemoData} className="py-2.5 rounded-xl font-bold text-[13px] text-[var(--c-accent)] bg-[var(--pill-active-bg)] shadow-sm transition-all hover:opacity-80 flex items-center justify-center gap-2">
                        <RefreshCw className="w-3.5 h-3.5" /> Reset to Demo Data
                      </button>
                      <button onClick={handleClearLocalData} className="py-2.5 rounded-xl font-bold text-[13px] text-red-500 bg-red-500/10 shadow-sm transition-all hover:bg-red-500/20 flex items-center justify-center gap-2">
                        <Trash2 className="w-3.5 h-3.5" /> Clear All Data
                      </button>
                    </div>
                    
                    {canUndo && (
                      <div className="mt-4 p-3 rounded-xl bg-orange-500/10 border border-orange-500/20">
                        <p className="text-[12px] text-orange-600 font-semibold mb-2">An older backup was archived (available for 7 days).</p>
                        <button onClick={handleUndoExport} disabled={syncing} className="w-full py-2 rounded-lg text-[13px] font-bold text-white bg-orange-500 hover:bg-orange-600 transition-colors shadow-sm">
                          Undo Last Export
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Section>
            
            <Section title="Reports">
               <div className="px-5 py-4 flex items-center justify-between">
                 <div>
                    <p className="font-bold text-[var(--c-text)] text-[14px]">PDF Report</p>
                    <p className="text-[12px] text-[var(--c-muted)]">Download a summary of your accounts</p>
                 </div>
                 <button onClick={handlePdf} className="h-9 w-9 flex items-center justify-center rounded-xl bg-[var(--c-surface-2)] text-[var(--c-accent)] hover:bg-[var(--pill-active-bg)] transition-colors">
                    <FileText className="w-4 h-4" />
                 </button>
               </div>
            </Section>
          </div>
        )}

        {activeTab === "about" && (
          <div className="animate-fadeIn">
            <Section title="Help & Support">
              <div className="px-5 py-6 space-y-6">

                <div>
                  <h3 className="text-[15px] font-bold text-[var(--c-text)] flex items-center gap-2 mb-3">
                    <Info className="h-5 w-5 text-[var(--c-accent)]" /> App Features
                  </h3>
                  <div className="space-y-2.5">
                    {([
                      { emoji: "💳", title: "Accounts", desc: "Add bank accounts and credit cards. Track balances for each one separately." },
                      { emoji: "💸", title: "Transactions", desc: "Log income and expenses. Search, filter, and categorize every transaction." },
                      { emoji: "📊", title: "Budgets", desc: "Set monthly spending limits per category. Track how much you've spent vs. your goal." },
                      { emoji: "🧾", title: "Bills", desc: "Add recurring bills. Get reminders for upcoming and overdue payments." },
                      { emoji: "🐷", title: "Piggy Bank", desc: "Create saving goals and track your progress toward each target." },
                      { emoji: "📄", title: "Reports", desc: "Export a full PDF report or XML backup of all your financial data from Settings › Data & Sync." },
                    ] as { emoji: string; title: string; desc: string }[]).map(f => (
                      <div key={f.title} className="flex items-start gap-3 p-3 rounded-xl" style={{ background: "var(--c-surface)" }}>
                        <span className="text-xl">{f.emoji}</span>
                        <div>
                          <p className="text-[14px] font-bold text-[var(--c-text)]">{f.title}</p>
                          <p className="text-[12px] text-[var(--c-muted)] mt-0.5">{f.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-[15px] font-bold text-[var(--c-text)] flex items-center gap-2 mb-3">
                    <HelpCircle className="h-5 w-5 text-[var(--c-accent)]" /> Quick Start Guide
                  </h3>
                  <ol className="space-y-2 text-[13px] text-[var(--c-muted)] list-none">
                    {([
                      "Go to Accounts and add your bank accounts or credit cards.",
                      "Go to Transactions and log your income and daily expenses.",
                      "Set up Budgets for categories like Food, Transport, or Shopping.",
                      "Add recurring Bills so you get notified before they're due.",
                      "Create Piggy Bank goals to save toward a vacation, emergency fund, or any target.",
                      "Go to Settings › Data & Sync to export your data as XML or generate a PDF report.",
                    ] as string[]).map((step, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="h-5 w-5 rounded-full flex-shrink-0 flex items-center justify-center text-[11px] font-bold text-white mt-0.5" style={{ background: "var(--c-accent)" }}>{i + 1}</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div>
                  <h3 className="text-[15px] font-bold text-[var(--c-text)] flex items-center gap-2 mb-3">
                    <Info className="h-5 w-5 text-[var(--c-accent)]" /> Data & Privacy
                  </h3>
                  <p className="text-[13px] text-[var(--c-muted)] leading-relaxed">
                    All your data is stored <strong className="text-[var(--c-text)]">only on this device</strong> in your browser's local storage. Nothing is sent to any server. You can export your data as XML at any time and import it back when needed.
                  </p>
                </div>
                   
                <div className="p-4 rounded-2xl bg-[var(--pill-active-bg)] border border-[var(--c-accent)]">
                  <p className="text-[14px] font-bold text-[var(--c-text)] mb-1">Need help or have feedback?</p>
                  <p className="text-[13px] text-[var(--c-muted)]">Developer: <a href="https://aflah.xyz" target="_blank" rel="noopener noreferrer" className="text-[var(--c-accent)]">aflah.xyz</a></p>
                  <a href="mailto:support@aflah.xyz" className="text-[15px] font-bold text-[var(--c-accent)] mt-1 inline-block">support@aflah.xyz</a>
                </div>

              </div>
            </Section>
          </div>
        )}
      </div>

      {confirmModal.isOpen && (
         <div className="fixed inset-0 z-[200] flex items-center justify-center px-4" style={{ background: "var(--c-overlay)", backdropFilter: "blur(4px)" }}>
           <div className="w-full max-w-sm rounded-2xl p-5" style={{ background: "var(--c-modal)", border: "1px solid var(--c-modal-border)", boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
              <h3 className="font-bold text-[18px] text-[var(--c-text)] mb-2 flex items-center gap-2">
                <AlertCircle className={`w-5 h-5 ${confirmModal.isDanger ? "text-red-500" : "text-[var(--c-accent)]"}`} /> {confirmModal.title}
              </h3>
              <p className="text-[13px] text-[var(--c-muted)] mb-4 leading-relaxed">
                {confirmModal.message}
              </p>
              <div className="flex gap-3">
                <button onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))} className="flex-1 py-2.5 rounded-xl font-semibold bg-[var(--c-surface-2)] text-[var(--c-text)]">
                  Cancel
                </button>
                <button onClick={confirmModal.onConfirm} className={`flex-1 py-2.5 rounded-xl font-bold text-white flex justify-center items-center gap-2 shadow-sm transition-all ${confirmModal.isDanger ? "bg-red-500 hover:bg-red-600" : "bg-[var(--c-accent)] hover:opacity-90"}`}>
                  {confirmModal.confirmText || "Confirm"}
                </button>
              </div>
           </div>
         </div>
      )}
    </div>
  );
}
