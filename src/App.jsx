import React, { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Layout from "./pages/Layout.jsx";
import Landing from "./pages/Landing.jsx";
import Auth from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Company from "./pages/Company.jsx";
import Matching from "./pages/Matching.jsx";
import Trips from "./pages/Trips.jsx";
import Profile from "./pages/Profile.jsx";
import Reports from "./pages/Reports.jsx";
import Health from "./pages/Health.jsx";
import ReportsLite from "./pages/ReportsLite.jsx";
import { DriverHome, DriverLoads, DriverOffers, DriverTrips, DriverMe } from "./pages/DriverApp.jsx";
import * as M from "./pages/modules.jsx";

function Guard({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}
function Role({ roles, children }) {
  const { user } = useAuth();
  return roles.includes(user.role) ? children : <Navigate to="/dashboard" replace />;
}
const AssignmentsPage = () => { const nav = useNavigate(); return <M.Assignments navigate={nav} />; };

const TITLES = { dashboard: "Dashboard", company: "Company", freights: "Freight", matching: "Matching", assignments: "Assignments", trips: "Trips", bilties: "Bilty", drivers: "Drivers", vehicles: "Vehicles", vendors: "Vendors", locations: "Locations", documents: "Documents", payments: "Payments", reports: "Reports", notifications: "Notifications", profile: "Profile", marketplace: "Loads", users: "Users", audit: "Audit logs", login: "Sign in", register: "Create account" };

export default function App() {
  const { user } = useAuth();
  const role = user?.role;
  const loc = useLocation();
  useEffect(() => { const seg = loc.pathname.split("/").filter(Boolean).pop(); document.title = (TITLES[seg] ? TITLES[seg] + " | " : "") + "Roadmate"; window.scrollTo(0, 0); }, [loc.pathname]);
  const R = (roles, el) => <Role roles={roles}>{el}</Role>;
  const ALL = ["ADMIN", "TRANSPORTER", "BROKER", "DRIVER"];
  const OPS = ["ADMIN", "TRANSPORTER", "BROKER"];
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <Landing />} />
      <Route path="/health" element={<Health />} />
      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/register" element={<Auth mode="register" />} />
      <Route element={<Guard><Layout /></Guard>}>
        <Route path="/dashboard" element={role === "DRIVER" ? <DriverHome /> : <Dashboard />} />
        <Route path="/profile" element={role === "DRIVER" ? <DriverMe /> : <Profile />} />
        <Route path="/notifications" element={<M.Notifications />} />
        <Route path="/company" element={R(["TRANSPORTER", "BROKER"], <Company />)} />
        <Route path="/freights" element={R(OPS, <M.Freights />)} />
        <Route path="/matching" element={R(["ADMIN", "TRANSPORTER"], <Matching />)} />
        <Route path="/bilties" element={R(OPS, <M.Bilties />)} />
        <Route path="/locations" element={R(OPS, <M.Locations />)} />
        <Route path="/drivers" element={R(["TRANSPORTER", "ADMIN"], <M.Drivers />)} />
        <Route path="/vehicles" element={R(["TRANSPORTER", "ADMIN", "DRIVER"], <M.Vehicles />)} />
        <Route path="/marketplace" element={R(["DRIVER"], <DriverLoads />)} />
        <Route path="/vendors" element={R(["TRANSPORTER", "BROKER"], <M.Vendors />)} />
        <Route path="/reports" element={R(["TRANSPORTER", "BROKER"], <ReportsLite />)} />
        <Route path="/assignments" element={R(ALL, role === "DRIVER" ? <DriverOffers /> : <AssignmentsPage />)} />
        <Route path="/trips" element={R(ALL, role === "DRIVER" ? <DriverTrips /> : <Trips />)} />
        <Route path="/documents" element={R(ALL, <M.Documents />)} />
        <Route path="/payments" element={R(ALL, <M.Payments />)} />
        <Route path="/admin/users" element={R(["ADMIN"], <M.AdminUsers />)} />
        <Route path="/admin/companies" element={R(["ADMIN"], <M.AdminCompanies />)} />
        <Route path="/admin/drivers" element={R(["ADMIN"], <M.AdminDrivers />)} />
        <Route path="/admin/vehicles" element={R(["ADMIN"], <M.AdminVehicles />)} />
        <Route path="/admin/reports" element={R(["ADMIN"], <Reports />)} />
        <Route path="/admin/audit" element={R(["ADMIN"], <M.AdminAudit />)} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
