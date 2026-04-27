import { useState, useMemo, useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight, GripVertical } from "lucide-react";
import { getOrders, saveOrders, Order } from "@/lib/store";
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addMonths, subMonths, addWeeks, subWeeks, eachDayOfInterval,
  isSameMonth, isSameDay, isToday,
} from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type ViewMode = 'monthly' | 'weekly';

const eventColorMap: Record<string, string> = {
  Wedding: 'bg-primary',
  Corporate: 'bg-success',
  Birthday: 'bg-blue-500',
  Other: 'bg-muted-foreground',
};

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('monthly');
  const [orders, setOrders] = useState(getOrders);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [draggedOrder, setDraggedOrder] = useState<string | null>(null);
  const dragOverRef = useRef<string | null>(null);

  const days = useMemo(() => {
    if (viewMode === 'monthly') {
      const start = startOfWeek(startOfMonth(currentDate));
      const end = endOfWeek(endOfMonth(currentDate));
      return eachDayOfInterval({ start, end });
    } else {
      const start = startOfWeek(currentDate);
      const end = endOfWeek(currentDate);
      return eachDayOfInterval({ start, end });
    }
  }, [currentDate, viewMode]);

  const navigate = useCallback((dir: 1 | -1) => {
    setCurrentDate(d => viewMode === 'monthly'
      ? (dir === 1 ? addMonths(d, 1) : subMonths(d, 1))
      : (dir === 1 ? addWeeks(d, 1) : subWeeks(d, 1))
    );
  }, [viewMode]);

  const getOrdersForDay = useCallback((day: Date) =>
    orders.filter(o => isSameDay(new Date(o.eventDate), day)),
  [orders]);

  function handleDragStart(orderId: string) {
    setDraggedOrder(orderId);
  }

  function handleDragOver(e: React.DragEvent, dayKey: string) {
    e.preventDefault();
    dragOverRef.current = dayKey;
  }

  function handleDrop(e: React.DragEvent, targetDate: Date) {
    e.preventDefault();
    if (!draggedOrder) return;
    const newDate = format(targetDate, 'yyyy-MM-dd');
    const updated = orders.map(o =>
      o.id === draggedOrder ? { ...o, eventDate: newDate } : o
    );
    setOrders(updated);
    saveOrders(updated);
    setDraggedOrder(null);
    dragOverRef.current = null;
  }

  const selectedDayOrders = selectedDay ? getOrdersForDay(selectedDay) : [];

  const headerLabel = viewMode === 'monthly'
    ? format(currentDate, 'MMMM yyyy')
    : `${format(startOfWeek(currentDate), 'MMM d')} – ${format(endOfWeek(currentDate), 'MMM d, yyyy')}`;

  return (
    <div className="space-y-3">
      {/* Header row */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl md:text-3xl font-heading font-bold">Calendar</h1>
        <div className="flex bg-muted rounded-lg p-0.5">
          <button
            onClick={() => setViewMode('monthly')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${viewMode === 'monthly' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}
          >Monthly</button>
          <button
            onClick={() => setViewMode('weekly')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${viewMode === 'weekly' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}
          >Weekly</button>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between gap-1">
        <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg border border-border hover:bg-accent flex-shrink-0">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="font-heading font-semibold text-center text-sm truncate">{headerLabel}</span>
        <button onClick={() => navigate(1)} className="p-1.5 rounded-lg border border-border hover:bg-accent flex-shrink-0">
          <ChevronRight className="h-4 w-4" />
        </button>
        <Button variant="outline" size="sm" className="text-[11px] h-7 px-2 flex-shrink-0" onClick={() => setCurrentDate(new Date())}>Today</Button>
      </div>

      {/* Calendar Grid - fully responsive, no horizontal scroll */}
      <div className="section-card p-1.5 md:p-3">
        <div className="grid grid-cols-7">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <div key={i} className="p-1 text-center text-[10px] md:text-xs font-bold text-muted-foreground uppercase">
              <span className="hidden md:inline">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]}</span>
              <span className="md:hidden">{d}</span>
            </div>
          ))}
          {days.map(day => {
            const dayOrders = getOrdersForDay(day);
            const today_ = isToday(day);
            const sameMonth = viewMode === 'weekly' || isSameMonth(day, currentDate);
            const dayKey = day.toISOString();
            const isWeekly = viewMode === 'weekly';
            const busyDay = dayOrders.length >= 2;

            return (
              <div
                key={dayKey}
                onClick={() => setSelectedDay(day)}
                onDragOver={e => handleDragOver(e, dayKey)}
                onDrop={e => handleDrop(e, day)}
                className={`
                  ${isWeekly ? 'min-h-[100px] md:min-h-[160px]' : 'min-h-[48px] md:min-h-[80px]'}
                  p-1 border border-border/40 rounded-md m-[1px] cursor-pointer transition-colors hover:bg-accent/30
                  ${!sameMonth ? 'opacity-30' : ''}
                  ${today_ ? 'ring-2 ring-primary bg-primary/5' : ''}
                  ${busyDay && !today_ ? 'bg-primary/5' : ''}
                `}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] md:text-sm font-medium ${today_ ? 'text-primary font-bold' : ''}`}>
                    {format(day, 'd')}
                  </span>
                  {dayOrders.length > 0 && (
                    <span className="text-[8px] md:text-[9px] bg-primary/15 text-primary rounded-full w-4 h-4 md:w-auto md:h-auto md:px-1.5 flex items-center justify-center font-bold">
                      {dayOrders.length}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 space-y-0.5">
                  {dayOrders.slice(0, isWeekly ? 4 : 1).map(o => (
                    <div
                      key={o.id}
                      draggable
                      onDragStart={(e) => { e.stopPropagation(); handleDragStart(o.id); }}
                      className={`text-[8px] md:text-[9px] px-1 py-px rounded text-primary-foreground truncate flex items-center gap-0.5 cursor-grab active:cursor-grabbing ${eventColorMap[o.eventType]}`}
                    >
                      <GripVertical className="h-2 w-2 opacity-50 flex-shrink-0 hidden md:block" />
                      <span className="truncate">
                        {isWeekly ? `${o.clientName} - ${o.eventType}` : o.clientName.split(' ')[0]}
                      </span>
                    </div>
                  ))}
                  {dayOrders.length > (isWeekly ? 4 : 1) && (
                    <span className="text-[7px] md:text-[8px] text-muted-foreground">+{dayOrders.length - (isWeekly ? 4 : 1)}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2 text-[10px] md:text-xs">
        {Object.entries(eventColorMap).map(([type, color]) => (
          <div key={type} className="flex items-center gap-1">
            <div className={`w-2.5 h-2.5 rounded ${color}`} />
            <span className="text-muted-foreground">{type}</span>
          </div>
        ))}
        <span className="text-muted-foreground hidden md:inline ml-2">• Drag events to reschedule</span>
      </div>

      {/* Day Detail Modal */}
      <Dialog open={!!selectedDay} onOpenChange={v => { if (!v) setSelectedDay(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">
              {selectedDay && format(selectedDay, 'EEEE, MMMM d, yyyy')}
            </DialogTitle>
          </DialogHeader>
          {selectedDayOrders.length > 0 ? (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto">
              {selectedDayOrders.map(o => (
                <div key={o.id} className="bg-muted rounded-lg p-3 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${eventColorMap[o.eventType]}`} />
                    <span className="font-heading font-bold">{o.clientName}</span>
                    <Badge variant="outline" className="text-[10px]">{o.eventType}</Badge>
                    <Badge variant="outline" className="text-[10px]">{o.status}</Badge>
                  </div>
                  <div className="text-sm text-muted-foreground space-y-0.5 pl-4">
                    {o.eventTime && <p>⏰ {o.eventTime}</p>}
                    <p>👥 {o.guests} guests</p>
                    {o.venue && <p>📍 {o.venue}</p>}
                    {o.menuItems && <p>🍽️ {o.menuItems}</p>}
                    <p className="font-heading font-bold text-foreground">₹{o.totalAmount.toLocaleString('en-IN')}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm text-center py-6">No events on this date</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
