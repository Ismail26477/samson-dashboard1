import { useState } from "react";
import { getNotifications, saveNotifications } from "@/lib/store";
import { Bell, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState(getNotifications);

  function markAllRead() {
    const updated = notifications.map(n => ({ ...n, read: true }));
    setNotifications(updated);
    saveNotifications(updated);
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl md:text-3xl font-heading font-bold">Notifications</h1>
        <Button variant="outline" size="sm" onClick={markAllRead}>
          <Check className="h-3 w-3 mr-1" /> Mark all read
        </Button>
      </div>
      <div className="space-y-2">
        {notifications.map(n => (
          <div key={n.id} className={`section-card flex items-start gap-3 ${!n.read ? 'border-primary/50' : 'opacity-60'}`}>
            <Bell className="h-4 w-4 mt-0.5 text-primary" />
            <div>
              <p className="text-sm">{n.message}</p>
              <p className="text-xs text-muted-foreground mt-1">{n.createdAt}</p>
            </div>
          </div>
        ))}
        {notifications.length === 0 && <p className="text-muted-foreground text-sm">No notifications</p>}
      </div>
    </div>
  );
}
