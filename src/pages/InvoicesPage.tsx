import { useState } from "react";
import { Plus, Download, FileText } from "lucide-react";
import { getInvoices, saveInvoices, getOrders, getSettings, genId, getNextInvoiceNumber, Invoice, Order } from "@/lib/store";
import { downloadInvoicePDF } from "@/lib/quotation-pdf";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { toast } from "sonner";

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState(getInvoices);
  const [open, setOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [items, setItems] = useState<{ description: string; amount: number }[]>([{ description: '', amount: 0 }]);
  const orders = getOrders().filter(o => o.status !== 'Cancelled');
  const settings = getSettings();

  const selectedOrder = orders.find(o => o.id === selectedOrderId);

  function populateFromOrder(orderId: string) {
    setSelectedOrderId(orderId);
    const order = orders.find(o => o.id === orderId);
    if (order) {
      const menuItems = order.menuItems.split(',').map(s => s.trim()).filter(Boolean);
      const perItem = menuItems.length > 0 ? Math.round(order.totalAmount / menuItems.length) : order.totalAmount;
      setItems(
        menuItems.length > 0
          ? menuItems.map(m => ({ description: m, amount: perItem }))
          : [{ description: 'Catering Service', amount: order.totalAmount }]
      );
    }
  }

  function addItem() {
    setItems([...items, { description: '', amount: 0 }]);
  }

  const subtotal = items.reduce((s, i) => s + i.amount, 0);
  const gst = settings.enableGST ? subtotal * (settings.gstPercentage / 100) : 0;
  const total = subtotal + gst;

  function handleCreate() {
    if (!selectedOrder) return;
    const inv: Invoice = {
      id: genId(),
      invoiceNumber: getNextInvoiceNumber(),
      orderId: selectedOrder.id,
      clientName: selectedOrder.clientName,
      email: selectedOrder.email,
      phone: selectedOrder.phone,
      eventType: selectedOrder.eventType,
      eventDate: selectedOrder.eventDate,
      guests: selectedOrder.guests,
      items, subtotal, gst, total,
      amountPaid: 0,
      status: 'Unpaid',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const updated = [inv, ...invoices];
    setInvoices(updated);
    saveInvoices(updated);
    setOpen(false);
    setSelectedOrderId('');
    setItems([{ description: '', amount: 0 }]);
    toast.success('Invoice created!');
  }

  function updateStatus(id: string, status: Invoice['status']) {
    const updated = invoices.map(i => i.id === id ? {
      ...i,
      status,
      amountPaid: status === 'Paid' ? i.total : status === 'Unpaid' ? 0 : i.amountPaid,
    } : i);
    setInvoices(updated);
    saveInvoices(updated);
  }

  const statusColors: Record<string, string> = {
    Unpaid: 'bg-destructive text-destructive-foreground',
    Paid: 'bg-success text-success-foreground',
    Partial: 'golden-gradient text-primary-foreground',
  };

  return (
    <div className="space-y-4 max-w-4xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-heading font-bold">Invoices</h1>
        <Button onClick={() => setOpen(true)} className="mt-2 golden-gradient text-primary-foreground border-0">
          <Plus className="h-4 w-4 mr-2" /> Create Invoice
        </Button>
      </div>

      <div className="space-y-3">
        {invoices.map(inv => (
          <div key={inv.id} className="section-card">
            <div className="flex flex-wrap items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <span className="font-heading font-bold">{inv.invoiceNumber}</span>
              <span className="text-muted-foreground">•</span>
              <span className="font-medium">{inv.clientName}</span>
              <Badge variant="outline">{inv.eventType}</Badge>
              <Badge className={statusColors[inv.status]}>{inv.status}</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {format(new Date(inv.eventDate), 'MMM d, yyyy')} • {inv.guests} guests • {inv.items.length} items
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="font-heading font-bold text-lg">₹{Math.round(inv.total).toLocaleString('en-IN')}</span>
              <Select value={inv.status} onValueChange={v => updateStatus(inv.id, v as Invoice['status'])}>
                <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unpaid">Unpaid</SelectItem>
                  <SelectItem value="Partial">Partial</SelectItem>
                  <SelectItem value="Paid">Paid</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={() => downloadInvoicePDF(inv)}>
                <Download className="h-3 w-3 mr-1" /> PDF
              </Button>
            </div>
          </div>
        ))}
        {invoices.length === 0 && <p className="text-muted-foreground text-sm">No invoices yet. Create one from an order.</p>}
      </div>

      {/* Create Invoice Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-heading">Create Invoice</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Select Order *</Label>
              <Select value={selectedOrderId} onValueChange={populateFromOrder}>
                <SelectTrigger><SelectValue placeholder="Choose an order..." /></SelectTrigger>
                <SelectContent>
                  {orders.map(o => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.clientName} - {o.eventType} ({format(new Date(o.eventDate), 'MMM d')})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedOrder && (
              <>
                <div className="bg-muted rounded-lg p-3 text-sm">
                  <p className="font-semibold">{selectedOrder.clientName}</p>
                  <p className="text-muted-foreground">{selectedOrder.eventType} • {selectedOrder.venue} • {selectedOrder.guests} guests</p>
                </div>

                <div>
                  <Label className="font-semibold">Invoice Items</Label>
                  {items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-3 gap-2 mt-2">
                      <Input className="col-span-2" placeholder="Description" value={item.description}
                        onChange={e => setItems(items.map((it, i) => i === idx ? { ...it, description: e.target.value } : it))} />
                      <Input type="number" placeholder="₹" value={item.amount || ''}
                        onChange={e => setItems(items.map((it, i) => i === idx ? { ...it, amount: parseInt(e.target.value) || 0 } : it))} />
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

                <Button onClick={handleCreate} className="w-full golden-gradient text-primary-foreground border-0">
                  Create Invoice
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
