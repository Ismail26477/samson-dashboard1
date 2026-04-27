import { useState } from "react";
import { Plus, Phone, Users as UsersIcon } from "lucide-react";
import { getStaff, saveStaff, getOrders, saveOrders, genId, StaffMember, StaffRole, PaymentType, Order } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { format } from "date-fns";
import { toast } from "sonner";

export default function StaffPage() {
  const [staff, setStaff] = useState(getStaff);
  const [orders, setOrders] = useState(getOrders);
  const [open, setOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '', role: 'Helper' as StaffRole, phone: '', paymentType: 'Daily Wage' as PaymentType, dailyWage: '', monthlySalary: '',
  });

  const totalExpenses = staff.reduce((s, m) => s + m.totalPayable, 0);
  const pendingPayments = staff.filter(m => m.paymentStatus === 'Pending').length;

  function handleAdd() {
    const dw = parseInt(form.dailyWage) || 0;
    const ms = parseInt(form.monthlySalary) || 0;
    const member: StaffMember = {
      id: genId(), name: form.name, role: form.role, phone: form.phone,
      paymentType: form.paymentType, dailyWage: dw, monthlySalary: ms,
      daysWorked: 0, totalPayable: form.paymentType === 'Monthly Salary' ? ms : 0,
      paymentStatus: 'Pending',
    };
    const updated = [...staff, member];
    setStaff(updated);
    saveStaff(updated);
    setOpen(false);
    setForm({ name: '', role: 'Helper', phone: '', paymentType: 'Daily Wage', dailyWage: '', monthlySalary: '' });
    toast.success('Staff member added!');
  }

  function markPaid(id: string) {
    const updated = staff.map(m => m.id === id ? { ...m, paymentStatus: 'Paid' as const } : m);
    setStaff(updated);
    saveStaff(updated);
  }

  function toggleStaffAssignment(orderId: string, staffId: string) {
    const updated = orders.map(o => {
      if (o.id !== orderId) return o;
      const current = o.assignedStaff || [];
      const newAssigned = current.includes(staffId)
        ? current.filter(id => id !== staffId)
        : [...current, staffId];
      return { ...o, assignedStaff: newAssigned };
    });
    setOrders(updated);
    saveOrders(updated);
  }

  const assignOrder = assignOpen ? orders.find(o => o.id === assignOpen) : null;

  // Get assigned events for a staff member
  function getAssignedOrders(staffId: string): Order[] {
    return orders.filter(o => o.assignedStaff?.includes(staffId) && o.status !== 'Cancelled');
  }

  const activeOrders = orders.filter(o => o.status !== 'Cancelled' && o.status !== 'Completed');

  const roleColors: Record<string, string> = {
    Chef: 'golden-gradient text-primary-foreground',
    Helper: 'golden-gradient text-primary-foreground',
    Server: 'bg-success text-success-foreground',
  };

  return (
    <div className="space-y-4 max-w-4xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-heading font-bold">Staff Management</h1>
        <Button onClick={() => setOpen(true)} className="mt-2 golden-gradient text-primary-foreground border-0">
          <Plus className="h-4 w-4 mr-2" /> Add Staff
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Total Staff</p>
          <span className="text-3xl font-heading font-bold mt-2 block">{staff.length}</span>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Total Expenses</p>
          <span className="text-2xl font-heading font-bold text-destructive mt-2 block">₹{totalExpenses.toLocaleString('en-IN')}</span>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Pending Payments</p>
          <span className="text-3xl font-heading font-bold text-destructive mt-2 block">{pendingPayments}</span>
        </div>
      </div>

      {/* Assign Staff to Events */}
      {activeOrders.length > 0 && (
        <div className="section-card">
          <h2 className="text-lg font-heading font-bold mb-3 flex items-center gap-2">
            <UsersIcon className="h-5 w-5 text-primary" /> Assign Staff to Events
          </h2>
          <div className="space-y-2">
            {activeOrders.map(order => {
              const assigned = staff.filter(s => order.assignedStaff?.includes(s.id));
              return (
                <div key={order.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{order.clientName} - {order.eventType}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(order.eventDate), 'MMM d, yyyy')}</p>
                    {assigned.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {assigned.map(s => (
                          <Badge key={s.id} variant="outline" className="text-[10px]">{s.name} ({s.role})</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setAssignOpen(order.id)}>
                    Assign
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Staff List */}
      <div className="space-y-3">
        {staff.map(member => {
          const assignedOrders = getAssignedOrders(member.id);
          return (
            <div key={member.id} className="section-card">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-heading font-bold">{member.name}</span>
                <Badge className={roleColors[member.role]}>{member.role}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {member.phone}</span>
                <span>{member.daysWorked} days worked</span>
                <span>{member.paymentType === 'Daily Wage' ? `₹${member.dailyWage}/day` : `₹${member.monthlySalary}/month`}</span>
              </div>
              {assignedOrders.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  <span className="text-xs text-muted-foreground mr-1">Assigned:</span>
                  {assignedOrders.map(o => (
                    <Badge key={o.id} variant="outline" className="text-[10px]">
                      {o.clientName} ({format(new Date(o.eventDate), 'MMM d')})
                    </Badge>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-3 mt-3">
                <span className="font-heading font-bold text-lg">₹{member.totalPayable.toLocaleString('en-IN')}</span>
                {member.paymentStatus === 'Paid' ? (
                  <Badge className="bg-success text-success-foreground">Paid</Badge>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => markPaid(member.id)}>Mark Paid</Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Staff Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle className="font-heading">Add Staff Member</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Name *</Label><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Role</Label>
                <Select value={form.role} onValueChange={v => setForm({...form, role: v as StaffRole})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Chef">Chef</SelectItem>
                    <SelectItem value="Helper">Helper</SelectItem>
                    <SelectItem value="Server">Server</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Phone *</Label><Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
            </div>
            <div>
              <Label>Payment Type</Label>
              <Select value={form.paymentType} onValueChange={v => setForm({...form, paymentType: v as PaymentType})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Daily Wage">Daily Wage</SelectItem>
                  <SelectItem value="Monthly Salary">Monthly Salary</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.paymentType === 'Daily Wage' ? (
              <div><Label>Daily Wage (₹)</Label><Input type="number" value={form.dailyWage} onChange={e => setForm({...form, dailyWage: e.target.value})} /></div>
            ) : (
              <div><Label>Monthly Salary (₹)</Label><Input type="number" value={form.monthlySalary} onChange={e => setForm({...form, monthlySalary: e.target.value})} /></div>
            )}
            <Button onClick={handleAdd} disabled={!form.name || !form.phone} className="w-full golden-gradient text-primary-foreground border-0">
              Add Staff
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Assign Staff Dialog */}
      <Dialog open={!!assignOpen} onOpenChange={v => { if (!v) setAssignOpen(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">
              Assign Staff to {assignOrder?.clientName}'s {assignOrder?.eventType}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {assignOrder && format(new Date(assignOrder.eventDate), 'MMM d, yyyy')} • {assignOrder?.guests} guests
          </p>
          <div className="space-y-2 mt-2">
            {staff.map(s => {
              const isAssigned = assignOrder?.assignedStaff?.includes(s.id) || false;
              return (
                <label key={s.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg cursor-pointer hover:bg-accent/30">
                  <Checkbox
                    checked={isAssigned}
                    onCheckedChange={() => assignOpen && toggleStaffAssignment(assignOpen, s.id)}
                  />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.role} • {s.phone}</p>
                  </div>
                  <Badge className={roleColors[s.role]} >{s.role}</Badge>
                </label>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
