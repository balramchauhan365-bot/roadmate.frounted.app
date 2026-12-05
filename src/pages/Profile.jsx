import React, { useEffect, useState } from "react";
import { api, rows, fmtDate } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Badge, Form, PageHead, Spinner, toInput, useToast } from "../ui.jsx";

const FIELDS = [
  { name: "first_name", label: "First name", required: true }, { name: "last_name", label: "Last name" },
  { name: "email", label: "Email", type: "email", wide: true },
];

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [me, setMe] = useState(null);
  const [drv, setDrv] = useState(undefined);

  const loadDriver = () => user.role === "DRIVER" ? api("/drivers/me").then((j) => setDrv(rows(j)[0] || null)).catch(() => setDrv(null)) : setDrv(null);
  useEffect(() => {
    api("/users/me/profile").then((j) => setMe(rows(j)[0] || user)).catch(() => setMe(user));
    loadDriver();
    // eslint-disable-next-line
  }, []);
  if (!me || drv === undefined) return <Spinner />;

  const setAvail = async (s) => {
    try { await api(`/drivers/${drv.id}/availability`, { method: "PATCH", body: { availability_status: s } }); toast(`You are now ${s.toLowerCase()}`); loadDriver(); }
    catch (e) { toast(e.message, "bad"); }
  };

  return (
    <>
      <PageHead title="My profile" sub={`${user.role.charAt(0) + user.role.slice(1).toLowerCase()} account`} />
      <div className="two-col">
        <section className="panel">
          <h2 className="section">Personal details</h2>
          <Form fields={FIELDS} initial={Object.fromEntries(FIELDS.map((f) => [f.name, toInput(me[f.name])]))} submitLabel="Save profile"
            onSubmit={async (v) => { await api("/users/me/profile", { method: "PUT", body: v }); setUser({ ...user, ...v }); toast("Profile updated"); }} />
        </section>
        <section className="panel">
          <h2 className="section">Account</h2>
          <div className="line"><div><strong>Mobile</strong><small>{me.mobile}</small></div></div>
          <div className="line"><div><strong>User ID</strong><small className="mono">{me.id}</small></div>
            <button className="btn sm ghost" onClick={() => { navigator.clipboard?.writeText(me.id); toast("User ID copied"); }}>Copy</button></div>
          <div className="line"><div><strong>Member since</strong><small>{fmtDate(me.created_at)}</small></div></div>
          {user.role === "DRIVER" && (
            drv ? (
              <>
                <h2 className="section" style={{ marginTop: 22 }}>Driver status</h2>
                <div className="line"><div><strong>Verification</strong></div><Badge value={drv.verification_status} /></div>
                <div className="line"><div><strong>Licence</strong><small>{drv.license_number} · expires {fmtDate(drv.license_expiry)}</small></div></div>
                <div className="seg" role="group" aria-label="Availability">
                  {["AVAILABLE", "BUSY", "OFFLINE"].map((s) => <button key={s} className={drv.availability_status === s ? "on" : ""} onClick={() => setAvail(s)}>{s.charAt(0) + s.slice(1).toLowerCase()}</button>)}
                </div>
              </>
            ) : <p className="muted" style={{ marginTop: 18 }}>Your transporter has not linked a driver profile yet. Share your User ID with them.</p>
          )}
        </section>
      </div>
    </>
  );
}
