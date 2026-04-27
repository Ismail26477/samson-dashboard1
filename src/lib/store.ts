export type EventType = 'Wedding' | 'Birthday' | 'Corporate' | 'Other';
export type OrderStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
export type PaymentStatus = 'Pending' | 'Paid' | 'Partial';
export type QuoteStatus = 'Draft' | 'Sent' | 'Accepted' | 'Rejected';
export type StaffRole = 'Chef' | 'Helper' | 'Server';
export type PaymentType = 'Daily Wage' | 'Monthly Salary';
export type InvoiceStatus = 'Unpaid' | 'Paid' | 'Partial';

export interface Order {
  id: string;
  clientName: string;
  phone: string;
  email: string;
  eventType: EventType;
  eventDate: string;
  eventTime: string;
  guests: number;
  menuItems: string;
  venue: string;
  notes: string;
  totalAmount: number;
  status: OrderStatus;
  cancelReason?: string;
  fromQuotationId?: string;
  assignedStaff?: string[]; // staff IDs
  paymentStatus: PaymentStatus;
  createdAt: string;
}

export interface QuoteItem {
  name: string;
  quantity: number;
  pricePerPlate: number;
}

export interface Quotation {
  id: string;
  clientName: string;
  email: string;
  phone: string;
  eventType: EventType;
  eventDate: string;
  guests: number;
  items: QuoteItem[];
  subtotal: number;
  gst: number;
  total: number;
  status: QuoteStatus;
  createdAt: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  orderId: string;
  clientName: string;
  email: string;
  phone: string;
  eventType: EventType;
  eventDate: string;
  guests: number;
  items: { description: string; amount: number }[];
  subtotal: number;
  gst: number;
  total: number;
  amountPaid: number;
  status: InvoiceStatus;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRole;
  phone: string;
  paymentType: PaymentType;
  dailyWage: number;
  monthlySalary: number;
  daysWorked: number;
  totalPayable: number;
  paymentStatus: PaymentStatus;
}

export interface Notification {
  id: string;
  message: string;
  type: 'order' | 'quote' | 'reminder' | 'payment';
  read: boolean;
  createdAt: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
  createdAt: string;
}

export interface Settings {
  businessName: string;
  email: string;
  phone: string;
  enableGST: boolean;
  gstPercentage: number;
  whatsappTemplate: string;
  logoUrl: string;
}

const STORAGE_KEYS = {
  orders: 'sk_orders',
  quotations: 'sk_quotations',
  staff: 'sk_staff',
  notifications: 'sk_notifications',
  settings: 'sk_settings',
  clients: 'sk_clients',
  invoices: 'sk_invoices',
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

function save<T>(key: string, data: T) {
  localStorage.setItem(key, JSON.stringify(data));
}

const defaultSettings: Settings = {
  businessName: 'Samson Kitchen',
  email: 'admin@samsonkitchen.com',
  phone: '',
  enableGST: true,
  gstPercentage: 18,
  whatsappTemplate: 'Hello {clientName}, your quotation for {eventType} on {eventDate} is ready. Total: ₹{total}',
  logoUrl: '/images/samson-logo.png',
};

const sampleOrders: Order[] = [
  {
    id: '1', clientName: 'Priya Sharma', phone: '9876543210', email: 'priya@email.com',
    eventType: 'Wedding', eventDate: '2026-04-05', eventTime: '18:00', guests: 250,
    menuItems: 'Biryani, Paneer, Dessert', venue: 'Royal Palace Banquet Hall',
    notes: '', totalAmount: 125000, status: 'Confirmed', paymentStatus: 'Pending', createdAt: '2026-03-20',
  },
  {
    id: '2', clientName: 'Raj Patel', phone: '9876543211', email: 'raj@email.com',
    eventType: 'Corporate', eventDate: '2026-03-30', eventTime: '12:00', guests: 80,
    menuItems: 'Lunch Buffet, Snacks', venue: 'Tech Park Conference Room',
    notes: '', totalAmount: 48000, status: 'Confirmed', paymentStatus: 'Paid', createdAt: '2026-03-15',
  },
  {
    id: '3', clientName: 'Meena Gupta', phone: '9876543212', email: 'meena@email.com',
    eventType: 'Birthday', eventDate: '2026-04-02', eventTime: '19:00', guests: 50,
    menuItems: 'Cake, Starters, Main Course', venue: 'Garden View Resort',
    notes: '', totalAmount: 25000, status: 'Pending', paymentStatus: 'Pending', createdAt: '2026-03-22',
  },
];

const sampleStaff: StaffMember[] = [
  { id: '1', name: 'Ravi Kumar', role: 'Chef', phone: '9876543220', paymentType: 'Monthly Salary', dailyWage: 0, monthlySalary: 35000, daysWorked: 22, totalPayable: 35000, paymentStatus: 'Paid' },
  { id: '2', name: 'Anita Devi', role: 'Helper', phone: '9876543221', paymentType: 'Daily Wage', dailyWage: 800, monthlySalary: 0, daysWorked: 18, totalPayable: 14400, paymentStatus: 'Pending' },
  { id: '3', name: 'Suresh M', role: 'Server', phone: '9876543222', paymentType: 'Daily Wage', dailyWage: 900, monthlySalary: 0, daysWorked: 15, totalPayable: 13500, paymentStatus: 'Pending' },
];

const sampleNotifications: Notification[] = [
  { id: '1', message: "Raj Patel's Corporate event is tomorrow", type: 'reminder', read: false, createdAt: '2026-03-27' },
  { id: '2', message: 'New order from Priya Sharma confirmed', type: 'order', read: false, createdAt: '2026-03-26' },
];

export function getOrders(): Order[] { return load(STORAGE_KEYS.orders, sampleOrders); }
export function saveOrders(o: Order[]) { save(STORAGE_KEYS.orders, o); }
export function getQuotations(): Quotation[] { return load(STORAGE_KEYS.quotations, []); }
export function saveQuotations(q: Quotation[]) { save(STORAGE_KEYS.quotations, q); }
export function getStaff(): StaffMember[] { return load(STORAGE_KEYS.staff, sampleStaff); }
export function saveStaff(s: StaffMember[]) { save(STORAGE_KEYS.staff, s); }
export function getNotifications(): Notification[] { return load(STORAGE_KEYS.notifications, sampleNotifications); }
export function saveNotifications(n: Notification[]) { save(STORAGE_KEYS.notifications, n); }
export function getSettings(): Settings { return load(STORAGE_KEYS.settings, defaultSettings); }
export function saveSettings(s: Settings) { save(STORAGE_KEYS.settings, s); }
export function getClients(): Client[] { return load(STORAGE_KEYS.clients, []); }
export function saveClients(c: Client[]) { save(STORAGE_KEYS.clients, c); }
export function getInvoices(): Invoice[] { return load(STORAGE_KEYS.invoices, []); }
export function saveInvoices(i: Invoice[]) { save(STORAGE_KEYS.invoices, i); }

export function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

export function getNextInvoiceNumber(): string {
  const invoices = getInvoices();
  const num = invoices.length + 1;
  return `INV-${String(num).padStart(4, '0')}`;
}

export function exportAllData(): string {
  const data = {
    orders: getOrders(),
    quotations: getQuotations(),
    staff: getStaff(),
    clients: getClients(),
    invoices: getInvoices(),
    notifications: getNotifications(),
    settings: getSettings(),
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
}

export function importAllData(jsonString: string): boolean {
  try {
    const data = JSON.parse(jsonString);
    if (data.orders) saveOrders(data.orders);
    if (data.quotations) saveQuotations(data.quotations);
    if (data.staff) saveStaff(data.staff);
    if (data.clients) saveClients(data.clients);
    if (data.invoices) saveInvoices(data.invoices);
    if (data.notifications) saveNotifications(data.notifications);
    if (data.settings) saveSettings(data.settings);
    return true;
  } catch { return false; }
}
