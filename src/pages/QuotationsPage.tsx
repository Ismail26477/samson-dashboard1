import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Download, Share2, ArrowRightCircle } from "lucide-react";
import { getQuotations, saveQuotations, getOrders, saveOrders, getSettings, genId, Quotation, QuoteItem, QuoteStatus, EventType, Order } from "@/lib/store";
import { downloadQuotationPDF } from "@/lib/quotation-pdf";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { toast } from "sonner";

export default function QuotationsPage() {
  const [quotations, setQuotations] = useState(getQuotations);
  const [open, setOpen] = useState(false);
  const settings = getSettings();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    clientName: '', email: '', phone: '', eventType: 'Wedding' as EventType, eventDate: '', guests: '',
  });
  const [items, setItems] = useState<QuoteItem[]>([{ name: '', quantity: 1, pricePerPlate: 0 }]);

  const subtotal = items.reduce((s, i) => s + i.quantity * i.pricePerPlate, 0);
  const gst = settings.enableGST ? subtotal * (settings.gstPercentage / 100) : 0;
  const total = subtotal + gst;

  function addItem() {
    setItems([...items, { name: '', quantity: 1, pricePerPlate: 0 }]);
  }

  function updateItem(idx: number, field: keyof QuoteItem, value: string | number) {
    setItems(items.map((it, i) => i === idx ? { ...it, [field]: value } : it));
  }

  function handleCreate() {
    const q: Quotation = {
      id: genId(), ...form, guests: parseInt(form.guests) || 0,
      items, subtotal, gst, total, status: 'Draft', createdAt: new Date().toISOString().slice(0, 10),
    };
    const updated = [q, ...quotations];
    setQuotations(updated);
    saveQuotations(updated);
    setOpen(false);
    setForm({ clientName: '', email: '', phone: '', eventType: 'Wedding', eventDate: '', guests: '' });
    setItems([{ name: '', quantity: 1, pricePerPlate: 0 }]);
    toast.success('Quotation created!');
  }

  function updateStatus(id: string, status: QuoteStatus) {
    const updated = quotations.map(q => q.id === id ? { ...q, status } : q);
    setQuotations(updated);
    saveQuotations(updated);
  }

  function convertToOrder(q: Quotation) {
    const orders = getOrders();
    const newOrder: Order = {
      id: genId(),
      clientName: q.clientName,
      phone: q.phone,
      email: q.email,
      eventType: q.eventType,
      eventDate: q.eventDate,
      eventTime: '',
      guests: q.guests,
      menuItems: q.items.map(i => i.name).filter(Boolean).join(', '),
      venue: '',
      notes: '',
      totalAmount: Math.round(q.total),
      status: 'Confirmed',
      paymentStatus: 'Pending',
      createdAt: new Date().toISOString().slice(0, 10),
      fromQuotationId: q.id,
    };
    saveOrders([newOrder, ...orders]);

    const updated = quotations.map(qu => qu.id === q.id ? { ...qu, status: 'Accepted' as QuoteStatus } : qu);
    setQuotations(updated);
    saveQuotations(updated);

    toast.success('Converted to order!');
    navigate('/orders');
  }

  function sendWhatsApp(q: Quotation) {
    const msg = settings.whatsappTemplate
      .replace('{clientName}', q.clientName)
      .replace('{eventType}', q.eventType)
      .replace('{eventDate}', q.eventDate)
      .replace('{total}', q.total.toLocaleString('en-IN'));
    window.open(`https://wa.me/${q.phone}?text=${encodeURIComponent(msg)}`);
  }

  const statusColors: Record<string, string> = {
    Draft: 'bg-muted text-muted-foreground',
    Sent: 'golden-gradient text-primary-foreground',
    Accepted: 'bg-success text-success-foreground',
    Rejected: 'bg-destructive text-destructive-foreground',
  };

  return (
    <div className="space-y-4 max-w-4xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-heading font-bold">Quotations</h1>
        <Button onClick={() => setOpen(true)} className="mt-2 golden-gradient text-primary-foreground border-0">
          <Plus className="h-4 w-4 mr-2" /> New Quote
        </Button>
      </div>

      <div className="space-y-3">
        {quotations.map(q => (
          <div key={q.id} className="section-card">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-heading font-bold">{q.clientName}</span>
              <Badge variant="outline">{q.eventType}</Badge>
              <Badge className={statusColors[q.status]}>{q.status}</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {format(new Date(q.eventDate || q.createdAt), 'MMM d, yyyy')} • {q.guests} guests • {q.items.length} items
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="font-heading font-bold text-lg">₹{q.total.toLocaleString('en-IN')}</span>
              <Select value={q.status} onValueChange={(v) => updateStatus(q.id, v as QuoteStatus)}>
                <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="Sent">Sent</SelectItem>
                  <SelectItem value="Accepted">Accepted</SelectItem>
                  <SelectItem value="Rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={() => downloadQuotationPDF(q)}>
                <Download className="h-3 w-3 mr-1" /> PDF
              </Button>
              <Button variant="outline" size="sm" onClick={() => sendWhatsApp(q)}>
                <Share2 className="h-3 w-3 mr-1" /> WhatsApp
              </Button>
              {q.status !== 'Rejected' && (
                <Button size="sm" onClick={() => convertToOrder(q)} className="golden-gradient text-primary-foreground border-0">
                  <ArrowRightCircle className="h-3 w-3 mr-1" /> Convert to Order
                </Button>
              )}
            </div>
          </div>
        ))}
        {quotations.length === 0 && <p className="text-muted-foreground text-sm">No quotations yet</p>}
      </div>

      {/* Create Quote Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-heading">Create Quotation</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Client Name *</Label><Input value={form.clientName} onChange={e => setForm({...form, clientName: e.target.value})} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Email</Label><Input value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
              <div><Label>Phone</Label><Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
            </div>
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
              <div><Label>Event Date *</Label><Input type="date" value={form.eventDate} onChange={e => setForm({...form, eventDate: e.target.value})} /></div>
            </div>
            <div><Label>Guests</Label><Input type="number" value={form.guests} onChange={e => setForm({...form, guests: e.target.value})} /></div>

            <div>
              <Label className="font-semibold">Menu Items</Label>
              {items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-3 gap-2 mt-2">
                  <Input placeholder="Item name" value={item.name} onChange={e => updateItem(idx, 'name', e.target.value)} />
                  <Input type="number" placeholder="Qty" value={item.quantity} onChange={e => updateItem(idx, 'quantity', parseInt(e.target.value) || 0)} />
                  <Input type="number" placeholder="₹/plate" value={item.pricePerPlate || ''} onChange={e => updateItem(idx, 'pricePerPlate', parseInt(e.target.value) || 0)} />
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={addItem} className="mt-2">+ Add Item</Button>
            </div>

            <div className="bg-muted rounded-lg p-4 space-y-1 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
              {settings.enableGST && <div className="flex justify-between"><span>GST ({settings.gstPercentage}%)</span><span>₹{Math.round(gst).toLocaleString('en-IN')}</span></div>}
              <div className="flex justify-between font-bold text-base border-t border-border pt-1 mt-1">
                <span>Total</span><span>₹{Math.round(total).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <Button onClick={handleCreate} disabled={!form.clientName || !form.eventDate} className="w-full golden-gradient text-primary-foreground border-0">
              Create Quotation
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
