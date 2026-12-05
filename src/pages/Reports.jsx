import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import { PageHead, Spinner } from "../ui.jsx";

const title = (k) => k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export default function Reports() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api("/admin/reports").then((j) => setD(j.data)).catch((e) => { setErr(e.message); setD({}); }); }, []);
  if (!d) return <Spinner />;
  return (
    <>
      <PageHead title="Reports" sub="Counts across users, verification and operations." />
      {err && <div className="form-error">{err}</div>}
      <div className="cards">
        {Object.entries(d).filter(([, v]) => Array.isArray(v)).map(([k, list]) => {
          const max = Math.max(1, ...list.map((r) => Number(r.total)));
          return (
            <section key={k} className="panel">
              <h2 className="section">{title(k)}</h2>
              {list.length === 0 && <p className="muted">No data</p>}
              {list.map((r, i) => {
                const label = Object.entries(r).find(([key]) => key !== "total")?.[1];
                return (
                  <div className="bar" key={i}>
                    <span>{String(label).replace(/_/g, " ")}</span>
                    <div><i style={{ width: `${(Number(r.total) / max) * 100}%` }} /></div>
                    <b>{r.total}</b>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
    </>
  );
}
