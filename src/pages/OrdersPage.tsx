import { useState } from "react";
import { Plus, Search, Pencil, XCircle } from "lucide-react";
import { getOrders, saveOrders, genId, Order, OrderStatus, EventType, PaymentStatus } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { toast } from "sonner";

const emptyForm = {
  clientName: '', phone: '', email: '', eventType: 'Wedding' as EventType,
  eventDate: '', eventTime: '', guests: '', menuItems: '', venue: '', notes: '', totalAmount: '',
};

export default function OrdersPage() {
  const [orders, setOrders] = useState(getOrders);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const [form, setForm] = useState(emptyForm);

  const filtered = orders.filter(o => {
    const matchSearch = o.clientName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || o.status === filterStatus;
    return matchSearch && matchStatus;
  });

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setOpen(true);
  }

  function openEdit(order: Order) {
    setEditingId(order.id);
    setForm({
      clientName: order.clientName, phone: order.phone, email: order.email,
      eventType: order.eventType, eventDate: order.eventDate, eventTime: order.eventTime,
      guests: order.guests.toString(), menuItems: order.menuItems, venue: order.venue,
      notes: order.notes, totalAmount: order.totalAmount.toString(),
    });
    setOpen(true);
  }

  function handleSave() {
    if (editingId) {
      const updated = orders.map(o => o.id === editingId ? {
        ...o, ...form, guests: parseInt(form.guests) || 0, totalAmount: parseInt(form.totalAmount) || 0,
      } : o);
      setOrders(updated);
      saveOrders(updated);
      toast.success('Order updated!');
    } else {
      const newOrder: Order = {
        id: genId(), ...form, guests: parseInt(form.guests) || 0,
        totalAmount: parseInt(form.totalAmount) || 0,
        status: 'Pending', paymentStatus: 'Pending', createdAt: new Date().toISOString().slice(0, 10),
      };
      const updated = [newOrder, ...orders];
      setOrders(updated);
      saveOrders(updated);
      toast.success('Order created!');
    }
    setOpen(false);
    setForm(emptyForm);
    setEditingId(null);
  }

  function handleCancel() {
    if (!cancelOpen) return;
    const updated = orders.map(o => o.id === cancelOpen ? { ...o, status: 'Cancelled' as OrderStatus, cancelReason } : o);
    setOrders(updated);
    saveOrders(updated);
    setCancelOpen(null);
    setCancelReason('');
    toast.success('Order cancelled');
  }

  function updateStatus(id: string, status: OrderStatus) {
    const updated = orders.map(o => o.id === id ? { ...o, status } : o);
    setOrders(updated);
    saveOrders(updated);
  }

  const statusColors: Record<string, string> = {
    Confirmed: 'golden-gradient text-primary-foreground',
    Pending: 'bg-muted text-muted-foreground',
    Completed: 'bg-success text-success-foreground',
    Cancelled: 'bg-destructive text-destructive-foreground',
  };

  const paymentColors: Record<string, string> = {
    Paid: 'bg-success text-success-foreground',
    Pending: 'bg-muted text-muted-foreground',
    Partial: 'bg-warning text-warning-foreground',
  };

  return (
    <div className="space-y-4 max-w-4xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-heading font-bold">Orders</h1>
        <Button onClick={openCreate} className="mt-2 golden-gradient text-primary-foreground border-0">
          <Plus className="h-4 w-4 mr-2" /> Add Order
        </Button>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search orders..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
            <SelectItem value="Confirmed">Confirmed</SelectItem>
            <SelectItem value="Completed">Completed</SelectItem>
            <SelectItem value="Cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        {filtered.map(order => (
          <div key={order.id} className="section-card">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading font-bold">{order.clientName}</span>
                  <Badge variant="outline">{order.eventType}</Badge>
                  <Badge className={statusColors[order.status]}>{order.status}</Badge>
                  {order.fromQuotationId && <Badge variant="outline" className="text-[10px]">From Quote</Badge>}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {format(new Date(order.eventDate), 'MMM d, yyyy')} • {order.eventTime} • {order.guests} guests
                </p>
                <p className="text-sm text-muted-foreground">{order.venue}</p>
                {order.status === 'Cancelled' && order.cancelReason && (
                  <p className="text-xs text-destructive mt-1">Reason: {order.cancelReason}</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="font-heading font-bold text-lg">₹{order.totalAmount.toLocaleString('en-IN')}</span>
              <Badge className={paymentColors[order.paymentStatus]}>{order.paymentStatus}</Badge>
              {order.status !== 'Cancelled' && (
                <>
                  <Select value={order.status} onValueChange={(v) => updateStatus(order.id, v as OrderStatus)}>
                    <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="Confirmed">Confirmed</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm" onClick={() => openEdit(order)}>
                    <Pencil className="h-3 w-3 mr-1" /> Edit
                  </Button>
                  <Button variant="outline" size="sm" className="text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => setCancelOpen(order.id)}>
                    <XCircle className="h-3 w-3 mr-1" /> Cancel
                  </Button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Order Dialog */}
      <Dialog open={open} onOpenChange={v => { setOpen(v); if (!v) setEditingId(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-heading">{editingId ? 'Edit Order' : 'New Order'}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Client Name *</Label><Input value={form.clientName} onChange={e => setForm({...form, clientName: e.target.value})} /></div>
              <div><Label>Phone</Label><Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
            </div>
            <div><Label>Email</Label><Input value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Event Type</Label>
                <Select value={form.eventType} onValueChange={v => setForm({...form, eventType: v as EventType})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Wedding">Wedding</SelectItem>
                    <SelectItem value="Birthday">Birthday</SelectItem>
                    <SelectItem value="Corporate">Corporate</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Guests</Label><Input type="number" value={form.guests} onChange={e => setForm({...form, guests: e.target.value})} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Event Date *</Label><Input type="date" value={form.eventDate} onChange={e => setForm({...form, eventDate: e.target.value})} /></div>
              <div><Label>Event Time</Label><Input type="time" value={form.eventTime} onChange={e => setForm({...form, eventTime: e.target.value})} /></div>
            </div>
            <div><Label>Menu Items (comma separated)</Label><Input placeholder="Biryani, Paneer, Dessert" value={form.menuItems} onChange={e => setForm({...form, menuItems: e.target.value})} /></div>
            <div><Label>Venue</Label><Input value={form.venue} onChange={e => setForm({...form, venue: e.target.value})} /></div>
            <div><Label>Total Amount (₹)</Label><Input type="number" value={form.totalAmount} onChange={e => setForm({...form, totalAmount: e.target.value})} /></div>
            <div><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
            <Button onClick={handleSave} disabled={!form.clientName || !form.eventDate} className="w-full golden-gradient text-primary-foreground border-0">
              {editingId ? 'Update Order' : 'Create Order'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog open={!!cancelOpen} onOpenChange={v => { if (!v) { setCancelOpen(null); setCancelReason(''); } }}>
        <DialogContent>
          <DialogHeader><DialogTitle className="font-heading">Cancel Order</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Are you sure you want to cancel this order? This action can't be undone.</p>
            <div><Label>Reason for cancellation</Label><Textarea placeholder="Enter reason..." value={cancelReason} onChange={e => setCancelReason(e.target.value)} /></div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => { setCancelOpen(null); setCancelReason(''); }}>Go Back</Button>
              <Button onClick={handleCancel} className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90">Confirm Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
