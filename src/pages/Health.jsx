import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API } from "../api.js";
import { Brand } from "./Auth.jsx";

export default function Health() {
  const [r, setR] = useState(null);
  useEffect(() => {
    fetch(API + "/health").then(async (x) => setR({ status: x.status, body: await x.json().catch(() => null) })).catch((e) => setR({ status: 0, error: e.message }));
  }, []);
  const b = r?.body;
  const row = (k, v) => <div className="line" key={k}><strong>{k}</strong><span className={String(v).startsWith("failed") ? "badge bad" : "badge good"}>{String(v)}</span></div>;
  return (
    <div className="health">
      <Brand light />
      <h1>Server check</h1>
      <p className="muted">Talking to {API}</p>
      <div className="panel">
        {!r && <p>Checking…</p>}
        {r && r.error && <p className="form-error">Cannot reach the server: {r.error}. It may be waking up (wait 30 to 60 seconds) or offline.</p>}
        {r && r.status === 404 && <p className="form-error">The backend is running an older version without the health check. Deploy the latest backend, then reload this page.</p>}
        {b && Object.entries(b).filter(([k]) => k !== "success").map(([k, v]) => row(k, v))}
      </div>
      <Link to="/" className="btn ghost" style={{ marginTop: 16 }}>Back</Link>
    </div>
  );
}
