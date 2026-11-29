import { useState } from "react";
import { customerReviewApi, type CustomerReviewItem } from "../api";

export function CustomerReviewWorkspace({ language, preview }: { language: string; preview: boolean }) {
  const fa = language === "fa";
  const words = fa ? {
    heading: "بررسی اعلان‌ها و شرکت‌ها", listing: "اعلان‌های مشتریان", agency: "درخواست شرکت", load: "دریافت صف بررسی",
    next: "صفحه بعد", empty: "درخواستی برای بررسی وجود ندارد.", unavailable: "بررسی واقعی در پیش‌نمایش غیرفعال است.",
    choose: "یک درخواست را برای بررسی انتخاب کنید.", note: "یادداشت بررسی", approve: "تأیید", reject: "رد", changes: "درخواست اصلاح",
    noteRequired: "برای رد یا درخواست اصلاح، دلیل بنویسید.", confirmed: "تصمیم ذخیره شد.", error: "ذخیره تأیید نشد. دوباره تلاش کنید.",
    tazkira: "دریافت تذکره", portrait: "دریافت عکس نماینده", licence: "دریافت جواز", photo: "دریافت عکس اعلان", busy: "در حال دریافت…",
  } : {
    heading: "Customer listing and company reviews", listing: "Customer listings", agency: "Company applications", load: "Load review queue",
    next: "Next page", empty: "No pending reviews.", unavailable: "Live reviews are disabled in the local preview.",
    choose: "Select a request to review.", note: "Review note", approve: "Approve", reject: "Reject", changes: "Request changes",
    noteRequired: "Give a reason for rejection or requested changes.", confirmed: "Decision saved.", error: "The change was not confirmed. Try again.",
    tazkira: "Download Tazkira", portrait: "Download portrait", licence: "Download licence", photo: "Download listing photo", busy: "Loading…",
  };
  const [kind, setKind] = useState<"listing" | "agency">("listing");
  const [items, setItems] = useState<CustomerReviewItem[] | null>(null);
  const [selected, setSelected] = useState<CustomerReviewItem | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function load(offset = 0) {
    if (preview || busy) return;
    setBusy(true); setMessage(""); setFailed(false);
    try {
      const result = await customerReviewApi.queue(kind, offset);
      setItems(result.items); setNext(result.nextOffset); setSelected(null); setNote("");
    } catch (error) { setFailed(true); setMessage(fa ? words.error : error instanceof Error ? error.message : words.error); }
    finally { setBusy(false); }
  }
  async function decide(decision: "approve" | "reject" | "request_changes") {
    if (!selected || busy || preview) return;
    if (decision !== "approve" && !note.trim()) { setFailed(true); setMessage(words.noteRequired); return; }
    setBusy(true); setMessage(""); setFailed(false);
    try {
      await customerReviewApi.decide(kind, selected, decision, note.trim());
      setItems(current => current?.filter(item => item.id !== selected.id) ?? null);
      setSelected(null); setNote(""); setMessage(words.confirmed);
    } catch (error) { setFailed(true); setMessage(fa ? words.error : error instanceof Error ? error.message : words.error); }
    finally { setBusy(false); }
  }
  async function evidence(id: string) {
    setBusy(true); setMessage(""); setFailed(false);
    try { await customerReviewApi.evidence(id); }
    catch { setFailed(true); setMessage(words.error); }
    finally { setBusy(false); }
  }
  const title = (item: CustomerReviewItem) => kind === "agency" ? item.businessName : (fa ? item.titleDa || item.titleEn : item.titleEn || item.titleDa);

  return <section className="ap-ui-panel" style={{ padding: 20, marginBlock: 24 }} aria-labelledby="customer-review-heading">
    <h2 id="customer-review-heading">{words.heading}</h2>
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBlock: 16 }}>
      <select aria-label={words.heading} className="ap-ui-input" value={kind} disabled={busy} onChange={event => { setKind(event.target.value as "listing" | "agency"); setItems(null); setSelected(null); setNext(null); setMessage(""); }}>
        <option value="listing">{words.listing}</option><option value="agency">{words.agency}</option>
      </select>
      <button type="button" className="ap-ui-secondary" disabled={busy || preview} onClick={() => void load()}>{busy ? words.busy : words.load}</button>
      {next !== null && <button type="button" className="ap-ui-secondary" disabled={busy} onClick={() => void load(next)}>{words.next}</button>}
    </div>
    {preview && <p>{words.unavailable}</p>}
    {message && <p role={failed ? "alert" : "status"}>{message}</p>}
    {items?.length === 0 && <p>{words.empty}</p>}
    {items && items.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: 20 }}>
      <div role="group" aria-label={words.heading} style={{ display: "grid", gap: 8, alignContent: "start" }}>
        {items.map(item => <button type="button" key={item.id} className="ap-ui-secondary" aria-pressed={selected?.id === item.id} disabled={busy} onClick={() => { setSelected(item); setNote(""); setMessage(""); }}>{title(item) || item.id}</button>)}
      </div>
      <div>{selected ? <>
        <h3>{title(selected)}</h3>
        {kind === "listing" ? <>
          <p>{fa ? selected.descriptionDa || selected.descriptionEn : selected.descriptionEn || selected.descriptionDa}</p>
          <p>{selected.cityEn} {selected.districtEn} · {selected.price} {selected.currency}</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{selected.photoIds?.map((id, index) => <button key={id} type="button" className="ap-ui-secondary" disabled={busy} onClick={() => void evidence(id)}>{words.photo} {index + 1}</button>)}</div>
        </> : <>
          <p>{selected.businessAddress}</p><p>{selected.representativeName}</p><p>{selected.businessDetails}</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {([[selected.tazkiraId, words.tazkira], [selected.portraitId, words.portrait], [selected.licenceId, words.licence]] as const).map(([id, label]) => id ? <button key={id} type="button" className="ap-ui-secondary" disabled={busy} onClick={() => void evidence(id)}>{label}</button> : null)}
          </div>
        </>}
        <label style={{ display: "grid", gap: 8, marginBlock: 16 }}>{words.note}<textarea className="ap-ui-input" rows={3} maxLength={2000} value={note} disabled={busy} onChange={event => setNote(event.target.value)} /></label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="ap-ui-primary" disabled={busy} onClick={() => void decide("approve")}>{words.approve}</button>
          <button type="button" className="ap-ui-secondary" disabled={busy} onClick={() => void decide("request_changes")}>{words.changes}</button>
          <button type="button" className="ap-ui-secondary" disabled={busy} onClick={() => void decide("reject")}>{words.reject}</button>
        </div>
      </> : <p>{words.choose}</p>}</div>
    </div>}
  </section>;
}
