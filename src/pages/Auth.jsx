import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export function Brand({ light }) {
  return (
    <Link to="/" className={`brand ${light ? "light" : ""}`} aria-label="Roadmate home">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><path d="M5 25 L12 5 H18 L25 25" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/><path d="M15 9 V13 M15 17 V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
      <span>Roadmate</span>
    </Link>
  );
}

export default function Auth({ mode }) {
  const { user, login, register } = useAuth();
  const nav = useNavigate();
  const isLogin = mode === "login";
  const [f, setF] = useState({ role: "TRANSPORTER" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      if (isLogin) { await login(f.mobile, f.password); nav("/dashboard"); }
      else { const u = await register(f); nav(u.role === "DRIVER" ? "/dashboard" : "/company"); }
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };

  return (
    <div className="auth">
      <aside className="auth-art">
        <Brand light />
        <div>
          <h2>Every load, every mile, on record.</h2>
          <p>Freight, bilty, drivers and proof of delivery, managed from one calm workspace.</p>
        </div>
        <small>Roadmate transport platform</small>
      </aside>
      <main className="auth-form">
        <form onSubmit={submit}>
          <h1>{isLogin ? "Welcome back" : "Create your account"}</h1>
          <p className="muted">{isLogin ? "Sign in with your mobile number." : "Choose how you will use Roadmate."}</p>
          {!isLogin && (
            <>
              <div className="role-pick" role="radiogroup" aria-label="Account type">
                {[["TRANSPORTER", "Transporter", "Manage fleet, bilty and trips"], ["BROKER", "Broker", "Post loads and track them"], ["DRIVER", "Driver", "Find loads and run trips"]].map(([v, t, d]) => (
                  <button type="button" key={v} role="radio" aria-checked={f.role === v} className={f.role === v ? "on" : ""} onClick={() => setF({ ...f, role: v })}><b>{t}</b><small>{d}</small></button>
                ))}
              </div>
              <div className="form-grid">
                <label><span>First name <em>*</em></span><input required value={f.first_name || ""} onChange={set("first_name")} /></label>
                <label><span>Last name</span><input value={f.last_name || ""} onChange={set("last_name")} /></label>
              </div>
              <label><span>Email</span><input type="email" value={f.email || ""} onChange={set("email")} /></label>
            </>
          )}
          <label><span>Mobile number <em>*</em></span><input required inputMode="tel" autoComplete="tel" value={f.mobile || ""} onChange={set("mobile")} /></label>
          <label><span>Password <em>*</em></span><input required type="password" autoComplete={isLogin ? "current-password" : "new-password"} value={f.password || ""} onChange={set("password")} /></label>
          {err && <div className="form-error">{err}</div>}
          <button className="btn primary block" disabled={busy}>{busy ? "Please wait…" : isLogin ? "Sign in" : "Create account"}</button>
          <p className="switch">{isLogin ? <>New to Roadmate? <Link to="/register">Create an account</Link></> : <>Already registered? <Link to="/login">Sign in</Link></>}</p>
        </form>
      </main>
    </div>
  );
}
