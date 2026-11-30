import { useId, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './FullscreenCalendar.css';

export interface CalendarEventItem {
  id: string | number;
  date: string; // YYYY-MM-DD
  title: string;
  subtitle?: string;
  status?: string;
}
interface FullscreenCalendarProps {
  events?: CalendarEventItem[];
  onSelectEvent?: (event: CalendarEventItem) => void;
  title?: string;
  locale?: string;
}
export default function FullscreenCalendar({ events = [], onSelectEvent, title, locale }: FullscreenCalendarProps) {
  const heading = useId();
  const language = locale || (typeof document === 'undefined' ? 'en' : document.documentElement.lang) || 'en';
  const dari = language.startsWith('fa');
  // The grid follows Gregorian API dates, including when its labels are Dari.
  const options = { calendar: 'gregory', numberingSystem: 'latn' } as const;
  const number = new Intl.NumberFormat(language, { numberingSystem: 'latn' });
  const today = new Date();
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = new Intl.DateTimeFormat(language, { ...options, month: 'long', year: 'numeric' }).format(cursor);
  const fullDate = (day: number) => new Intl.DateTimeFormat(language, { ...options, dateStyle: 'full' }).format(new Date(year, month, day));
  const weekdays = Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat(language, { ...options, weekday: 'short' }).format(new Date(2026, 10, 1 + index)));
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEventItem[]>();
    for (const event of events) {
      const key = event.date.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), event]);
    }
    return map;
  }, [events]);
  const cells = useMemo(() => {
    const start = new Date(year, month, 1).getDay();
    const count = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: Math.ceil((start + count) / 7) * 7 }, (_, index) => {
      const day = index - start + 1;
      return day < 1 || day > count ? null : { day, iso: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` };
    });
  }, [year, month]);
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return <section className="admin-calendar" aria-labelledby={heading} dir={dari ? 'rtl' : 'ltr'}>
    <header className="admin-calendar-header"><h2 id={heading}>{title || (dari ? 'تقویم بازدیدها' : 'Appointment schedule')}</h2>
      <div className="admin-calendar-navigation">
        <button type="button" aria-label={dari ? 'ماه قبل' : 'Previous month'} onClick={() => setCursor(new Date(year, month - 1, 1))}><ChevronLeft className="admin-calendar-directional" size={18} aria-hidden="true" /></button>
        <span className="admin-calendar-month" aria-live="polite" aria-atomic="true">{monthLabel}</span>
        <button type="button" aria-label={dari ? 'ماه بعد' : 'Next month'} onClick={() => setCursor(new Date(year, month + 1, 1))}><ChevronRight className="admin-calendar-directional" size={18} aria-hidden="true" /></button>
      </div>
    </header>
    <div className="admin-calendar-grid admin-calendar-weekdays" aria-hidden="true">{weekdays.map((day, index) => <div key={index}>{day}</div>)}</div>
    <div className="admin-calendar-grid admin-calendar-days">{cells.map((cell, index) => {
      if (!cell) return <div key={`empty-${index}`} className="admin-calendar-blank" aria-hidden="true" />;
      const records = eventsByDate.get(cell.iso) ?? [];
      const isToday = cell.iso === todayIso;
      return <div key={cell.iso} className={`admin-calendar-day${isToday ? ' admin-calendar-today' : ''}`}>
        <time dateTime={cell.iso} aria-label={fullDate(cell.day)} aria-current={isToday ? 'date' : undefined}>{number.format(cell.day)}</time>
        {records.length > 0 && <ul className="admin-calendar-events" aria-label={fullDate(cell.day)}>{records.map(event => <li key={event.id}>{onSelectEvent
          ? <button type="button" onClick={() => onSelectEvent(event)} title={event.subtitle ? `${event.title} — ${event.subtitle}` : event.title} aria-label={`${fullDate(cell.day)}: ${event.title}${event.subtitle ? ` — ${event.subtitle}` : ''}`}><bdi>{event.title}</bdi></button>
          : <span title={event.subtitle}><bdi>{event.title}</bdi></span>}</li>)}</ul>}
      </div>;
    })}</div>
  </section>;
}
