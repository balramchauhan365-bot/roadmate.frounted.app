import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, rows, fmtDate, fmtDateTime, money } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Badge, PageHead, Spinner, useToast } from "../ui.jsx";

const safe = (p, q) => api(p, { query: q }).then(rows).catch(() => []);
const soon = (d) => d && new Date(d) - new Date() < 30 * 864e5;

function Kpi({ label, value, to, tone }) {
  const body = <><span className="kpi-v">{value ?? "—"}</span><span className="kpi-l">{label}</span></>;
  return to ? <Link to={to} className={`kpi ${tone || ""}`}>{body}</Link> : <div className={`kpi ${tone || ""}`}>{body}</div>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [d, setD] = useState(null);
  const [company, setCompany] = useState(undefined);

  const load = async () => {
    const r = user.role;
    if (r === "ADMIN") {
      const j = await api("/admin/dashboard").catch((e) => { toast(e.message, "bad"); return { data: {} }; });
      return setD({ admin: j.data });
    }
    if (r === "DRIVER") {
      const [me, open, asg, trips] = await Promise.all([
        api("/drivers/me").then((j) => rows(j)[0]).catch(() => null),
        safe("/assignments/matching/freights"), safe("/assignments"), safe("/trips"),
      ]);
      return setD({ me, open, asg, trips });
    }
    const [co, freights, trips, asg, vehicles, drivers, locTotal] = await Promise.all([
      api("/companies/my").then((j) => rows(j)[0]).catch(() => null),
      safe("/freights"), safe("/trips"), safe("/assignments"), r === "TRANSPORTER" ? safe("/vehicles") : [], r === "TRANSPORTER" ? safe("/drivers") : [],
      api("/locations", { query: { limit: 1 } }).then((j) => j.pagination?.total ?? rows(j).length).catch(() => 0),
    ]);
    setCompany(co || null);
    setD({ freights, trips, asg, vehicles, drivers, locTotal, co });
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  if (!d) return <Spinner label="Preparing your dashboard" />;
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  if (d.admin) {
    const a = d.admin;
    return (
      <>
        <PageHead title={`${hello}, ${user.first_name}`} sub="Platform overview." />
        <div className="kpis">
          <Kpi label="Users" value={a.total_users} to="/admin/users" /><Kpi label="Companies" value={a.total_companies} to="/admin/companies" />
          <Kpi label="Drivers" value={a.total_drivers} to="/admin/drivers" /><Kpi label="Vehicles" value={a.total_vehicles} to="/admin/vehicles" />
          <Kpi label="Freight" value={a.total_freights} to="/freights" /><Kpi label="Bilties" value={a.total_bilties} to="/bilties" />
          <Kpi label="Assignments" value={a.total_assignments} to="/assignments" /><Kpi label="Trips" value={a.total_trips} to="/trips" />
        </div>
        <h2 className="section">Waiting for your approval</h2>
        <div className="kpis">
          <Kpi tone="gold" label="Companies pending" value={a.pending_companies} to="/admin/companies" />
          <Kpi tone="gold" label="Drivers pending" value={a.pending_drivers} to="/admin/drivers" />
          <Kpi tone="gold" label="Vehicles pending" value={a.pending_vehicles} to="/admin/vehicles" />
          <Kpi tone="gold" label="Documents pending" value={a.pending_documents} to="/documents" />
        </div>
      </>
    );
  }

  if (user.role === "DRIVER") {
    const active = d.trips.filter((t) => !["CLOSED", "CANCELLED", "DELIVERED"].includes(t.status));
    const offers = d.asg.filter((a) => ["OFFERED", "REQUESTED"].includes(a.status));
    return (
      <>
        <PageHead title={`${hello}, ${user.first_name}`} sub="Your loads and trips at a glance." />
        
        {d.me && <div className="notice">Verification: <Badge value={d.me.verification_status} /> &nbsp; Availability: <Badge value={d.me.availability_status} /> <Link to="/profile">Change</Link></div>}
        <div className="kpis">
          <Kpi tone="gold" label="Loads open now" value={d.open.length} to="/marketplace" /><Kpi label="New offers" value={offers.length} to="/assignments" />
          <Kpi label="Active trips" value={active.length} to="/trips" /><Kpi label="Trips completed" value={d.trips.filter((t) => t.status === "CLOSED" || t.status === "DELIVERED").length} to="/trips" />
        </div>
      </>
    );
  }

  const open = d.freights.filter((f) => f.status === "PUBLISHED");
  const transit = d.freights.filter((f) => ["PICKUP_STARTED", "PICKED_UP", "IN_TRANSIT"].includes(f.status));
  const pendingClose = d.freights.filter((f) => f.status === "DELIVERED");
  const expiring = d.vehicles.flatMap((v) => [["Insurance", v.insurance_expiry], ["Fitness", v.fitness_expiry], ["Permit", v.permit_expiry], ["Registration", v.registration_expiry]]
    .filter(([, dt]) => soon(dt)).map(([k, dt]) => ({ v: v.vehicle_number, k, dt })));

  const T = user.role === "TRANSPORTER";
  const co = d.co;
  const steps = [
    ["Create your company profile", !!co, "/company", "Business name, GST, address."],
    ["Company verified by admin", co?.verification_status === "VERIFIED", "/company", co ? `Status: ${co.verification_status}` : "Starts after you create the profile."],
    ["Add pickup and drop locations", d.locTotal > 0, "/locations", "Cities you load from and deliver to."],
    ...(T ? [
      ["Add a vehicle", d.vehicles.length > 0, "/vehicles", "Number, type and capacity."],
      ["Vehicle verified by admin", d.vehicles.some((v) => v.verification_status === "VERIFIED"), "/vehicles", "Only verified vehicles can be matched."],
      ["Add a driver", d.drivers.length > 0, "/drivers", "Driver registers first, then you add them by mobile number."],
      ["Driver verified by admin", d.drivers.some((x) => x.verification_status === "VERIFIED"), "/drivers", "Only verified drivers can receive offers."],
    ] : []),
    ["Post your first freight", d.freights.length > 0, "/freights", "Create, then publish it."],
  ];
  const doneCount = steps.filter((x) => x[1]).length;

  return (
    <>
      <PageHead title={`${hello}, ${user.first_name}`} sub="Here is how your operations look today.">
        <Link className="btn primary" to="/freights">+ New freight</Link>
      </PageHead>
      {doneCount < steps.length && (
        <section className="panel onboarding">
          <h2 className="section">Getting started <small>{doneCount} of {steps.length} done</small></h2>
          <ol className="check">
            {steps.map(([t, done, to, hint]) => (
              <li key={t} className={done ? "done" : ""}><span aria-hidden="true">{done ? "✓" : ""}</span><div><b>{t}</b><small>{hint}</small></div>{!done && <Link to={to} className="btn sm ghost">Open</Link>}</li>
            ))}
          </ol>
        </section>
      )}
      <div className="kpis">
        <Kpi tone="gold" label="Open freight" value={open.length} to="/freights" /><Kpi label="In transit" value={transit.length} to="/trips" />
        <Kpi label="Delivered, to close" value={pendingClose.length} to="/freights" /><Kpi label="Pending assignments" value={d.asg.filter((a) => ["OFFERED", "REQUESTED", "ACCEPTED"].includes(a.status)).length} to="/assignments" />
        {user.role === "TRANSPORTER" && <><Kpi label="Vehicles" value={d.vehicles.length} to="/vehicles" /><Kpi label="Available drivers" value={d.drivers.filter((x) => x.availability_status === "AVAILABLE").length} to="/drivers" /></>}
      </div>
      <div className="two-col">
        <section className="panel">
          <h2 className="section">Recent freight</h2>
          {d.freights.length === 0 ? <p className="muted">No freight yet. Create your first load to start matching drivers.</p> :
            d.freights.slice(0, 6).map((f) => (
              <div key={f.id} className="line">
                <div><strong>{f.source_city || "—"} → {f.destination_city || "—"}</strong><small>{f.goods_type} · {f.vehicle_type} · {money(f.rate ?? f.fare)}</small></div>
                <Badge value={f.status} />
              </div>))}
        </section>
        <section className="panel">
          <h2 className="section">Document expiry alerts</h2>
          {expiring.length === 0 ? <p className="muted">Nothing expires in the next 30 days.</p> :
            expiring.slice(0, 6).map((e, i) => <div key={i} className="line"><div><strong>{e.v}</strong><small>{e.k}</small></div><span className="badge mid">{fmtDate(e.dt)}</span></div>)}
        </section>
      </div>
    </>
  );
}
