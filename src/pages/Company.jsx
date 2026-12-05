import React, { useEffect, useState } from "react";
import { api, rows } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Badge, Form, PageHead, Spinner, toInput, useToast } from "../ui.jsx";

const FIELDS = [
  { name: "company_name", label: "Company name", required: true, wide: true },
  { name: "company_type", label: "Company type", options: ["TRANSPORTER", "BROKER", "VENDOR"], required: true },
  { name: "registration_number", label: "Registration number" }, { name: "gst_number", label: "GST number" },
  { name: "phone", label: "Phone" }, { name: "email", label: "Email", type: "email" },
  { name: "address_line1", label: "Address line 1", wide: true }, { name: "address_line2", label: "Address line 2", wide: true },
  { name: "city", label: "City" }, { name: "state", label: "State" }, { name: "pincode", label: "Pincode" },
];

export default function Company() {
  const { user } = useAuth();
  const toast = useToast();
  const [co, setCo] = useState(undefined);
  const load = () => api("/companies/my").then((j) => setCo(rows(j)[0] || null)).catch(() => setCo(null));
  useEffect(() => { load(); }, []);
  if (co === undefined) return <Spinner />;

  return (
    <>
      <PageHead title="Company profile" sub={co ? "Keep your business details current." : "Set up your business to start posting freight."} />
      {co && <div className="notice">Verification: <Badge value={co.verification_status} /> &nbsp; Account: <Badge value={co.is_active ? "Active" : "Inactive"} /></div>}
      <div className="panel narrow">
        <Form key={co?.id || "new"} fields={FIELDS} submitLabel={co ? "Save changes" : "Create company"}
          initial={co ? Object.fromEntries(FIELDS.map((f) => [f.name, toInput(co[f.name])])) : { company_type: user.role === "BROKER" ? "BROKER" : "TRANSPORTER" }}
          onSubmit={async (v) => {
            if (co) await api(`/companies/${co.id}`, { method: "PUT", body: v });
            else await api("/companies", { method: "POST", body: v });
            toast(co ? "Company updated" : "Company created. Admin verification pending."); load();
          }} />
      </div>
    </>
  );
}
