import React, { useCallback, useEffect, useState } from "react";
import { api, rows, openProtectedFile, fmtDateTime, short } from "../api.js";
import Resource from "../Resource.jsx";
import { Modal, Spinner, useDialog, useToast } from "../ui.jsx";
import { useAuth } from "../auth.jsx";

const NEXT = {
  ASSIGNED: [["PICKUP_STARTED", "Start pickup"]],
  PICKUP_STARTED: [["PICKED_UP", "Picked up"]],
  PICKED_UP: [["IN_TRANSIT", "In transit"]],
  IN_TRANSIT: [["DELIVERED", "Mark delivered"]],
  DELIVERED: [["CLOSED", "Close trip"]],
};

function PodModal({ trip, onClose }) {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api(`/trips/${trip.id}/pod`).then((j) => setList(rows(j))).catch(() => setList([])), [trip.id]);
  useEffect(() => { load(); }, [load]);

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("pod", file);
      await api(`/trips/${trip.id}/pod`, { method: "POST", form });
      toast("Proof of delivery uploaded"); setFile(null); e.target.reset(); load();
    } catch (err) { toast(err.message, "bad"); }
    setBusy(false);
  };

  return (
    <Modal title="Proof of delivery" onClose={onClose}>
      {!list ? <Spinner /> : list.length === 0 ? <p className="muted">No POD uploaded for this trip yet.</p> : list.map((d) => (
        <div className="line" key={d.id}>
          <div><strong>{d.file_name || "POD file"}</strong><small>{fmtDateTime(d.created_at)}</small></div>
          <button className="btn sm ghost" onClick={() => openProtectedFile(`/trips/${trip.id}/pod/${d.id}/file`).catch((x) => toast(x.message, "bad"))}>Open</button>
        </div>
      ))}
      <form onSubmit={upload} className="form" style={{ marginTop: 18 }}>
        <label><span>Upload POD (PDF, JPG or PNG, max 10 MB)</span>
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files[0])} /></label>
        <div className="form-actions"><button className="btn primary" disabled={!file || busy}>{busy ? "Uploading…" : "Upload POD"}</button></div>
      </form>
    </Modal>
  );
}

export default function Trips() {
  const { user } = useAuth();
  const dialog = useDialog();
  const [pod, setPod] = useState(null);
  const canCreate = user.role !== "DRIVER";
  return (
    <>
      <Resource title="Trips" sub={user.role === "DRIVER" ? "Update each step as you move the load." : "Follow every trip from pickup to delivery."}
        load={(q) => api("/trips", { query: q })} createLabel="Create trip"
        filters={[{ key: "status", label: "Status", options: ["ASSIGNED", "PICKUP_STARTED", "PICKED_UP", "IN_TRANSIT", "DELIVERED", "CLOSED", "CANCELLED"] }]}
        columns={[
          { label: "Freight", render: (r) => <span className="mono">{r.freight_number || short(r.freight_id)}</span> },
          { label: "Route", render: (r) => (r.source_city ? <span className="route">{r.source_city} <i>→</i> {r.destination_city}</span> : r.goods_type || "—") },
          { label: "Driver", render: (r) => [r.driver_first_name, r.driver_last_name].filter(Boolean).join(" ") || r.license_number || short(r.driver_id) },
          { label: "Vehicle", render: (r) => (r.vehicle_number ? `${r.vehicle_number}${r.vehicle_type ? " · " + r.vehicle_type : ""}` : short(r.vehicle_id)) },
          { label: "Status", key: "status", badge: true },
          { label: "Picked up", render: (r) => fmtDateTime(r.picked_up_at) }, { label: "Delivered", render: (r) => fmtDateTime(r.delivered_at) },
          { label: "Notes", render: (r) => r.notes || "—" },
        ]}
        fields={canCreate ? [{ name: "assignment_id", label: "Confirmed assignment", source: "assignment", required: true }] : []}
        create={canCreate ? (v) => api("/trips", { method: "POST", body: v }) : undefined}
        actions={(r) => [
          ...(NEXT[r.status] || []).map(([s, label]) => ({ label, tone: "gold", run: () => api(`/trips/${r.id}/status`, { method: "PATCH", body: { status: s } }), ok: label + " done" })),
          { label: "POD", open: () => setPod(r) },
          { label: "Notes", open: async (row, refresh) => { const n = await dialog.prompt("Trip notes", row.notes || ""); if (n !== null) api(`/trips/${row.id}/notes`, { method: "PATCH", body: { notes: n } }).then(refresh).catch((e) => window.alert(e.message)); } },
          ["ASSIGNED", "PICKUP_STARTED", "PICKED_UP"].includes(r.status) && canCreate && { label: "Cancel", run: () => api(`/trips/${r.id}/cancel`, { method: "PATCH" }), confirm: "Cancel this trip?" },
        ]}
      />
      {pod && <PodModal trip={pod} onClose={() => setPod(null)} />}
    </>
  );
}
