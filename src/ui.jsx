import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { api, rows, fetchAll } from "./api.js";
import { useAuth } from "./auth.jsx";

/* ---------- Toasts ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const push = useCallback((message, tone = "ok") => {
    const id = Math.random();
    setList((l) => [...l, { id, message, tone }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map((t) => <div key={t.id} className={`toast ${t.tone}`}>{t.message}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Dialogs (replace window.confirm / prompt) ---------- */
const DialogCtx = createContext(null);
export const useDialog = () => useContext(DialogCtx);
export function DialogProvider({ children }) {
  const [d, setD] = useState(null);
  const [text, setText] = useState("");
  const confirm = (message, opts = {}) => new Promise((res) => setD({ type: "confirm", message, res, ...opts }));
  const prompt = (title, initial = "", label = "Notes") => new Promise((res) => { setText(initial); setD({ type: "prompt", title, label, res }); });
  const close = (v) => { d.res(v); setD(null); };
  return (
    <DialogCtx.Provider value={{ confirm, prompt }}>
      {children}
      {d && d.type === "confirm" && (
        <Modal title={d.title || "Please confirm"} onClose={() => close(false)}>
          <p className="dialog-text">{d.message}</p>
          <div className="form-actions"><button className="btn ghost" onClick={() => close(false)}>Cancel</button>
            <button className={`btn ${d.danger ? "danger" : "primary"}`} autoFocus onClick={() => close(true)}>{d.okLabel || "Confirm"}</button></div>
        </Modal>
      )}
      {d && d.type === "prompt" && (
        <Modal title={d.title} onClose={() => close(null)}>
          <label><span>{d.label}</span><textarea rows={4} autoFocus value={text} onChange={(e) => setText(e.target.value)} /></label>
          <div className="form-actions" style={{ marginTop: 14 }}><button className="btn ghost" onClick={() => close(null)}>Cancel</button>
            <button className="btn primary" onClick={() => close(text)}>Save</button></div>
        </Modal>
      )}
    </DialogCtx.Provider>
  );
}

/* ---------- Small pieces ---------- */
export function Badge({ value }) {
  if (value === null || value === undefined || value === "") return <span className="muted">—</span>;
  const v = String(value);
  const good = ["VERIFIED", "AVAILABLE", "ACTIVE_AVAILABLE", "DELIVERED", "CLOSED", "COMPLETED", "ACCEPTED", "ASSIGNED", "PUBLISHED", "true", "1", "Active"];
  const bad = ["REJECTED", "CANCELLED", "BLOCKED", "EXPIRED", "OFFLINE", "false", "0", "Inactive"];
  const mid = ["PENDING", "DRAFT", "OFFERED", "REQUESTED", "BUSY", "MAINTENANCE"];
  const tone = good.includes(v) ? "good" : bad.includes(v) ? "bad" : mid.includes(v) ? "mid" : "info";
  const label = v === "1" || v === "true" ? "Active" : v === "0" || v === "false" ? "Inactive" : v.replace(/_/g, " ");
  return <span className={`badge ${tone}`}>{label}</span>;
}
export const Spinner = ({ label = "Loading" }) => <div className="spinner-wrap"><div className="spinner" /><span>{label}</span></div>;
export const Empty = ({ title, text, children }) => (
  <div className="empty"><h3>{title}</h3>{text && <p>{text}</p>}{children}</div>
);
export function PageHead({ title, sub, children }) {
  return (
    <header className="page-head">
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      <div className="head-actions">{children}</div>
    </header>
  );
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close">✕</button></div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Option sources for select fields ---------- */
export function useOptions(kinds) {
  const { user } = useAuth();
  const [opts, setOpts] = useState({});
  useEffect(() => {
    let live = true;
    const admin = user?.role === "ADMIN";
    const loaders = {
      company: async () => (admin ? await fetchAll("/companies") : rows(await api("/companies/my"))).map((c) => ({ value: c.id, label: c.company_name })),
      location: async () => (await fetchAll("/locations")).map((l) => ({ value: l.id, label: [l.location_name, l.city, l.state].filter(Boolean).join(", ") })),
      driver: async () => rows(await api("/drivers")).map((d) => ({ value: d.id, label: `${[d.first_name, d.last_name].filter(Boolean).join(" ") || d.license_number || String(d.id).slice(0, 8)}${d.availability_status ? " · " + d.availability_status : ""}` })),
      vehicle: async () => rows(await api("/vehicles")).map((v) => ({ value: v.id, label: `${v.vehicle_number} · ${v.vehicle_type}` })),
      freight: async () => rows(await api("/freights")).map((f) => ({ value: f.id, label: `${f.freight_id || String(f.id).slice(0, 8)} · ${f.source_city || "?"} → ${f.destination_city || "?"}` })),
      assignment: async () => rows(await api("/assignments", { query: { status: "ASSIGNED" } })).map((a) => ({ value: a.id, label: `Assignment ${String(a.id).slice(0, 8)}` })),
    };
    [...new Set(kinds)].forEach((k) => {
      if (!loaders[k]) return;
      loaders[k]().then((o) => live && setOpts((p) => ({ ...p, [k]: o }))).catch(() => live && setOpts((p) => ({ ...p, [k]: [] })));
    });
    return () => { live = false; };
    // eslint-disable-next-line
  }, [kinds.join(","), user?.role]);
  return opts;
}

/* ---------- Dynamic form ---------- */
export function Form({ fields, initial = {}, onSubmit, submitLabel = "Save", onCancel }) {
  const [vals, setVals] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const opts = useOptions(fields.map((f) => f.source).filter(Boolean));
  const set = (k, v) => setVals((p) => ({ ...p, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const out = {};
      for (const f of fields) {
        let v = vals[f.name];
        if (v === undefined || v === "") continue;
        if (f.type === "number") v = Number(v);
        if (f.type === "datetime") v = String(v).replace("T", " ") + ":00";
        out[f.name] = v;
      }
      await onSubmit(out);
    } catch (err) { setError(err.message); }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="form">
      <div className="form-grid">
        {fields.map((f) => {
          const options = f.options ? f.options.map((o) => (typeof o === "string" ? { value: o, label: o.replace(/_/g, " ") } : o)) : opts[f.source] || [];
          const id = "f_" + f.name;
          return (
            <label key={f.name} htmlFor={id} className={f.wide || f.type === "textarea" ? "span2" : ""}>
              <span>{f.label}{f.required && <em> *</em>}</span>
              {f.options || f.source ? (
                <select id={id} required={f.required} value={vals[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)}>
                  <option value="">{f.source && !opts[f.source] ? "Loading…" : "Select"}</option>
                  {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : f.type === "textarea" ? (
                <textarea id={id} rows={3} required={f.required} value={vals[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />
              ) : (
                <input id={id} type={f.type === "datetime" ? "datetime-local" : f.type || "text"} step={f.type === "number" ? "any" : undefined}
                  required={f.required} placeholder={f.placeholder} value={vals[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />
              )}
              {f.hint && <small>{f.hint}</small>}
            </label>
          );
        })}
      </div>
      {error && <div className="form-error">{error}</div>}
      <div className="form-actions">
        {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>}
        <button className="btn primary" disabled={busy}>{busy ? "Please wait…" : submitLabel}</button>
      </div>
    </form>
  );
}

export function toInput(v, type) {
  if (v === null || v === undefined) return "";
  if (type === "date") return String(v).slice(0, 10);
  if (type === "datetime") {
    const d = new Date(v);
    if (isNaN(d)) return "";
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  return v;
}
