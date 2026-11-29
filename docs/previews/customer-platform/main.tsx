import React, { useEffect, useRef, useState } from 'react';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { Search, SlidersHorizontal, Home, Heart, LayoutDashboard, UserRound, MapPin, BedDouble, Bath, Maximize, Building2, ArrowRight, Bell, X, Check, Globe, ShieldCheck, Plus } from 'lucide-react';
import logo from '../../../public/logo.png';
import villa from '../../../src/assets/images/stitch_villa_exterior.jpg';
import apartment from '../../../src/assets/images/stitch_apartment_interior.jpg';
import panorama from '../../../src/assets/images/stitch_hero_kabul_panorama.jpg';

type Direction = 'Explore' | 'Welcome' | 'Marketplace';
const homes = [
  { id: 'sample-villa', title: 'A home with room to grow', da: 'خانه‌ای برای زندگی آرام', place: 'Wazir Akbar Khan, Kabul', placeDa: 'وزیر اکبرخان، کابل', price: '$245,000', deal: 'Buy', beds: 4, baths: 3, area: 240, image: villa, category: 'House', categoryDa: 'خانه' },
  { id: 'sample-apartment', title: 'Your own corner of the city', da: 'گوشه‌ای از شهر برای شما', place: 'Shahr-e Naw, Kabul', placeDa: 'شهرنو، کابل', price: '$650 / month', deal: 'Rent', beds: 3, baths: 2, area: 165, image: apartment, category: 'Apartment', categoryDa: 'اپارتمان' },
  { id: 'sample-family', title: 'Space for your next chapter', da: 'فضایی برای فصل تازه زندگی', place: 'Taimani, Kabul', placeDa: 'تایمنی، کابل', price: '$138,000', deal: 'Buy', beds: 3, baths: 2, area: 185, image: panorama, category: 'Apartment', categoryDa: 'اپارتمان' },
];

function Preview({ direction }: { direction: Direction }) {
  const [fa, setFa] = useState(false);
  const [deal, setDeal] = useState('All');
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState<string[]>([]);
  const [view, setView] = useState('Home');
  const [dialog, setDialog] = useState<string | null>(null);
  const [filters, setFilters] = useState(false);
  const [category, setCategory] = useState('All');
  const surface = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!dialog) return;
    const modal = surface.current?.querySelector<HTMLElement>('[role="dialog"]');
    if (!modal) return;
    const background = surface.current?.querySelectorAll<HTMLElement>('.ap-header, .ap-body, .ap-mobile-nav');
    background?.forEach(el => { el.inert = true; });
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setDialog(null); return; }
      if (event.key !== 'Tab') return;
      const controls = Array.from(modal.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled])'));
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', trapFocus);
    return () => { background?.forEach(el => { el.inert = false; }); document.removeEventListener('keydown', trapFocus); lastFocus.current?.focus(); };
  }, [dialog]);
  const reduce = useReducedMotion();
  const tr = (en: string, da: string) => fa ? da : en;
  const nav = [
    { name: 'Home', da: 'خانه', icon: Home },
    { name: 'Search', da: 'جستجو', icon: Search },
    { name: 'Saved', da: 'ذخیره', icon: Heart },
    { name: 'Dashboard', da: 'داشبورد', icon: LayoutDashboard },
    { name: 'Profile', da: 'پروفایل', icon: UserRound },
  ];
  const results = homes.filter(p =>
    (deal === 'All' || p.deal === deal) &&
    (category === 'All' || p.category === category) &&
    (view !== 'Saved' || saved.includes(p.id)) &&
    `${p.title} ${p.place} ${p.placeDa} ${p.da} ${p.category}`.toLowerCase().includes(query.toLowerCase())
  );
  const onNav = (name: string) => {
    if (name === 'Dashboard' || name === 'Profile') { setDialog('account'); return; }
    setView(name);
    if (name === 'Search') setTimeout(() => document.getElementById(`${direction}-query`)?.focus(), 0);
  };
  const navigate = <nav className="ap-nav" aria-label={tr('Main navigation', 'ناوبری اصلی')}>{nav.map(n => <button type="button" className={view === n.name ? 'active' : ''} aria-current={view === n.name ? 'page' : undefined} onClick={() => onNav(n.name)} key={n.name}><n.icon size={19} /><span>{tr(n.name, n.da)}</span></button>)}</nav>;
  const search = <form className="ap-search" onSubmit={e => { e.preventDefault(); setView('Search'); }}>
    <Search size={21} aria-hidden="true" /><label className="ap-sr" htmlFor={`${direction}-query`}>{tr('Search district, city, or type', 'جستجوی ناحیه، شهر یا نوع ملکیت')}</label>
    <input id={`${direction}-query`} value={query} onChange={e => setQuery(e.target.value)} placeholder={tr('Search district, city, or type…', 'جستجوی ناحیه، شهر یا نوع ملکیت…')} />
    <button type="button" className="ap-filter" aria-label={tr('Open filters', 'باز کردن فلترها')} aria-expanded={filters} onClick={() => setFilters(!filters)}><SlidersHorizontal size={19} /></button>
    <button className="ap-search-submit" type="submit">{tr('Search', 'جستجو')}</button>
  </form>;
  const filtersPanel = filters && <div className="ap-filters"><label>{tr('Property type', 'نوع ملکیت')}<select value={category} onChange={e => setCategory(e.target.value)}><option value="All">{tr('All types', 'همه انواع')}</option><option value="House">{tr('House', 'خانه')}</option><option value="Apartment">{tr('Apartment', 'اپارتمان')}</option></select></label><button type="button" onClick={() => { setCategory('All'); setDeal('All'); setQuery(''); }}>{tr('Clear filters', 'پاک کردن فلترها')}</button></div>;
  const pills = <div className="ap-deal" aria-label={tr('Listing type', 'نوع اعلان')}>{['All', 'Buy', 'Rent'].map(d => <button type="button" key={d} aria-pressed={deal === d} className={deal === d ? 'selected' : ''} onClick={() => setDeal(d)}>{tr(d === 'All' ? 'All properties' : d, d === 'All' ? 'همه ملکیت‌ها' : d === 'Buy' ? 'خرید' : 'کرایه')}</button>)}</div>;
  const accountPanel = <aside className="ap-owner"><span className="ap-icon"><Building2 size={23} /></span><h3>{tr('Your property. Your next step.', 'ملکیت شما، گام بعدی شما.')}</h3><p>{tr('Create an individual or agency account to manage your listings and inquiries.', 'برای مدیریت اعلانات و درخواست‌ها، حساب شخصی یا رهنمای معاملات بسازید.')}</p><button type="button" className="ap-primary ap-green" onClick={() => setDialog('account')}><Plus size={17}/>{tr('List your property', 'ثبت ملکیت شما')}</button><div className="ap-owner-foot"><ShieldCheck size={16}/>{tr('Agency document review', 'بررسی اسناد رهنمای معاملات')}</div></aside>;

  return <MotionConfig reducedMotion="user"><div ref={surface} onFocusCapture={event => { if (!dialog) lastFocus.current = event.target; }} className={`customer-preview ap-${direction.toLowerCase()}`} dir={fa ? 'rtl' : 'ltr'} lang={fa ? 'fa-AF' : 'en'}>
    <a className="ap-skip" href={`#${direction}-properties`}>{tr('Skip to properties', 'رفتن به ملکیت‌ها')}</a>
    <header className="ap-header"><a className="ap-brand" href="#" onClick={e => {e.preventDefault(); setView('Home');}} aria-label="Attaie Properties home"><img src={logo} alt="Attaie Properties"/><span>Attaie<span>Properties</span></span></a>{direction !== 'Marketplace' && navigate}<div className="ap-header-actions"><button type="button" className="ap-lang" onClick={() => setFa(!fa)}><Globe size={16}/>{fa ? 'English' : 'دری'}</button><button type="button" className="ap-bell" aria-label={tr('Notifications', 'اعلان‌ها')} onClick={() => setDialog('notifications')}><Bell size={19}/></button><button type="button" className="ap-primary" onClick={() => setDialog('account')}>{tr('Sign in', 'ورود')}</button></div></header>
    <div className="ap-body">{direction === 'Marketplace' && <aside className="ap-sidebar">{navigate}<div className="ap-sidebar-note"><ShieldCheck size={21}/><p>{tr('One account for your property journey.', 'یک حساب برای تمام کارهای ملکیت شما.')}</p></div></aside>}
    <main className="ap-main">
      {direction === 'Welcome' && view !== 'Saved' ? <section className="ap-welcome"><div className="ap-welcome-story"><img className="ap-panorama" src={panorama} alt=""/><div className="ap-welcome-shade"/><div className="ap-welcome-copy"><span className="ap-welcome-label">{tr('At home in Afghanistan', 'خانه شما در افغانستان')}</span><h1>{tr('Find a place for your next chapter.', 'جایی برای فصل تازه زندگی پیدا کنید.')}</h1><p>{tr('Explore homes. Save your favorites. Take the next step with Attaie Properties.', 'خانه‌ها را ببینید، ملکیت‌های دلخواه را ذخیره کنید و با عطایی گام بعدی را بردارید.')}</p><div className="ap-welcome-sign"><span/>{tr('A familiar experience, wherever you are.', 'تجربه‌ای آشنا، هر جا که باشید.')}</div></div></div><div className="ap-welcome-search"><span className="ap-icon"><Home size={24}/></span><h2>{tr('Where would you like to live?', 'کجا می‌خواهید زندگی کنید؟')}</h2><p>{tr('Start with a neighborhood. Find what feels right.', 'از یک محل شروع کنید و ملکیت مناسب را پیدا کنید.')}</p>{pills}{search}{filtersPanel}<button type="button" className="ap-primary ap-green" onClick={() => setDialog('account')}>{tr('Create your account', 'ساخت حساب شما')}<ArrowRight size={17}/></button><span className="ap-subtle">{tr('Individual or real estate agency', 'شخصی یا رهنمای معاملات')}</span></div></section> : <section className="ap-intro"><div><p className="ap-greeting">{tr('Attaie Properties', 'عطایی پراپرتیز')}</p><h1>{view === 'Saved' ? tr('Your saved properties', 'ملکیت‌های ذخیره‌شده شما') : tr('Explore Afghanistan Real Estate', 'کشف ملکیت‌های برتر افغانستان')}</h1><p>{tr('Find your home. Make room for what comes next.', 'خانه خود را پیدا کنید و برای آینده آماده شوید.')}</p></div>{direction === 'Explore' && <div className="ap-location"><MapPin size={17}/>{tr('Kabul, Afghanistan', 'کابل، افغانستان')}</div>}</section>}
      {direction !== 'Welcome' && <div className="ap-search-row">{search}{filtersPanel}</div>}
      <div className="ap-content"><section className="ap-catalog" id={`${direction}-properties`} aria-label={tr('Property catalog', 'فهرست ملکیت‌ها')}><div className="ap-section-head">{direction === 'Welcome' ? <h2>{tr('A few places to begin', 'چند ملکیت برای شروع')}</h2> : pills}<span className="ap-subtle" aria-live="polite">{results.length} {tr('sample properties', 'ملکیت نمونه')}</span></div>
      <div className="ap-grid">{results.map(p => <motion.article layout={!reduce} transition={{ duration: .22 }} className="ap-property" key={p.id}><button type="button" className="ap-photo-open" onClick={() => setDialog(p.id)} aria-label={`${tr('View', 'مشاهده')} ${tr(p.title, p.da)}`}><img src={p.image} alt={tr(p.category, p.categoryDa)} loading="lazy"/></button><span className="ap-type">{tr(p.deal === 'Buy' ? 'For sale' : 'For rent', p.deal === 'Buy' ? 'فروشی' : 'کرایی')}</span><button className={`ap-save ${saved.includes(p.id) ? 'is-saved' : ''}`} type="button" aria-pressed={saved.includes(p.id)} aria-label={tr(saved.includes(p.id) ? 'Remove from saved' : 'Save property', saved.includes(p.id) ? 'حذف از ذخیره‌شده' : 'ذخیره ملکیت')} onClick={() => setSaved(saved.includes(p.id) ? saved.filter(id => id !== p.id) : [...saved, p.id])}><Heart size={19} fill={saved.includes(p.id) ? 'currentColor' : 'none'}/></button><span className="ap-price">{p.price}</span><div className="ap-property-content"><button type="button" className="ap-property-title" onClick={() => setDialog(p.id)}>{tr(p.title, p.da)}</button><p className="ap-address"><MapPin size={14}/>{tr(p.place, p.placeDa)}</p><div className="ap-facts"><span><BedDouble size={15}/>{p.beds} {tr('Beds', 'اتاق')}</span><span><Bath size={15}/>{p.baths} {tr('Baths', 'حمام')}</span><span><Maximize size={14}/>{p.area} m²</span></div></div></motion.article>)}</div>
      {results.length === 0 && <div className="ap-empty"><Search size={28}/><h3>{view === 'Saved' ? tr('Keep your favorites together', 'ملکیت‌های دلخواه را یک‌جا نگه دارید') : tr('No matching properties', 'ملکیت مطابق یافت نشد')}</h3><p>{tr(view === 'Saved' ? 'Tap the heart on a property to save it here.' : 'Try a different location or clear your filters.', view === 'Saved' ? 'برای ذخیره ملکیت، دکمه قلب را فشار دهید.' : 'محل دیگری را جستجو کنید یا فلترها را پاک کنید.')}</p></div>}
      </section>{direction === 'Marketplace' && accountPanel}</div>
      {direction === 'Explore' && <div className="ap-bottom-callout"><div><span className="ap-icon"><Building2 size={23}/></span><div><h3>{tr('Have a property to share?', 'ملکیتی برای اعلان دارید؟')}</h3><p>{tr('Manage your listings and inquiries in one place.', 'اعلانات و درخواست‌ها را در یک‌جا مدیریت کنید.')}</p></div></div><button type="button" className="ap-primary ap-green" onClick={() => setDialog('account')}>{tr('List your property', 'ثبت ملکیت شما')}<ArrowRight size={17}/></button></div>}
      <footer className="ap-footer"><span>© Attaie Properties</span><span>{tr('Design preview · fictional listing details', 'پیش‌نمایش طرح · معلومات ملکیت‌ها نمونه است')}</span></footer>
    </main></div><div className="ap-mobile-nav">{navigate}</div>
    <AnimatePresence>{dialog && <motion.div className="ap-modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:.16}} onClick={e => {if(e.target === e.currentTarget) setDialog(null);}} onKeyDown={e => {if(e.key === 'Escape') setDialog(null);}}><section className="ap-modal" role="dialog" aria-modal="true" aria-label={tr('Preview details', 'جزئیات پیش‌نمایش')}><button type="button" autoFocus className="ap-close" onClick={() => setDialog(null)} aria-label={tr('Close', 'بستن')}><X size={21}/></button>{dialog === 'account' ? <><span className="ap-icon"><UserRound size={24}/></span><h2>{tr('A place for every property journey', 'یک حساب برای هر نیاز ملکیت')}</h2><p>{tr('Choose the account that fits you.', 'حساب مناسب خود را انتخاب کنید.')}</p><div className="ap-account-option"><UserRound size={22}/><div><strong>{tr('Individual', 'شخصی')}</strong><p>{tr('List and manage your own properties.', 'ملکیت‌های خود را ثبت و مدیریت کنید.')}</p></div><Check size={18}/></div><div className="ap-account-option"><Building2 size={22}/><div><strong>{tr('Real Estate Agency', 'رهنمای معاملات')}</strong><p>{tr('Business profile and document verification.', 'پروفایل تجارتی و تایید اسناد.')}</p></div></div><p className="ap-preview-note">{tr('Account creation will connect to Firebase in the complete app. This preview does not create an account.', 'ساخت حساب در اپلیکیشن کامل به فایربیس وصل می‌شود. در این پیش‌نمایش حساب ساخته نمی‌شود.')}</p></> : dialog === 'notifications' ? <><Bell size={28}/><h2>{tr('Your notifications', 'اعلان‌های شما')}</h2><p>{tr('Listing updates and inquiry replies will appear here after sign-in.', 'پس از ورود، معلومات اعلانات و پاسخ درخواست‌ها در این‌جا نمایش داده می‌شود.')}</p></> : (() => {const p=homes.find(p => p.id === dialog); return p && <><img className="ap-modal-image" src={p.image} alt={tr(p.category,p.categoryDa)}/><h2>{tr(p.title,p.da)}</h2><p>{tr(p.place,p.placeDa)}</p><strong className="ap-detail-price">{p.price}</strong><p className="ap-preview-note">{tr('Sample property for layout review. Inquiries are unavailable in this preview.', 'ملکیت نمونه برای بررسی طرح. ارسال درخواست در این پیش‌نمایش فعال نیست.')}</p></>;})()}</section></motion.div>}</AnimatePresence>
  </div></MotionConfig>;
}

for (const direction of ['Explore', 'Welcome', 'Marketplace'] as const) {
  const el = document.getElementById(`attaie-${direction.toLowerCase()}`);
  if (el) createRoot(el).render(<Preview direction={direction}/>);
}
