import React, { useEffect, useState } from "react";
import { api, rows, money } from "../api.js";
import { Badge, Empty, PageHead, Spinner, useToast } from "../ui.jsx";
import { useNavigate } from "react-router-dom";

export default function Matching() {
  const toast = useToast();
  const nav = useNavigate();
  const [freights, setFreights] = useState(null);
  const [fid, setFid] = useState("");
  const [m, setM] = useState(null);
  const [loading, setLoading] = useState(false);
  const [driver, setDriver] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/freights").then((j) => setFreights(rows(j).filter((f) => ["PUBLISHED", "OFFERED", "ACCEPTED"].includes(f.status)))).catch(() => setFreights([]));
  }, []);

  const pick = async (id) => {
    setFid(id); setM(null); setDriver(""); setVehicle(""); setErr("");
    if (!id) return;
    setLoading(true);
    try { setM((await api(`/assignments/matching/${id}`)).data); } catch (e) { setErr(e.message); }
    setLoading(false);
  };

  const assign = async () => {
    try {
      await api("/assignments", { method: "POST", body: { freight_id: fid, driver_id: driver, vehicle_id: vehicle } });
      toast("Offer sent to driver"); nav("/assignments");
    } catch (e) { toast(e.message, "bad"); }
  };

  const drivers = m?.eligible_drivers || [];
  const vehicles = m?.eligible_vehicles || [];

  return (
    <>
      <PageHead title="Matching" sub="Eligible drivers and vehicles for a published load, picked by route, vehicle type and capacity." />
      {!freights ? <Spinner /> : freights.length === 0 ? (
        <Empty title="No published freight" text="Publish a freight first, then come back to match it with a driver." />
      ) : (
        <div className="panel">
          <label className="stack"><span>Choose freight</span>
            <select value={fid} onChange={(e) => pick(e.target.value)}>
              <option value="">Select a published load</option>
              {freights.map((f) => <option key={f.id} value={f.id}>{f.freight_id} · {f.source_city} → {f.destination_city} · {f.vehicle_type}</option>)}
            </select>
          </label>
        </div>
      )}
      {loading && <Spinner label="Finding matches" />}
      {err && <div className="form-error">{err}</div>}
      {m && (
        <>
          <div className="notice">
            {m.freight?.source_city && <>{m.freight.source_city} → {m.freight.destination_city} · </>}{m.freight?.vehicle_type} · needs {m.freight?.required_capacity} {m.freight?.capacity_unit} · {money(m.freight?.rate ?? m.freight?.fare)}
            {m.has_active_assignment && <> · <b>An assignment already exists for this load.</b></>}
          </div>
          <div className="two-col">
            <section className="panel">
              <h2 className="section">Eligible drivers <small>({drivers.length})</small></h2>
              {drivers.length === 0 && <p className="muted">No driver is eligible. A driver must be verified by admin, set to Available, linked to your company and hold a valid licence.</p>}
              {drivers.map((d) => (
                <label key={d.id} className={`pick ${driver === d.id ? "on" : ""}`}>
                  <input type="radio" name="driver" checked={driver === d.id} onChange={() => setDriver(d.id)} />
                  <div><strong>{[d.first_name, d.last_name].filter(Boolean).join(" ") || d.license_number}</strong><small>{d.mobile || d.license_number} · {d.preferred_routes || d.city || "—"}</small></div>
                  <Badge value={d.availability_status} />
                </label>))}
            </section>
            <section className="panel">
              <h2 className="section">Eligible vehicles <small>({vehicles.length})</small></h2>
              {vehicles.length === 0 && <p className="muted">No vehicle is eligible. It must be verified by admin, set Available, match the vehicle type, have enough capacity and no expired documents.</p>}
              {vehicles.map((v) => (
                <label key={v.id} className={`pick ${vehicle === v.id ? "on" : ""}`}>
                  <input type="radio" name="vehicle" checked={vehicle === v.id} onChange={() => setVehicle(v.id)} />
                  <div><strong>{v.vehicle_number}</strong><small>{v.vehicle_type} · {v.capacity} {v.capacity_unit}</small></div>
                  <Badge value={v.status} />
                </label>))}
            </section>
          </div>
          <div className="sticky-bar"><button className="btn primary" disabled={!driver || !vehicle} onClick={assign}>Send offer to driver</button></div>
        </>
      )}
    </>
  );
}
