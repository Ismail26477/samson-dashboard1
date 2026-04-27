import { useState, useMemo } from "react";
import { Plus, Search, Pencil, Trash2, User } from "lucide-react";
import { getClients, saveClients, getOrders, getQuotations, genId, Client } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { toast } from "sonner";

const emptyForm = { name: '', phone: '', email: '', notes: '' };

export default function ClientsPage() {
  const [clients, setClients] = useState(getClients);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const orders = useMemo(() => getOrders(), []);
  const quotations = useMemo(() => getQuotations(), []);

  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  );

  function openCreate() { setEditingId(null); setForm(emptyForm); setOpen(true); }

  function openEdit(c: Client) {
    setEditingId(c.id);
    setForm({ name: c.name, phone: c.phone, email: c.email, notes: c.notes });
    setOpen(true);
  }

  function handleSave() {
    if (editingId) {
      const updated = clients.map(c => c.id === editingId ? { ...c, ...form } : c);
      setClients(updated); saveClients(updated);
      toast.success('Client updated!');
    } else {
      const newClient: Client = { id: genId(), ...form, createdAt: new Date().toISOString().slice(0, 10) };
      const updated = [newClient, ...clients];
      setClients(updated); saveClients(updated);
      toast.success('Client added!');
    }
    setOpen(false); setForm(emptyForm); setEditingId(null);
  }

  function handleDelete(id: string) {
    const updated = clients.filter(c => c.id !== id);
    setClients(updated); saveClients(updated);
    if (selectedClient === id) setSelectedClient(null);
    toast.success('Client removed');
  }

  const detail = selectedClient ? clients.find(c => c.id === selectedClient) : null;
  const clientOrders = detail ? orders.filter(o => o.clientName.toLowerCase() === detail.name.toLowerCase() || o.phone === detail.phone) : [];
  const clientQuotes = detail ? quotations.filter(q => q.clientName.toLowerCase() === detail.name.toLowerCase() || q.phone === detail.phone) : [];
  const totalRevenue = clientOrders.reduce((s, o) => s + o.totalAmount, 0);

  return (
    <div className="space-y-4 max-w-5xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-heading font-bold">Clients</h1>
        <Button onClick={openCreate} className="mt-2 golden-gradient text-primary-foreground border-0">
          <Plus className="h-4 w-4 mr-2" /> Add Client
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search clients..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Client list */}
        <div className="space-y-3">
          {filtered.map(c => (
            <div
              key={c.id}
              onClick={() => setSelectedClient(c.id)}
              className={`section-card cursor-pointer transition-all ${selectedClient === c.id ? 'ring-2 ring-primary' : ''}`}
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-heading font-bold truncate">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.phone} {c.email && `• ${c.email}`}</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={e => { e.stopPropagation(); openEdit(c); }}>
                    <Pencil className="h-3 w-3" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={e => { e.stopPropagation(); handleDelete(c.id); }}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && <p className="text-muted-foreground text-sm">No clients yet. Add your first client!</p>}
        </div>

        {/* Client detail */}
        <div>
          {detail ? (
            <div className="section-card space-y-4 sticky top-20">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h2 className="font-heading font-bold text-lg">{detail.name}</h2>
                  <p className="text-sm text-muted-foreground">{detail.phone} • {detail.email}</p>
                </div>
              </div>

              {detail.notes && (
                <div className="bg-muted rounded-lg p-3 text-sm">
                  <p className="text-xs font-semibold text-muted-foreground mb-1">Notes</p>
                  {detail.notes}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-muted rounded-lg p-3">
                  <p className="text-lg font-heading font-bold">{clientOrders.length}</p>
                  <p className="text-xs text-muted-foreground">Orders</p>
                </div>
                <div className="bg-muted rounded-lg p-3">
                  <p className="text-lg font-heading font-bold">{clientQuotes.length}</p>
                  <p className="text-xs text-muted-foreground">Quotes</p>
                </div>
                <div className="bg-muted rounded-lg p-3">
                  <p className="text-lg font-heading font-bold">₹{totalRevenue.toLocaleString('en-IN')}</p>
                  <p className="text-xs text-muted-foreground">Revenue</p>
                </div>
              </div>

              {clientOrders.length > 0 && (
                <div>
                  <h3 className="font-heading font-semibold text-sm mb-2">Order History</h3>
                  <div className="space-y-2">
                    {clientOrders.map(o => (
                      <div key={o.id} className="flex items-center justify-between text-sm bg-muted/50 rounded-lg p-2">
                        <div>
                          <span className="font-medium">{o.eventType}</span>
                          <span className="text-muted-foreground ml-2">{format(new Date(o.eventDate), 'MMM d, yyyy')}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-bold">₹{o.totalAmount.toLocaleString('en-IN')}</span>
                          <Badge variant="outline" className="text-[10px]">{o.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {clientQuotes.length > 0 && (
                <div>
                  <h3 className="font-heading font-semibold text-sm mb-2">Quotation History</h3>
                  <div className="space-y-2">
                    {clientQuotes.map(q => (
                      <div key={q.id} className="flex items-center justify-between text-sm bg-muted/50 rounded-lg p-2">
                        <div>
                          <span className="font-medium">{q.eventType}</span>
                          <span className="text-muted-foreground ml-2">{format(new Date(q.eventDate || q.createdAt), 'MMM d, yyyy')}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-bold">₹{q.total.toLocaleString('en-IN')}</span>
                          <Badge variant="outline" className="text-[10px]">{q.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-xs text-muted-foreground">Added {format(new Date(detail.createdAt), 'MMM d, yyyy')}</p>
            </div>
          ) : (
            <div className="section-card text-center text-muted-foreground text-sm py-12">
              Select a client to view details
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Client Dialog */}
      <Dialog open={open} onOpenChange={v => { setOpen(v); if (!v) setEditingId(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle className="font-heading">{editingId ? 'Edit Client' : 'Add Client'}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Name *</Label><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Phone</Label><Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
              <div><Label>Email</Label><Input value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
            </div>
            <div><Label>Notes</Label><Textarea placeholder="Client preferences, dietary requirements, etc." value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
            <Button onClick={handleSave} disabled={!form.name} className="w-full golden-gradient text-primary-foreground border-0">
              {editingId ? 'Update Client' : 'Add Client'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
