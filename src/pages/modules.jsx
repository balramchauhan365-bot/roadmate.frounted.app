import React from "react";
import { api, fmtDate, fmtDateTime, money, short } from "../api.js";
import Resource from "../Resource.jsx";
import { Badge } from "../ui.jsx";
import { useAuth } from "../auth.jsx";

export const VEHICLE_TYPES = ["TRUCK", "TRAILER", "DUMPER", "TANKER", "CONTAINER", "OTHER"];
const UNITS = ["KG", "TON", "QUINTAL"];
const VSTATUS = ["ACTIVE_AVAILABLE", "ASSIGNED", "IN_TRIP", "MAINTENANCE", "BLOCKED"];
const VERIFY = ["PENDING", "VERIFIED", "REJECTED"];
const FSTATUS = ["DRAFT", "PUBLISHED", "OFFERED", "ACCEPTED", "ASSIGNED", "PICKUP_STARTED", "PICKED_UP", "IN_TRANSIT", "DELIVERED", "CLOSED", "CANCELLED", "EXPIRED", "REJECTED"];
const route = (r) => <span className="route">{r.source_city || "—"} <i>→</i> {r.destination_city || "—"}</span>;
const loader = (path, extra) => (q) => api(path, { query: { ...extra, ...q } });
const body = (data) => ({ method: "POST", body: data });

/* ---------- Locations ---------- */
export function Locations() {
  return (
    <Resource server title="Locations" sub="Pickup and drop points used by freight and bilty." createLabel="Add location"
      load={loader("/locations")}
      columns={[
        { label: "Name", render: (r) => r.location_name || r.city },
        { label: "City", key: "city" }, { label: "State", key: "state" }, { label: "Pincode", key: "pincode" },
      ]}
      fields={[
        { name: "location_name", label: "Location name", placeholder: "Sitapura Industrial Area" },
        { name: "city", label: "City", required: true }, { name: "state", label: "State", required: true },
        { name: "address_line1", label: "Address line 1", wide: true }, { name: "address_line2", label: "Address line 2", wide: true },
        { name: "pincode", label: "Pincode" },
        { name: "latitude", label: "Latitude", type: "number" }, { name: "longitude", label: "Longitude", type: "number" },
      ]}
      create={(v) => api("/locations", body(v))}
      update={(r, v) => api(`/locations/${r.id}`, { method: "PUT", body: v })}
      remove={(r) => api(`/locations/${r.id}`, { method: "DELETE" })}
    />
  );
}

/* ---------- Drivers ---------- */
export function Drivers() {
  const { user } = useAuth();
  const admin = user.role === "ADMIN";
  return (
    <Resource title="Drivers" sub="Add, verify and manage the drivers in your fleet." createLabel="Add driver"
      load={loader("/drivers")} filters={[{ key: "availability_status", label: "Availability", options: ["AVAILABLE", "BUSY", "OFFLINE"] }]}
      columns={[
        { label: "Driver", render: (r) => [r.first_name, r.last_name].filter(Boolean).join(" ") || <span className="mono">{short(r.user_id)}</span> },
        { label: "Mobile", render: (r) => r.mobile || "—" },
        { label: "Licence", key: "license_number" }, { label: "Licence expiry", render: (r) => fmtDate(r.license_expiry) },
        { label: "City", render: (r) => [r.city, r.state].filter(Boolean).join(", ") || "—" },
        { label: "Availability", key: "availability_status", badge: true },
        { label: "Verification", key: "verification_status", badge: true },
        { label: "Active", render: (r) => <Badge value={r.is_active ? "Active" : "Inactive"} /> },
      ]}
      fields={[
        { name: "mobile", label: "Driver's mobile number", required: true, createOnly: true, wide: true, hint: "The driver must first register on Roadmate as a Driver. Then enter their mobile number here and we will find the account." },
        { name: "company_id", label: "Company", source: "company", required: true, createOnly: true },
        { name: "license_number", label: "Licence number", required: true },
        { name: "license_expiry", label: "Licence expiry", type: "date" }, { name: "date_of_birth", label: "Date of birth", type: "date" },
        { name: "address", label: "Address", wide: true }, { name: "city", label: "City" }, { name: "state", label: "State" },
        { name: "preferred_routes", label: "Preferred routes", placeholder: "Jaipur - Delhi" }, { name: "preferred_regions", label: "Preferred regions" },
      ]}
      create={(v) => api("/drivers", body(v))}
      update={(r, v) => api(`/drivers/${r.id}`, { method: "PUT", body: v })}
      remove={user.role !== "DRIVER" ? (r) => api(`/drivers/${r.id}`, { method: "DELETE" }) : undefined}
      actions={(r) => [
        { label: r.availability_status === "AVAILABLE" ? "Set busy" : "Set available", run: () => api(`/drivers/${r.id}/availability`, { method: "PATCH", body: { availability_status: r.availability_status === "AVAILABLE" ? "BUSY" : "AVAILABLE" } }) },
        admin && { label: "Verify", tone: "gold", run: () => api(`/drivers/${r.id}/verification`, { method: "PATCH", body: { verification_status: "VERIFIED" } }), ok: "Driver verified" },
        admin && { label: "Reject", run: () => api(`/drivers/${r.id}/verification`, { method: "PATCH", body: { verification_status: "REJECTED" } }), ok: "Driver rejected" },
        { label: r.is_active ? "Deactivate" : "Activate", run: () => api(`/drivers/${r.id}/status`, { method: "PATCH", body: { is_active: !r.is_active } }) },
      ]}
    />
  );
}

/* ---------- Vehicles ---------- */
export function Vehicles() {
  const { user } = useAuth();
  const admin = user.role === "ADMIN";
  return (
    <Resource title="Vehicles" sub="Your fleet, capacity, documents and status." createLabel="Add vehicle"
      load={loader("/vehicles")}
      filters={[{ key: "status", label: "Status", options: VSTATUS }, { key: "verification_status", label: "Verification", options: VERIFY }]}
      columns={[
        { label: "Vehicle no.", render: (r) => <strong>{r.vehicle_number}</strong> }, { label: "Type", key: "vehicle_type" },
        { label: "Capacity", render: (r) => (r.capacity ? `${r.capacity} ${r.capacity_unit || ""}` : "—") },
        { label: "Insurance expiry", render: (r) => fmtDate(r.insurance_expiry) }, { label: "Fitness expiry", render: (r) => fmtDate(r.fitness_expiry) },
        { label: "Status", key: "status", badge: true }, { label: "Verification", key: "verification_status", badge: true },
      ]}
      fields={[
        { name: "company_id", label: "Company", source: "company", required: true, createOnly: true },
        { name: "driver_id", label: "Assigned driver", source: "driver" },
        { name: "vehicle_number", label: "Vehicle number", required: true, placeholder: "RJ14 GA 1234" },
        { name: "vehicle_type", label: "Vehicle type", options: VEHICLE_TYPES, required: true },
        { name: "capacity", label: "Capacity", type: "number" }, { name: "capacity_unit", label: "Capacity unit", options: UNITS },
        { name: "registration_number", label: "Registration number" }, { name: "registration_expiry", label: "Registration expiry", type: "date" },
        { name: "insurance_number", label: "Insurance number" }, { name: "insurance_expiry", label: "Insurance expiry", type: "date" },
        { name: "fitness_expiry", label: "Fitness expiry", type: "date" }, { name: "permit_expiry", label: "Permit expiry", type: "date" },
      ]}
      create={(v) => api("/vehicles", body(v))}
      update={(r, v) => api(`/vehicles/${r.id}`, { method: "PUT", body: v })}
      remove={user.role !== "DRIVER" ? (r) => api(`/vehicles/${r.id}`, { method: "DELETE" }) : undefined}
      actions={(r) => [
        user.role !== "DRIVER" && { label: r.status === "MAINTENANCE" ? "Back in service" : "Maintenance", run: () => api(`/vehicles/${r.id}/status`, { method: "PATCH", body: { status: r.status === "MAINTENANCE" ? "ACTIVE_AVAILABLE" : "MAINTENANCE" } }) },
        admin && { label: "Verify", tone: "gold", run: () => api(`/vehicles/${r.id}/verify`, { method: "PATCH", body: { verification_status: "VERIFIED" } }), ok: "Vehicle verified" },
        admin && { label: "Reject", run: () => api(`/vehicles/${r.id}/verify`, { method: "PATCH", body: { verification_status: "REJECTED" } }) },
      ]}
    />
  );
}

/* ---------- Freights ---------- */
export function Freights() {
  return (
    <Resource title="Freight" sub="Post loads, publish them to eligible drivers and follow each one to delivery." createLabel="New freight"
      load={loader("/freights")} filters={[{ key: "status", label: "Status", options: FSTATUS }, { key: "vehicle_type", label: "Vehicle", options: VEHICLE_TYPES }]}
      columns={[
        { label: "Freight ID", render: (r) => <span className="mono">{r.freight_id || short(r.id)}</span> },
        { label: "Route", render: route }, { label: "Vehicle", key: "vehicle_type" }, { label: "Goods", key: "goods_type" },
        { label: "Load", render: (r) => (r.required_capacity ? `${r.required_capacity} ${r.capacity_unit || ""}` : "—") },
        { label: "Pickup", render: (r) => fmtDateTime(r.pickup_start) }, { label: "Rate", render: (r) => money(r.rate ?? r.fare) },
        { label: "Status", key: "status", badge: true },
      ]}
      fields={[
        { name: "company_id", label: "Company", source: "company", required: true, createOnly: true },
        { name: "goods_type", label: "Goods type", required: true, placeholder: "Marble, FMCG, Steel…" },
        { name: "source_location_id", label: "Pickup location", source: "location", required: true },
        { name: "destination_location_id", label: "Drop location", source: "location", required: true },
        { name: "pickup_start", label: "Pickup from", type: "datetime" }, { name: "pickup_end", label: "Pickup until", type: "datetime" },
        { name: "vehicle_type", label: "Vehicle type", options: VEHICLE_TYPES, required: true },
        { name: "required_capacity", label: "Required capacity", type: "number" }, { name: "capacity_unit", label: "Capacity unit", options: UNITS },
        { name: "packages", label: "Packages", type: "number" }, { name: "rate", label: "Rate (₹)", type: "number" },
        { name: "fare", label: "Fare (₹)", type: "number" },
        { name: "source_radius_km", label: "Pickup radius (km)", type: "number" }, { name: "destination_radius_km", label: "Drop radius (km)", type: "number" },
        { name: "description", label: "Notes", type: "textarea" },
      ]}
      create={(v) => api("/freights", body(v))}
      update={(r, v) => api(`/freights/${r.id}`, { method: "PUT", body: v })}
      remove={(r) => api(`/freights/${r.id}`, { method: "DELETE" })}
      actions={(r) => [
        r.status === "DRAFT" && { label: "Publish", tone: "gold", run: () => api(`/freights/${r.id}/publish`, { method: "PATCH" }), ok: "Freight published to drivers" },
        !["CANCELLED", "CLOSED", "DELIVERED", "EXPIRED"].includes(r.status) && { label: "Cancel", run: () => api(`/freights/${r.id}/cancel`, { method: "PATCH" }), confirm: "Cancel this freight?", ok: "Freight cancelled" },
        r.status === "DELIVERED" && { label: "Close", run: () => api(`/freights/${r.id}/status`, { method: "PATCH", body: { status: "CLOSED" } }), ok: "Freight closed" },
      ]}
    />
  );
}

/* ---------- Bilty ---------- */
function printBilty(b) {
  const esc = (v) => String(v ?? "—").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const row = (k, v) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`;
  const total = Number(b.freight_charge || 0) + Number(b.other_charges || 0);
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(`<!doctype html><title>Bilty ${esc(b.bilty_number)}</title>
  <style>body{font-family:Arial,sans-serif;padding:32px;color:#111}h1{margin:0 0 4px}small{color:#555}
  table{width:100%;border-collapse:collapse;margin-top:18px}th,td{border:1px solid #bbb;padding:8px 10px;text-align:left;font-size:14px}th{width:34%;background:#f4f1ea}
  .sig{display:flex;justify-content:space-between;margin-top:60px}.sig div{border-top:1px solid #111;padding-top:6px;width:30%;text-align:center;font-size:13px}</style>
  <h1>BILTY / CONSIGNMENT NOTE</h1><small>No. ${esc(b.bilty_number)} · ${new Date(b.created_at || Date.now()).toLocaleDateString("en-IN")} · Status: ${esc(b.status)}</small>
  <table>${row("Consignor", b.consignor_name)}${row("Consignee", b.consignee_name)}${row("From", b.pickup_city || b.pickup_location_name)}${row("To", b.destination_city || b.destination_location_name)}
  ${row("Goods", b.goods_type)}${row("Packages", b.packages)}${row("Weight", b.weight ? b.weight + " " + (b.weight_unit || "") : "")}${row("Declared value", b.declared_value)}
  ${row("Vehicle", b.vehicle_number)}${row("Driver", [b.driver_first_name, b.driver_last_name].filter(Boolean).join(" "))}
  ${row("Freight charge", b.freight_charge)}${row("Other charges", b.other_charges)}${row("Total", total || "")}</table>
  <div class="sig"><div>Consignor</div><div>Driver</div><div>Consignee</div></div>
  <script>window.onload=()=>window.print()</script>`);
  w.document.close();
}
export function Bilties() {
  return (
    <Resource title="Bilty" sub="Consignment notes with consignor, consignee, goods and charges." createLabel="New bilty"
      load={loader("/bilties")} filters={[{ key: "status", label: "Status", options: ["DRAFT", "ASSIGNED", "IN_TRANSIT", "DELIVERED", "CLOSED", "CANCELLED"] }]}
      columns={[
        { label: "Bilty no.", render: (r) => <span className="mono">{r.bilty_number}</span> },
        { label: "Consignor", key: "consignor_name" }, { label: "Consignee", key: "consignee_name" }, { label: "Goods", key: "goods_type" },
        { label: "Weight", render: (r) => (r.weight ? `${r.weight} ${r.weight_unit || ""}` : "—") },
        { label: "Freight charge", render: (r) => money(r.freight_charge) }, { label: "Status", key: "status", badge: true },
      ]}
      fields={[
        { name: "company_id", label: "Company", source: "company", required: true, createOnly: true },
        { name: "freight_id", label: "Linked freight", source: "freight", createOnly: true },
        { name: "consignor_name", label: "Consignor", required: true }, { name: "consignee_name", label: "Consignee", required: true },
        { name: "pickup_location_id", label: "Pickup location", source: "location", required: true },
        { name: "destination_location_id", label: "Destination", source: "location", required: true },
        { name: "vehicle_id", label: "Vehicle", source: "vehicle" }, { name: "driver_id", label: "Driver", source: "driver" },
        { name: "goods_type", label: "Goods description", required: true, wide: true },
        { name: "packages", label: "Packages", type: "number" },
        { name: "weight", label: "Weight", type: "number" }, { name: "weight_unit", label: "Weight unit", options: UNITS },
        { name: "declared_value", label: "Declared value (₹)", type: "number" }, { name: "freight_charge", label: "Freight charge (₹)", type: "number" },
        { name: "other_charges", label: "Other charges (₹)", type: "number" },
      ]}
      createInitial={{ weight_unit: "KG" }}
      create={(v) => api("/bilties", body(v))}
      update={(r, v) => api(`/bilties/${r.id}`, { method: "PUT", body: v })}
      remove={(r) => api(`/bilties/${r.id}`, { method: "DELETE" })}
      actions={(r) => [
        { label: "Print", open: () => printBilty(r) },
        r.status === "DRAFT" && { label: "Mark assigned", run: () => api(`/bilties/${r.id}/status`, { method: "PATCH", body: { status: "ASSIGNED" } }) },
        r.status === "ASSIGNED" && { label: "In transit", run: () => api(`/bilties/${r.id}/status`, { method: "PATCH", body: { status: "IN_TRANSIT" } }) },
        r.status === "IN_TRANSIT" && { label: "Delivered", run: () => api(`/bilties/${r.id}/status`, { method: "PATCH", body: { status: "DELIVERED" } }) },
        r.status === "DELIVERED" && { label: "Close", tone: "gold", run: () => api(`/bilties/${r.id}/status`, { method: "PATCH", body: { status: "CLOSED" } }), ok: "Bilty closed" },
        !["CLOSED", "CANCELLED"].includes(r.status) && { label: "Cancel", run: () => api(`/bilties/${r.id}/status`, { method: "PATCH", body: { status: "CANCELLED" } }), confirm: "Cancel this bilty?" },
      ]}
    />
  );
}

/* ---------- Assignments ---------- */
export function Assignments({ navigate }) {
  const { user } = useAuth();
  const canManage = user.role !== "DRIVER";
  return (
    <Resource title="Assignments" sub={user.role === "DRIVER" ? "Offers sent to you. Accept to lock the load." : "Which driver and vehicle is carrying which load."}
      load={loader("/assignments")} filters={[{ key: "status", label: "Status", options: ["OFFERED", "REQUESTED", "ACCEPTED", "ASSIGNED", "REJECTED", "CANCELLED", "COMPLETED"] }]}
      columns={[
        { label: "Freight", render: (r) => <span className="mono">{r.freight_number || short(r.freight_id)}</span> },
        { label: "Route", render: (r) => (r.source_city ? route(r) : r.company_name || "—") },
        { label: "Driver", render: (r) => [r.driver_first_name, r.driver_last_name].filter(Boolean).join(" ") || short(r.driver_id) },
        { label: "Vehicle", render: (r) => (r.vehicle_number ? `${r.vehicle_number}${r.vehicle_type ? " · " + r.vehicle_type : ""}` : short(r.vehicle_id)) },
        { label: "Load", render: (r) => (r.required_capacity ? `${r.required_capacity} ${r.capacity_unit || ""}` : "—") },
        { label: "Status", key: "status", badge: true }, { label: "Created", render: (r) => fmtDateTime(r.created_at) },
      ]}
      extraHead={canManage && <button className="btn ghost" onClick={() => navigate("/matching")}>Find matches</button>}
      actions={(r) => [
        ["OFFERED", "REQUESTED"].includes(r.status) && { label: "Accept", tone: "gold", run: () => api(`/assignments/${r.id}/accept`, { method: "PATCH" }), ok: "Assignment accepted" },
        ["OFFERED", "REQUESTED"].includes(r.status) && { label: "Reject", run: () => api(`/assignments/${r.id}/reject`, { method: "PATCH" }) },
        canManage && r.status === "ACCEPTED" && { label: "Confirm", tone: "gold", run: () => api(`/assignments/${r.id}/status`, { method: "PATCH", body: { status: "ASSIGNED" } }), ok: "Assignment confirmed" },
        canManage && r.status === "ASSIGNED" && { label: "Start trip", tone: "gold", run: () => api("/trips", body({ assignment_id: r.id })), ok: "Trip created" },
        !["CANCELLED", "REJECTED", "COMPLETED"].includes(r.status) && { label: "Cancel", run: () => api(`/assignments/${r.id}/cancel`, { method: "PATCH" }), confirm: "Cancel this assignment?" },
      ]}
    />
  );
}

/* ---------- Documents ---------- */
export function Documents() {
  const { user } = useAuth();
  const admin = user.role === "ADMIN";
  return (
    <Resource title="Documents" sub="Licences, RC, insurance, bilty copies and proof of delivery." createLabel="Add document"
      load={loader("/documents")}
      columns={[
        { label: "Type", key: "document_type" }, { label: "Linked to", render: (r) => `${r.entity_type} · ${short(r.entity_id)}` },
        { label: "File", render: (r) => <a href={r.file_url} target="_blank" rel="noreferrer">{r.file_name}</a> },
        { label: "Number", key: "document_number" }, { label: "Expiry", render: (r) => fmtDate(r.expiry_date) },
        { label: "Verification", key: "verification_status", badge: true },
      ]}
      fields={[
        { name: "document_type", label: "Document type", required: true, placeholder: "LICENSE, RC, INSURANCE, PERMIT…" },
        { name: "entity_type", label: "Belongs to", options: ["USER", "COMPANY", "DRIVER", "VEHICLE", "FREIGHT", "BILTY", "TRIP"], required: true },
        { name: "entity_id", label: "Record ID", required: true, hint: "The ID of the driver, vehicle or bilty this document belongs to." },
        { name: "file_name", label: "File name", required: true }, { name: "file_url", label: "File link (URL)", required: true, wide: true },
        { name: "file_type", label: "File type", placeholder: "pdf / jpg" }, { name: "document_number", label: "Document number" },
        { name: "issue_date", label: "Issue date", type: "date" }, { name: "expiry_date", label: "Expiry date", type: "date" },
      ]}
      create={(v) => api("/documents", body(v))}
      remove={(r) => api(`/documents/${r.id}`, { method: "DELETE" })}
      actions={(r) => admin && r.verification_status === "PENDING" ? [
        { label: "Verify", tone: "gold", run: () => api(`/documents/${r.id}/verify`, { method: "PATCH", body: { verification_status: "VERIFIED" } }) },
        { label: "Reject", run: () => api(`/documents/${r.id}/verify`, { method: "PATCH", body: { verification_status: "REJECTED" } }) },
      ] : []}
    />
  );
}

/* ---------- Payments ---------- */
export function Payments() {
  const { user } = useAuth();
  return (
    <Resource paged pageSize={20} title="Payments" sub="Payment records against freight and trips. Records only, no money moves yet." createLabel="Record payment"
      load={loader("/payments")}
      columns={[
        { label: "Payment", render: (r) => <span className="mono">{short(r.id)}</span> }, { label: "For", render: (r) => `${r.reference_type} · ${short(r.reference_id)}` },
        { label: "Amount", render: (r) => <strong>{money(r.amount)}</strong> }, { label: "Method", key: "payment_method" },
        { label: "Transaction", key: "transaction_id" }, { label: "Status", key: "status", badge: true }, { label: "Date", render: (r) => fmtDate(r.created_at) },
      ]}
      fields={[
        { name: "reference_type", label: "Payment for", options: ["FREIGHT", "BILTY", "TRIP", "ASSIGNMENT"], required: true },
        { name: "reference_id", label: "Record ID", required: true }, { name: "amount", label: "Amount (₹)", type: "number", required: true },
        { name: "payee_company_id", label: "Payee company ID" }, { name: "payee_user_id", label: "Payee user ID", hint: "Provide a payee company or a payee user (at least one)." },
        { name: "payment_method", label: "Method", options: ["CASH", "UPI", "BANK_TRANSFER", "CHEQUE"] }, { name: "transaction_id", label: "Transaction ID" },
        { name: "notes", label: "Notes", type: "textarea" },
      ]}
      create={user.role !== "DRIVER" ? (v) => api("/payments", body(v)) : undefined}
    />
  );
}

/* ---------- Notifications ---------- */
export function Notifications() {
  return (
    <Resource paged pageSize={20} title="Notifications" sub="Freight, assignment, trip and verification updates."
      load={loader("/notifications")}
      extraHead={<button className="btn ghost" onClick={() => api("/notifications/read-all", { method: "PATCH" }).then(() => window.location.reload())}>Mark all read</button>}
      columns={[
        { label: "", render: (r) => <span className={`dot ${r.is_read ? "" : "on"}`} aria-label={r.is_read ? "Read" : "Unread"} /> },
        { label: "Title", render: (r) => <strong>{r.title}</strong> }, { label: "Message", key: "message" }, { label: "When", render: (r) => fmtDateTime(r.created_at) },
      ]}
      actions={(r) => [!r.is_read && { label: "Mark read", run: () => api(`/notifications/${r.id}/read`, { method: "PATCH" }) }]}
      remove={(r) => api(`/notifications/${r.id}`, { method: "DELETE" })}
    />
  );
}

/* ================= ADMIN ================= */
const adminLoad = (p) => (q) => api(`/admin/${p}`, { query: q });
const adminVerify = (kind, r, status) => api(`/admin/${kind}/${r.id}/verify`, { method: "PATCH", body: { verification_status: status } });

export const AdminUsers = () => (
  <Resource title="Users" sub="Every account on the platform." load={(q) => api("/users", { query: q })}
    columns={[
      { label: "Name", render: (r) => [r.first_name, r.last_name].filter(Boolean).join(" ") }, { label: "Mobile", key: "mobile" }, { label: "Email", render: (r) => r.email || "—" },
      { label: "Role", key: "role", badge: true }, { label: "Status", render: (r) => <Badge value={r.is_active ? "Active" : "Inactive"} /> }, { label: "Joined", render: (r) => fmtDate(r.created_at) },
    ]}
    actions={(r) => [{ label: r.is_active ? "Deactivate" : "Activate", run: () => api(`/users/${r.id}/status`, { method: "PATCH", body: { isActive: !r.is_active } }) }]}
    remove={(r) => api(`/users/${r.id}`, { method: "DELETE" })}
  />
);

export const AdminCompanies = () => (
  <Resource server title="Companies" sub="Verify transporters, brokers and vendors." load={adminLoad("companies")} filters={[{ key: "verification_status", label: "Verification", options: VERIFY }]}
    columns={[
      { label: "Company", render: (r) => <strong>{r.company_name}</strong> }, { label: "Type", key: "company_type" }, { label: "GST", key: "gst_number" },
      { label: "City", render: (r) => [r.city, r.state].filter(Boolean).join(", ") }, { label: "Verification", key: "verification_status", badge: true },
      { label: "Active", render: (r) => <Badge value={r.is_active ? "Active" : "Inactive"} /> },
    ]}
    actions={(r) => [
      { label: "Verify", tone: "gold", run: () => adminVerify("companies", r, "VERIFIED"), ok: "Company verified" },
      { label: "Reject", run: () => adminVerify("companies", r, "REJECTED") },
      { label: r.is_active ? "Deactivate" : "Activate", run: () => api(`/companies/${r.id}/status`, { method: "PATCH", body: { is_active: !r.is_active } }) },
    ]}
  />
);

export const AdminDrivers = () => (
  <Resource server title="Driver verification" sub="Approve drivers before they can receive loads." load={adminLoad("drivers")} filters={[{ key: "verification_status", label: "Verification", options: VERIFY }]}
    columns={[
      { label: "Driver", render: (r) => [r.first_name, r.last_name].filter(Boolean).join(" ") || short(r.user_id) }, { label: "Mobile", key: "mobile" }, { label: "Licence", key: "license_number" },
      { label: "Expiry", render: (r) => fmtDate(r.license_expiry) }, { label: "Availability", key: "availability_status", badge: true }, { label: "Verification", key: "verification_status", badge: true },
    ]}
    actions={(r) => [{ label: "Verify", tone: "gold", run: () => adminVerify("drivers", r, "VERIFIED"), ok: "Driver verified" }, { label: "Reject", run: () => adminVerify("drivers", r, "REJECTED") }]}
  />
);

export const AdminVehicles = () => (
  <Resource server title="Vehicle verification" sub="Approve vehicles for marketplace matching." load={adminLoad("vehicles")} filters={[{ key: "verification_status", label: "Verification", options: VERIFY }]}
    columns={[
      { label: "Vehicle no.", render: (r) => <strong>{r.vehicle_number}</strong> }, { label: "Type", key: "vehicle_type" }, { label: "Capacity", render: (r) => (r.capacity ? `${r.capacity} ${r.capacity_unit || ""}` : "—") },
      { label: "Status", key: "status", badge: true }, { label: "Verification", key: "verification_status", badge: true },
    ]}
    actions={(r) => [{ label: "Verify", tone: "gold", run: () => adminVerify("vehicles", r, "VERIFIED"), ok: "Vehicle verified" }, { label: "Reject", run: () => adminVerify("vehicles", r, "REJECTED") }]}
  />
);

export const AdminFreights = () => (
  <Resource server title="All freight" sub="Platform-wide freight monitoring." load={adminLoad("freights")} filters={[{ key: "status", label: "Status", options: FSTATUS }]}
    columns={[
      { label: "Freight ID", render: (r) => <span className="mono">{r.freight_id || short(r.id)}</span> }, { label: "Vehicle", key: "vehicle_type" }, { label: "Goods", key: "goods_type" },
      { label: "Rate", render: (r) => money(r.rate ?? r.fare) }, { label: "Pickup", render: (r) => fmtDateTime(r.pickup_start) }, { label: "Status", key: "status", badge: true },
    ]}
  />
);
export const AdminBilties = () => (
  <Resource server title="All bilties" sub="Platform-wide bilty monitoring." load={adminLoad("bilties")} filters={[{ key: "status", label: "Status", options: ["DRAFT", "ASSIGNED", "IN_TRANSIT", "DELIVERED", "CLOSED", "CANCELLED"] }]}
    columns={[
      { label: "Bilty no.", render: (r) => <span className="mono">{r.bilty_number}</span> }, { label: "Consignor", key: "consignor_name" }, { label: "Consignee", key: "consignee_name" },
      { label: "Goods", key: "goods_type" }, { label: "Charge", render: (r) => money(r.freight_charge) }, { label: "Status", key: "status", badge: true },
    ]}
  />
);
export const AdminAssignments = () => (
  <Resource server title="All assignments" sub="Every driver-to-freight assignment." load={adminLoad("assignments")}
    columns={[
      { label: "Assignment", render: (r) => <span className="mono">{short(r.id)}</span> }, { label: "Freight", render: (r) => <span className="mono">{short(r.freight_id)}</span> },
      { label: "Driver", render: (r) => <span className="mono">{short(r.driver_id)}</span> }, { label: "Vehicle", render: (r) => <span className="mono">{short(r.vehicle_id)}</span> },
      { label: "Status", key: "status", badge: true }, { label: "Created", render: (r) => fmtDateTime(r.created_at) },
    ]}
  />
);
export const AdminAudit = () => (
  <Resource server title="Audit logs" sub="Who did what, and when." load={adminLoad("audit-logs")}
    columns={[
      { label: "When", render: (r) => fmtDateTime(r.created_at) }, { label: "Actor", render: (r) => [r.actor_first_name, r.actor_last_name].filter(Boolean).join(" ") || r.actor_mobile || "System" },
      { label: "Action", render: (r) => <strong>{r.action}</strong> }, { label: "Entity", render: (r) => `${r.entity_type} · ${short(r.entity_id)}` },
    ]}
  />
);

/* ---------- Vendors / Brokers ---------- */
export function Vendors() {
  const { user } = useAuth();
  const isT = user.role === "TRANSPORTER";
  return (
    <Resource title={isT ? "Vendors & brokers" : "Linked transporters"}
      sub={isT ? "Brokers and vendors you work with. They see only the loads and assignments you share with them." : "Transporters who have linked your company."}
      createLabel="Link vendor" load={loader("/vendors")}
      columns={[
        { label: "Company", render: (r) => <strong>{r.company_name || "—"}</strong> }, { label: "Type", key: "company_type", badge: true },
        { label: "GST", render: (r) => r.gst_number || "—" }, { label: "Phone", render: (r) => r.phone || "—" },
        { label: "City", render: (r) => [r.city, r.state].filter(Boolean).join(", ") || "—" },
        { label: "Verified", key: "company_verification", badge: true }, { label: "Link", key: "status", badge: true }, { label: "Notes", render: (r) => r.notes || "—" },
      ]}
      fields={isT ? [
        { name: "gst_number", label: "Vendor's GST number", hint: "Enter the GST number or phone. The vendor must already have a company profile on Roadmate." },
        { name: "phone", label: "Vendor company phone" }, { name: "notes", label: "Notes", type: "textarea" },
      ] : []}
      create={isT ? (v) => api("/vendors", body(v)) : undefined}
      actions={(r) => isT ? [{ label: r.status === "BLOCKED" ? "Unblock" : "Block", run: () => api(`/vendors/${r.id}`, { method: "PATCH", body: { status: r.status === "BLOCKED" ? "ACTIVE" : "BLOCKED" } }) }] : []}
      remove={isT ? (r) => api(`/vendors/${r.id}`, { method: "DELETE" }) : undefined}
    />
  );
}
