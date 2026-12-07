import React, { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { api, rows, fmtDateTime, money, short } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Badge, Empty, Modal, PageHead, Spinner, useToast } from "../ui.jsx";
import { Brand } from "./Auth.jsx";
import Profile from "./Profile.jsx";

const ICON = {
  home: "M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  loads: "M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19.5a1.5 1.5 0 1 0 0 .01M17 19.5a1.5 1.5 0 1 0 0 .01",
  offers: "M4 4h16v13H8l-4 4zM8 9h8M8 13h5",
  trips: "M5 21V4M5 4h11l-2 4 2 4H5",
  me: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-7 8-7s8 3 8 7",
};
const Icon = ({ n }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICON[n]} /></svg>;

export function DriverShell() {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);
  const loc = useLocation();
  useEffect(() => { api("/notifications", { query: { limit: 30 } }).then((j) => setUnread(rows(j).filter((n) => !n.is_read).length)).catch(() => {}); }, [loc.pathname]);
  const tabs = [["/dashboard", "Home", "home"], ["/marketplace", "Loads", "loads"], ["/assignments", "Offers", "offers"], ["/trips", "Trips", "trips"], ["/profile", "Me", "me"]];
  return (
    <div className="dshell">
      <header className="appbar"><Brand light /><Link to="/notifications" className="bell" aria-label={`Notifications, ${unread} unread`}>Alerts{unread > 0 && <b>{unread}</b>}</Link></header>
      <main className="dcontent"><Outlet /></main>
      <nav className="tabbar" aria-label="Main">
        {tabs.map(([to, label, ic]) => <NavLink key={to} to={to} className={({ isActive }) => (isActive ? "on" : "")}><Icon n={ic} /><span>{label}</span></NavLink>)}
      </nav>
    </div>
  );
}

/* ---------- shared data hook ---------- */
function useDriverData() {
  const [d, setD] = useState(null);
  const load = useCallback(async () => {
    const safe = (p) => api(p).then(rows).catch(() => []);
    const [me, open, asg, trips] = await Promise.all([api("/drivers/me").then((j) => rows(j)[0] || null).catch(() => null), safe("/assignments/matching/freights"), safe("/assignments"), safe("/trips")]);
    setD({ me, open, asg, trips });
  }, []);
  useEffect(() => { load(); }, [load]);
  return [d, load];
}

const STEPS = ["ASSIGNED", "PICKUP_STARTED", "PICKED_UP", "IN_TRANSIT", "DELIVERED"];
const NEXT = { ASSIGNED: ["PICKUP_STARTED", "Start pickup"], PICKUP_STARTED: ["PICKED_UP", "Mark picked up"], PICKED_UP: ["IN_TRANSIT", "Start transit"], IN_TRANSIT: ["DELIVERED", "Mark delivered"] };
const mapsLink = (t) => {
  const target = ["ASSIGNED", "PICKUP_STARTED"].includes(t.status) ? t.source_city : t.destination_city;
  return target ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target)}` : null;
};

function TripCard({ t, onChange }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const idx = STEPS.indexOf(t.status);
  const next = NEXT[t.status];
  const maps = mapsLink(t);
  const act = async (fn, ok) => { setBusy(true); try { await fn(); toast(ok); onChange(); } catch (e) { toast(e.message, "bad"); } setBusy(false); };
  const upload = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const form = new FormData(); form.append("pod", f);
    act(() => api(`/trips/${t.id}/pod`, { method: "POST", form }), "Proof of delivery uploaded");
    e.target.value = "";
  };
  return (
    <article className="trip">
      <div className="trip-top"><span className="mono">{t.freight_number}</span><Badge value={t.status} /></div>
      <div className="load-route"><span>{t.source_city || "Pickup"}</span><i /><span>{t.destination_city || "Drop"}</span></div>
      <small>{t.goods_type} · {t.vehicle_number}</small>
      {idx >= 0 && <ol className="stepper" aria-label="Trip progress">{STEPS.map((s, i) => <li key={s} className={i <= idx ? "done" : ""}><span /><small>{s.replace("PICKUP_STARTED", "Pickup").replace("PICKED_UP", "Loaded").replace("IN_TRANSIT", "Transit").replace("ASSIGNED", "Assigned").replace("DELIVERED", "Delivered")}</small></li>)}</ol>}
      <div className="trip-actions">
        {next && <button className="btn primary lg block" disabled={busy} onClick={() => act(() => api(`/trips/${t.id}/status`, { method: "PATCH", body: { status: next[0] } }), next[1] + " done")}>{next[1]}</button>}
        {maps && <a className="btn ghost block" href={maps} target="_blank" rel="noreferrer">Navigate to {["ASSIGNED", "PICKUP_STARTED"].includes(t.status) ? "pickup" : "drop"}</a>}
        {t.status === "DELIVERED" && <label className="btn gold block">Upload proof of delivery<input type="file" hidden accept=".pdf,.jpg,.jpeg,.png" onChange={upload} /></label>}
      </div>
      {t.status === "DELIVERED" && <p className="muted small-note">Delivered. Upload the proof of delivery, then your transporter will close the trip.</p>}
    </article>
  );
}

/* ---------- Home ---------- */
export function DriverHome() {
  const { user } = useAuth();
  const toast = useToast();
  const [d, reload] = useDriverData();
  if (!d) return <Spinner />;
  const { me, open, asg, trips } = d;
  const active = trips.filter((t) => !["CLOSED", "CANCELLED"].includes(t.status));
  const offers = asg.filter((a) => ["OFFERED", "REQUESTED"].includes(a.status));
  const setAvail = async (s) => { try { await api(`/drivers/${me.id}/availability`, { method: "PATCH", body: { availability_status: s } }); toast(`You are ${s.toLowerCase()}`); reload(); } catch (e) { toast(e.message, "bad"); } };

  const steps = [
    ["Account created", true, "You are registered on Roadmate."],
    ["Linked by your transporter", !!me, me ? `Linked to ${me.company_name || "a transporter"}.` : "Give your mobile number to your transporter. They add you from their Drivers page."],
    ["Licence verified by admin", me?.verification_status === "VERIFIED", me ? `Status: ${me.verification_status}` : "Starts after you are linked."],
    ["Go available and get loads", me?.availability_status === "AVAILABLE" && me?.verification_status === "VERIFIED", "Set yourself Available below to receive offers."],
  ];

  return (
    <>
      <PageHead title={`Hi, ${user.first_name}`} sub="Your loads and trips today." />
      {(!me || me.verification_status !== "VERIFIED") && (
        <section className="panel onboarding">
          <h2 className="section">Getting started</h2>
          <ol className="check">{steps.map(([t, done, hint]) => <li key={t} className={done ? "done" : ""}><span aria-hidden="true">{done ? "✓" : ""}</span><div><b>{t}</b><small>{hint}</small></div></li>)}</ol>
          {!me && <div className="share"><small>Your mobile number</small><b>{user.mobile}</b><button className="btn sm ghost" onClick={() => { navigator.clipboard?.writeText(user.mobile); toast("Mobile number copied"); }}>Copy</button></div>}
        </section>
      )}
      {me && (
        <div className="seg" role="group" aria-label="Availability">
          {["AVAILABLE", "BUSY", "OFFLINE"].map((s) => <button key={s} className={me.availability_status === s ? "on" : ""} onClick={() => setAvail(s)}>{s.charAt(0) + s.slice(1).toLowerCase()}</button>)}
        </div>
      )}
      <div className="kpis two">
        <Link to="/marketplace" className="kpi gold"><span className="kpi-v">{open.length}</span><span className="kpi-l">Loads for you</span></Link>
        <Link to="/assignments" className="kpi"><span className="kpi-v">{offers.length}</span><span className="kpi-l">New offers</span></Link>
      </div>
      <h2 className="section">{active.length ? "Active trip" : "No active trip"}</h2>
      {active.slice(0, 1).map((t) => <TripCard key={t.id} t={t} onChange={reload} />)}
      {!active.length && <Empty title="Nothing on the road" text="Accept an offer and your trip will show up here." />}
    </>
  );
}

/* ---------- Loads ---------- */
export function DriverLoads() {
  const [list, setList] = useState(null);
  const [err, setErr] = useState("");
  const [sel, setSel] = useState(null);
  useEffect(() => { api("/assignments/matching/freights").then((j) => setList(rows(j))).catch((e) => { setErr(e.message); setList([]); }); }, []);
  return (
    <>
      <PageHead title="Loads for you" sub="Freight that matches your vehicle, capacity and route." />
      {err && <div className="form-error">{err}</div>}
      {!list ? <Spinner /> : list.length === 0 ? <Empty title="No matching loads" text="Stay set to Available on Home. New matches appear here and in Alerts." /> : (
        <div className="stack-cards">
          {list.map((f) => (
            <button key={f.id} className="load tap" onClick={() => setSel(f)}>
              <div className="load-route"><span>{f.source_city}</span><i /><span>{f.destination_city}</span></div>
              <div className="load-meta"><b className="load-rate">{money(f.rate ?? f.fare)}</b><span className="badge good">Match</span></div>
              <small>{f.vehicle_type} · {f.required_capacity} {f.capacity_unit} · {f.goods_type}</small>
              <small>Pickup {fmtDateTime(f.pickup_start)}</small>
            </button>
          ))}
        </div>
      )}
      {sel && (
        <Modal title="Load details" onClose={() => setSel(null)}>
          <div className="load-route big"><span>{sel.source_city}</span><i /><span>{sel.destination_city}</span></div>
          <dl className="details">
            <div><dt>Freight</dt><dd className="mono">{sel.freight_id}</dd></div><div><dt>Rate</dt><dd>{money(sel.rate ?? sel.fare)}</dd></div>
            <div><dt>Vehicle</dt><dd>{sel.vehicle_type}</dd></div><div><dt>Capacity</dt><dd>{sel.required_capacity} {sel.capacity_unit}</dd></div>
            <div><dt>Goods</dt><dd>{sel.goods_type}</dd></div><div><dt>Packages</dt><dd>{sel.packages ?? "—"}</dd></div>
            <div><dt>Pickup from</dt><dd>{fmtDateTime(sel.pickup_start)}</dd></div><div><dt>Pickup until</dt><dd>{fmtDateTime(sel.pickup_end)}</dd></div>
            <div><dt>Posted by</dt><dd>{sel.company_name || "—"}</dd></div>
          </dl>
          {sel.description && <p className="muted">{sel.description}</p>}
          <div className="notice">A transporter will send you an offer for this load. When it arrives, accept it in the Offers tab.</div>
          {sel.source_city && <a className="btn ghost block" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(sel.source_city)}`}>See pickup on map</a>}
        </Modal>
      )}
    </>
  );
}

/* ---------- Offers ---------- */
export function DriverOffers() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const load = useCallback(() => api("/assignments").then((j) => setList(rows(j))).catch(() => setList([])), []);
  useEffect(() => { load(); }, [load]);
  const act = async (id, path, ok) => { try { await api(`/assignments/${id}/${path}`, { method: "PATCH" }); toast(ok); load(); } catch (e) { toast(e.message, "bad"); } };
  if (!list) return <Spinner />;
  const pending = list.filter((a) => ["OFFERED", "REQUESTED"].includes(a.status));
  const rest = list.filter((a) => !pending.includes(a));
  const card = (a, actions) => (
    <article className="load" key={a.id}>
      <div className="load-route"><span>{a.source_city || a.freight_number}</span><i /><span>{a.destination_city || ""}</span></div>
      <div className="load-meta"><span className="mono">{a.freight_number}</span><Badge value={a.status} /></div>
      <small>{a.vehicle_number} · {a.required_capacity} {a.capacity_unit} · {a.goods_type || a.vehicle_type} · {a.company_name}</small>
      {actions}
    </article>
  );
  return (
    <>
      <PageHead title="Offers" sub="Loads a transporter has sent you." />
      {pending.length === 0 && <Empty title="No new offers" text="When a transporter assigns you a load, it appears here." />}
      <div className="stack-cards">
        {pending.map((a) => card(a, <div className="two-btn"><button className="btn primary lg" onClick={() => act(a.id, "accept", "Offer accepted")}>Accept</button><button className="btn ghost lg" onClick={() => act(a.id, "reject", "Offer declined")}>Decline</button></div>))}
      </div>
      {rest.length > 0 && <><h2 className="section">History</h2><div className="stack-cards">{rest.map((a) => card(a))}</div></>}
    </>
  );
}

/* ---------- Trips ---------- */
export function DriverTrips() {
  const [d, reload] = useDriverData();
  if (!d) return <Spinner />;
  const active = d.trips.filter((t) => !["CLOSED", "CANCELLED"].includes(t.status));
  const done = d.trips.filter((t) => ["CLOSED", "CANCELLED"].includes(t.status));
  return (
    <>
      <PageHead title="My trips" sub="Update each step as you move the load." />
      {active.length === 0 && <Empty title="No active trips" text="Accepted and confirmed offers become trips." />}
      <div className="stack-cards">{active.map((t) => <TripCard key={t.id} t={t} onChange={reload} />)}</div>
      {done.length > 0 && <><h2 className="section">Trip history</h2>
        {done.map((t) => <div className="line" key={t.id}><div><strong>{t.source_city || t.freight_number} → {t.destination_city || ""}</strong><small>{fmtDateTime(t.delivered_at || t.created_at)}</small></div><Badge value={t.status} /></div>)}</>}
    </>
  );
}

/* ---------- Me ---------- */
export function DriverMe() {
  const { logout } = useAuth();
  return (
    <>
      <div className="menu-links">
        {[["/vehicles", "My vehicle"], ["/documents", "My documents"], ["/payments", "Payments"], ["/notifications", "Notifications"]].map(([to, l]) => <Link key={to} to={to} className="btn ghost block">{l}</Link>)}
      </div>
      <Profile />
      <button className="btn danger block" style={{ marginTop: 18 }} onClick={logout}>Sign out</button>
    </>
  );
}
