import React, { useEffect, useState } from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { api, rows } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Brand } from "./Auth.jsx";
import { DriverShell } from "./DriverApp.jsx";

const NAV = {
  ADMIN: [["/dashboard", "Dashboard"], ["/admin/users", "Users"], ["/admin/companies", "Companies"], ["/admin/drivers", "Driver verification"], ["/admin/vehicles", "Vehicle verification"],
    ["/freights", "Freight"], ["/bilties", "Bilty"], ["/assignments", "Assignments"], ["/trips", "Trips"], ["/documents", "Documents"], ["/locations", "Locations"], ["/payments", "Payments"], ["/admin/reports", "Reports"], ["/admin/audit", "Audit logs"]],
  TRANSPORTER: [["/dashboard", "Dashboard"], ["/company", "Company"], ["/freights", "Freight"], ["/matching", "Matching"], ["/assignments", "Assignments"], ["/trips", "Trips"], ["/bilties", "Bilty"],
    ["/drivers", "Drivers"], ["/vehicles", "Vehicles"], ["/vendors", "Vendors & brokers"], ["/locations", "Locations"], ["/documents", "Documents"], ["/payments", "Payments"], ["/reports", "Reports"]],
  BROKER: [["/dashboard", "Dashboard"], ["/company", "Company"], ["/freights", "Freight"], ["/assignments", "Assignments"], ["/trips", "Trips"], ["/bilties", "Bilty"],
    ["/vendors", "Linked transporters"], ["/locations", "Locations"], ["/documents", "Documents"], ["/payments", "Payments"], ["/reports", "Reports"]],
  DRIVER: [["/dashboard", "Dashboard"], ["/marketplace", "Available loads"], ["/assignments", "My offers"], ["/trips", "My trips"], ["/vehicles", "My vehicle"], ["/documents", "Documents"], ["/payments", "Payments"]],
};

export default function Layout() {
  const { user } = useAuth();
  if (user.role === "DRIVER") return <DriverShell />;
  return <AdminShell />;
}

function AdminShell() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    api("/notifications", { query: { limit: 30 } }).then((j) => setUnread(rows(j).filter((n) => !n.is_read).length)).catch(() => {});
  }, [loc.pathname]);

  return (
    <div className="shell">
      <aside className={`side ${open ? "open" : ""}`}>
        <Brand light />
        <nav>{NAV[user.role].map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => (isActive ? "on" : "")}>{label}</NavLink>)}</nav>
        <div className="side-foot">
          <Link to="/profile" className="me"><span className="avatar">{(user.first_name || "?")[0]}</span><span><b>{user.first_name} {user.last_name || ""}</b><small>{user.role.toLowerCase()}</small></span></Link>
          <button className="btn ghost sm" onClick={logout}>Sign out</button>
        </div>
      </aside>
      {open && <div className="veil" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
          <div className="spacer" />
          <Link to="/notifications" className="bell" aria-label={`Notifications, ${unread} unread`}>Notifications{unread > 0 && <b>{unread}</b>}</Link>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
