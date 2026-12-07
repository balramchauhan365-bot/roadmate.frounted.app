import React, { useEffect, useState } from "react";
import { api, rows, fetchAll, money } from "../api.js";
import { useAuth } from "../auth.jsx";
import { PageHead, Spinner } from "../ui.jsx";

const count = (list, key) => Object.entries(list.reduce((m, r) => ((m[r[key] || "UNKNOWN"] = (m[r[key] || "UNKNOWN"] || 0) + 1), m), {})).map(([label, total]) => ({ label, total }));

function Bars({ title, items }) {
  const max = Math.max(1, ...items.map((i) => i.total));
  return (
    <section className="panel">
      <h2 className="section">{title}</h2>
      {items.length === 0 && <p className="muted">No data yet</p>}
      {items.map((i) => <div className="bar" key={i.label}><span>{String(i.label).replace(/_/g, " ").toLowerCase()}</span><div><i style={{ width: `${(i.total / max) * 100}%` }} /></div><b>{i.total}</b></div>)}
    </section>
  );
}

export default function ReportsLite() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  useEffect(() => {
    const safe = (p) => api(p).then(rows).catch(() => []);
    Promise.all([safe("/freights"), safe("/trips"), user.role === "TRANSPORTER" ? safe("/vehicles") : [], fetchAll("/payments").catch(() => [])]).then(([freights, trips, vehicles, payments]) => setD({ freights, trips, vehicles, payments }));
  }, [user.role]);
  if (!d) return <Spinner label="Building reports" />;
  const { freights, trips, vehicles, payments } = d;
  const delivered = trips.filter((t) => ["DELIVERED", "CLOSED"].includes(t.status)).length;
  const driverName = (t) => [t.driver_first_name, t.driver_last_name].filter(Boolean).join(" ") || t.license_number || "Unknown";
  const perDriver = Object.entries(trips.reduce((m, t) => ((m[driverName(t)] = (m[driverName(t)] || 0) + 1), m), {})).map(([label, total]) => ({ label, total })).sort((a, b) => b.total - a.total).slice(0, 8);
  const paid = payments.filter((p) => p.status === "PAID" || p.status === "COMPLETED").reduce((s, p) => s + Number(p.amount || 0), 0);
  const pending = payments.filter((p) => p.status === "PENDING").reduce((s, p) => s + Number(p.amount || 0), 0);
  const posted = freights.filter((f) => f.status !== "CANCELLED").reduce((s, f) => s + Number(f.rate ?? f.fare ?? 0), 0);
  const inUse = vehicles.filter((v) => ["ASSIGNED", "IN_TRIP"].includes(v.status)).length;
  return (
    <>
      <PageHead title="Reports" sub="Freight, vehicle use, driver activity, deliveries and money, built from your own records." />
      <div className="kpis">
        <div className="kpi"><span className="kpi-v">{freights.length}</span><span className="kpi-l">Freight posted</span></div>
        <div className="kpi"><span className="kpi-v">{delivered}</span><span className="kpi-l">Trips delivered</span></div>
        {user.role === "TRANSPORTER" && <div className="kpi"><span className="kpi-v">{vehicles.length ? Math.round((inUse / vehicles.length) * 100) : 0}%</span><span className="kpi-l">Vehicle utilisation</span></div>}
        <div className="kpi gold"><span className="kpi-v">{money(posted)}</span><span className="kpi-l">Freight value posted</span></div>
        <div className="kpi"><span className="kpi-v">{money(paid)}</span><span className="kpi-l">Payments recorded paid</span></div>
        <div className="kpi"><span className="kpi-v">{money(pending)}</span><span className="kpi-l">Payments pending</span></div>
      </div>
      <div className="cards" style={{ marginTop: 18 }}>
        <Bars title="Freight by status" items={count(freights, "status")} />
        <Bars title="Delivery status (trips)" items={count(trips, "status")} />
        {user.role === "TRANSPORTER" && <Bars title="Vehicles by status" items={count(vehicles, "status")} />}
        {user.role === "TRANSPORTER" && <Bars title="Driver activity (trips)" items={perDriver} />}
        <Bars title="Payments by status" items={count(payments, "status")} />
      </div>
    </>
  );
}
