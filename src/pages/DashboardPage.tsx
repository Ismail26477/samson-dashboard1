import { ShoppingCart, CalendarCheck, TrendingUp, Users } from "lucide-react";
import { getOrders, getStaff } from "@/lib/store";
import { format, isAfter, isBefore, addDays } from "date-fns";
import { Badge } from "@/components/ui/badge";

export default function DashboardPage() {
  const orders = getOrders();
  const staff = getStaff();
  const today = new Date();
  const nextWeek = addDays(today, 7);

  const confirmedOrders = orders.filter(o => o.status === 'Confirmed');
  const monthRevenue = orders.filter(o => o.status !== 'Pending')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const staffExpenses = staff.reduce((sum, s) => sum + s.totalPayable, 0);

  const upcomingEvents = orders.filter(o => {
    const d = new Date(o.eventDate);
    return isAfter(d, today) && isBefore(d, nextWeek);
  });

  const eventColors: Record<string, string> = {
    Wedding: 'bg-primary/20 text-primary',
    Corporate: 'bg-success/20 text-success',
    Birthday: 'bg-blue-100 text-blue-700',
    Other: 'bg-muted text-muted-foreground',
  };

  const statusColors: Record<string, string> = {
    Confirmed: 'golden-gradient text-primary-foreground',
    Pending: 'bg-muted text-muted-foreground',
    Completed: 'bg-success text-success-foreground',
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-heading font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back to Samson Kitchen</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Total Orders</p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-3xl font-heading font-bold">{orders.length}</span>
            <ShoppingCart className="h-8 w-8 text-primary/30" />
          </div>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Confirmed</p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-3xl font-heading font-bold text-success">{confirmedOrders.length}</span>
            <CalendarCheck className="h-8 w-8 text-success/30" />
          </div>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Revenue (Month)</p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-2xl font-heading font-bold text-primary">₹{monthRevenue.toLocaleString('en-IN')}</span>
            <TrendingUp className="h-8 w-8 text-primary/30" />
          </div>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Staff Expenses</p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-2xl font-heading font-bold text-destructive">₹{staffExpenses.toLocaleString('en-IN')}</span>
            <Users className="h-8 w-8 text-destructive/30" />
          </div>
        </div>
      </div>

      {/* Upcoming Events */}
      <div className="section-card">
        <h2 className="text-lg font-heading font-bold mb-4">Upcoming Events (7 days)</h2>
        {upcomingEvents.length === 0 ? (
          <p className="text-muted-foreground text-sm">No upcoming events</p>
        ) : (
          <div className="space-y-3">
            {upcomingEvents.map(event => (
              <div key={event.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <div className={`w-1 h-12 rounded-full ${event.eventType === 'Corporate' ? 'bg-success' : event.eventType === 'Birthday' ? 'bg-blue-500' : 'bg-primary'}`} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{event.clientName}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(event.eventDate), 'EEE, MMM d')} • {event.eventTime} • {event.guests} guests
                  </p>
                </div>
                <Badge variant="outline" className={eventColors[event.eventType]}>{event.eventType}</Badge>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Orders */}
      <div className="section-card">
        <h2 className="text-lg font-heading font-bold mb-4">Recent Orders</h2>
        <div className="space-y-3">
          {orders.slice(0, 5).map(order => (
            <div key={order.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <div>
                <p className="font-semibold text-sm">{order.clientName}</p>
                <p className="text-xs text-muted-foreground">{format(new Date(order.eventDate), 'MMM d, yyyy')}</p>
              </div>
              <div className="text-right">
                <p className="font-heading font-bold">₹{order.totalAmount.toLocaleString('en-IN')}</p>
                <Badge className={`text-[10px] ${statusColors[order.status]}`}>{order.status}</Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
