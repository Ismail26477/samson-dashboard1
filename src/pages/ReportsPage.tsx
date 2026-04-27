import { useMemo } from "react";
import { getOrders, getQuotations } from "@/lib/store";
import { Badge } from "@/components/ui/badge";
import { Trophy, TrendingUp, ShoppingCart } from "lucide-react";

interface ClientSummary {
  name: string;
  phone: string;
  email: string;
  orderCount: number;
  totalSpent: number;
  lastEvent: string;
  eventTypes: string[];
}

export default function ReportsPage() {
  const orders = getOrders();
  const quotations = getQuotations();

  const topClients = useMemo(() => {
    const map = new Map<string, ClientSummary>();

    orders.forEach(o => {
      const key = o.clientName.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.orderCount++;
        existing.totalSpent += o.totalAmount;
        if (o.eventDate > existing.lastEvent) existing.lastEvent = o.eventDate;
        if (!existing.eventTypes.includes(o.eventType)) existing.eventTypes.push(o.eventType);
      } else {
        map.set(key, {
          name: o.clientName,
          phone: o.phone,
          email: o.email,
          orderCount: 1,
          totalSpent: o.totalAmount,
          lastEvent: o.eventDate,
          eventTypes: [o.eventType],
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders]);

  const totalRevenue = orders.reduce((s, o) => s + o.totalAmount, 0);
  const avgOrderValue = orders.length > 0 ? Math.round(totalRevenue / orders.length) : 0;

  const medalColors = ['text-yellow-500', 'text-gray-400', 'text-amber-700'];

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl md:text-3xl font-heading font-bold">Reports</h1>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Total Revenue</p>
          <span className="text-2xl font-heading font-bold text-primary mt-2 block">₹{totalRevenue.toLocaleString('en-IN')}</span>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Avg Order Value</p>
          <span className="text-2xl font-heading font-bold mt-2 block">₹{avgOrderValue.toLocaleString('en-IN')}</span>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Total Quotes</p>
          <span className="text-3xl font-heading font-bold mt-2 block">{quotations.length}</span>
        </div>
      </div>

      {/* Top Clients */}
      <div className="section-card">
        <h2 className="text-lg font-heading font-bold mb-4 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-primary" /> Top Clients by Revenue
        </h2>
        {topClients.length === 0 ? (
          <p className="text-muted-foreground text-sm">No client data yet</p>
        ) : (
          <div className="space-y-3">
            {topClients.slice(0, 10).map((client, idx) => (
              <div key={client.name} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <div className={`text-lg font-heading font-bold w-8 text-center ${idx < 3 ? medalColors[idx] : 'text-muted-foreground'}`}>
                  {idx < 3 ? ['🥇', '🥈', '🥉'][idx] : `#${idx + 1}`}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-heading font-bold text-sm truncate">{client.name}</p>
                  <p className="text-xs text-muted-foreground">{client.phone} {client.email && `• ${client.email}`}</p>
                </div>
                <div className="text-right">
                  <p className="font-heading font-bold text-primary">₹{client.totalSpent.toLocaleString('en-IN')}</p>
                  <div className="flex items-center gap-1 justify-end">
                    <ShoppingCart className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{client.orderCount} orders</span>
                  </div>
                </div>
                <div className="hidden md:flex flex-wrap gap-1">
                  {client.eventTypes.map(t => (
                    <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Event Type Breakdown */}
      <div className="section-card">
        <h2 className="text-lg font-heading font-bold mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" /> Event Type Breakdown
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {['Wedding', 'Corporate', 'Birthday', 'Other'].map(type => {
            const typeOrders = orders.filter(o => o.eventType === type);
            const typeRevenue = typeOrders.reduce((s, o) => s + o.totalAmount, 0);
            return (
              <div key={type} className="bg-muted rounded-lg p-3 text-center">
                <p className="text-xs text-muted-foreground font-semibold uppercase">{type}</p>
                <p className="text-2xl font-heading font-bold mt-1">{typeOrders.length}</p>
                <p className="text-xs text-primary font-semibold">₹{typeRevenue.toLocaleString('en-IN')}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
