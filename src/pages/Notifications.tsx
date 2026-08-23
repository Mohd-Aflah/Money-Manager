import { useListNotifications, useMarkNotificationRead, useMarkAllNotificationsRead } from "../api-client";
import { getListNotificationsQueryKey } from "../api-client";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";

const TYPE_COLORS: Record<string,string> = {
  bill_reminder:"#FF9500", budget_alert:"#FF3B30",
  transaction_confirmed:"#34C759", group_invite:"#BF5AF2", settlement:"#5AC8FA",
};
const TYPE_LABELS: Record<string,string> = {
  bill_reminder:"Bill", budget_alert:"Budget",
  transaction_confirmed:"Transaction", group_invite:"Group", settlement:"Settlement",
};

export default function Notifications() {
  const qc = useQueryClient();
  const { data: notifications, isLoading } = useListNotifications({});
  const markRead = useMarkNotificationRead({ mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListNotificationsQueryKey({}) }) } });
  const markAll  = useMarkAllNotificationsRead({ mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListNotificationsQueryKey({}) }) } });

  const list = Array.isArray(notifications) ? notifications : [];
  const unread = list.filter((n:any) => !n.read).length;

  return (
    <div className="page-bg pb-10">
      <div className="px-5 pt-6 pb-4 flex items-end justify-between">
        <div>
          <h1 className="text-[22px] font-bold" style={{color:"var(--c-text)",letterSpacing:"-0.4px"}}>Notifications</h1>
          <p className="text-[13px] mt-0.5" style={{color:"var(--c-muted)"}}>{unread} unread</p>
        </div>
        {unread > 0 && (
          <button onClick={()=>markAll.mutate()} disabled={markAll.isPending}
            className="flex items-center gap-1.5 px-4 py-2 rounded-2xl text-[13px] font-semibold"
            style={{background:"var(--pill-active-bg)",color:"var(--c-accent)",border:"none",cursor:"pointer"}}>
            <CheckCheck className="h-4 w-4"/>Mark all read
          </button>
        )}
      </div>

      <div className="px-5">
        {isLoading ? (
          <div className="flex justify-center py-16"><div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{borderColor:"var(--c-accent-solid) transparent transparent transparent"}}/></div>
        ) : list.length === 0 ? (
          <div className="bubble rounded-[22px] flex flex-col items-center justify-center py-20">
            <Bell className="h-12 w-12 mb-3" style={{color:"var(--c-dim)"}}/>
            <p className="text-[16px] font-semibold" style={{color:"var(--c-muted)"}}>All caught up</p>
            <p className="text-[13px] mt-1" style={{color:"var(--c-dim)"}}>No notifications</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {list.map((n:any) => {
              const tc = TYPE_COLORS[n.type] ?? "#BF5AF2";
              return (
                <div key={n.id} onClick={()=>!n.read&&markRead.mutate({id:n.id})}
                  className="flex gap-4 p-4 rounded-[22px] cursor-pointer"
                  style={{
                    background: n.read ? "var(--c-surface)" : "var(--bubble-bg)",
                    backdropFilter:"blur(40px)",WebkitBackdropFilter:"blur(40px)",
                    border:`1px solid ${n.read?"var(--c-divider)":tc+"28"}`,
                    boxShadow: n.read?"none":`0 4px 20px rgba(0,0,0,0.12)`,
                  }}>
                  <div className="h-10 w-10 rounded-2xl flex items-center justify-center flex-shrink-0" style={{background:`${tc}18`}}>
                    <Bell className="h-5 w-5" style={{color:tc}}/>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[14px] font-bold truncate" style={{color:n.read?"var(--c-muted)":"var(--c-text)"}}>{n.title}</p>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0" style={{background:`${tc}18`,color:tc}}>{TYPE_LABELS[n.type]??n.type}</span>
                      {!n.read&&<span className="h-2 w-2 rounded-full flex-shrink-0" style={{background:tc}}/>}
                    </div>
                    <p className="text-[12px] mt-0.5" style={{color:"var(--c-muted)"}}>{n.message}</p>
                    <p className="text-[10px] mt-1" style={{color:"var(--c-dim)"}}>{new Date(n.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
