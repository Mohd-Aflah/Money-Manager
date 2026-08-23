import { useState, useRef, useEffect } from "react";
import { useListNotifications, useMarkNotificationRead } from "../api-client";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Bell, X, CheckCircle, AlertCircle, Clock, Trash2 } from "lucide-react";
import { formatDate } from "@/lib/api";

export function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { data: notifications } = useListNotifications({ unreadOnly: true });
  const unreadCount = Array.isArray(notifications) ? notifications.length : 0;

  const markReadMutation = useMarkNotificationRead({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      },
    },
  });

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      const cleanup = () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
      return cleanup;
    }
    return undefined;
  }, [isOpen]);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "success":
        return <CheckCircle className="h-4 w-4" style={{ color: "#34C759" }} />;
      case "alert":
        return <AlertCircle className="h-4 w-4" style={{ color: "#FF9500" }} />;
      default:
        return <Clock className="h-4 w-4" style={{ color: "#5AC8FA" }} />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        aria-label="Notifications"
        title="Notifications"
        onClick={() => setIsOpen(!isOpen)}
        className="relative h-10 w-10 rounded-xl flex items-center justify-center transition-all"
        style={{
          background: "var(--pill-active-bg)",
          color: "var(--c-muted)",
          border: "1px solid var(--c-divider)",
          cursor: "pointer",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLElement).style.color = "var(--c-accent)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.color = "var(--c-muted)";
        }}
      >
        <span className="sr-only">Notifications</span>
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span
            className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
            style={{
              background: "linear-gradient(135deg,#c058f5,#9333ea)",
            }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-2 w-80 rounded-2xl overflow-hidden shadow-xl z-50"
          style={{
            background: "var(--c-modal)",
            border: "1px solid var(--c-modal-border)",
            maxHeight: "400px",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Header */}
          <div
            className="px-4 py-3 flex items-center justify-between flex-shrink-0"
            style={{ borderBottom: "1px solid var(--c-divider)" }}
          >
            <p
              className="text-[13px] font-semibold"
              style={{ color: "var(--c-text)" }}
            >
              Notifications
            </p>
            <button
              onClick={() => setIsOpen(false)}
              className="h-6 w-6 rounded-lg flex items-center justify-center transition-all"
              style={{ color: "var(--c-dim)" }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background =
                  "var(--c-surface)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background = "";
              }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Notifications List */}
          <div
            className="flex-1 overflow-y-auto scroll-ios"
            style={{ maxHeight: "300px" }}
          >
            {Array.isArray(notifications) && notifications.length > 0 ? (
              notifications.map((notif: any, idx: number) => (
                <div
                  key={notif.id || idx}
                  className="px-4 py-3 flex gap-3 transition-all relative group"
                  style={{
                    borderBottom: "1px solid var(--c-divider)",
                    background: "var(--c-modal)",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.background =
                      "var(--c-surface)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.background =
                      "var(--c-modal)";
                  }}
                >
                  <div className="flex-shrink-0 mt-0.5">
                    {getNotificationIcon(notif.type)}
                  </div>
                  <div className="flex-1 min-w-0 pr-6">
                    <p
                      className="text-[13px] font-semibold leading-snug"
                      style={{ color: "var(--c-text)" }}
                    >
                      {notif.title}
                    </p>
                    {notif.message && (
                      <p
                        className="text-[12px] mt-0.5 leading-snug"
                        style={{ color: "var(--c-muted)" }}
                      >
                        {notif.message}
                      </p>
                    )}
                    <p
                      className="text-[10px] mt-1"
                      style={{ color: "var(--c-dim)" }}
                    >
                      {formatDate(notif.createdAt)}
                    </p>
                  </div>
                  <button
                    onClick={() => markReadMutation.mutate({ id: notif.id })}
                    className="absolute right-4 top-1/2 -translate-y-1/2 h-7 w-7 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500/10 text-muted-foreground hover:text-red-500"
                    title="Dismiss notification"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            ) : (
              <div className="px-4 py-8 flex flex-col items-center justify-center">
                <Bell
                  className="h-8 w-8 mb-2"
                  style={{ color: "var(--c-dim)" }}
                />
                <p className="text-[12px]" style={{ color: "var(--c-muted)" }}>
                  No new notifications
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          {Array.isArray(notifications) && notifications.length > 0 && (
            <div
              className="px-4 py-2 flex-shrink-0"
              style={{ borderTop: "1px solid var(--c-divider)" }}
            >
              <Link href="/notifications">
                <button
                  className="w-full py-2 text-[12px] font-semibold rounded-lg transition-all"
                  style={{
                    background: "var(--pill-active-bg)",
                    color: "var(--c-accent)",
                    border: "none",
                    cursor: "pointer",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.opacity = "0.8";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.opacity = "1";
                  }}
                >
                  View all
                </button>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
