import React from "react";
import { Link } from "react-router-dom";
import { Brand } from "./Auth.jsx";

const STEPS = ["Posted", "Assigned", "Pickup", "In transit", "Delivered", "Closed"];

export default function Landing() {
  return (
    <div className="landing">
      <header className="land-nav">
        <Brand light />
        <nav><Link to="/login" className="btn ghost">Sign in</Link><Link to="/register" className="btn primary">Get started</Link></nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <h1>Freight that moves<br />the way you <em>planned</em>.</h1>
          <p>Roadmate brings loads, bilty, drivers and proof of delivery into one quiet, precise workspace for transporters, brokers and drivers.</p>
          <div className="hero-cta"><Link to="/register" className="btn primary lg">Create your account</Link><Link to="/login" className="btn ghost lg">Sign in</Link></div>
        </div>
        <div className="hero-route" aria-hidden="true">
          <svg viewBox="0 0 520 420">
            <path id="r" className="route-line" d="M70 340 C 140 250, 120 170, 230 150 S 380 120, 450 70" />
            <path className="route-base" d="M70 340 C 140 250, 120 170, 230 150 S 380 120, 450 70" />
            <circle cx="70" cy="340" r="7" className="node" /><circle cx="450" cy="70" r="7" className="node end" />
            <text x="86" y="370">Jaipur</text><text x="396" y="52">Delhi</text>
          </svg>
          <div className="truck" />
          <div className="route-card"><small>FRG-2041</small><b>Marble · 12 T</b><span>In transit · ETA 6:40 pm</span></div>
        </div>
      </section>

      <section className="roles">
        {[["Transporters", "Run bilty, fleet, drivers and trips from a single desk, with verification and expiry alerts built in."],
          ["Brokers", "Post loads with route, vehicle and rate. See eligible capacity and follow every load to delivery."],
          ["Drivers", "See loads that fit your vehicle and route, accept offers, and update each trip step by step."]].map(([t, d]) => (
          <article key={t}><h3>{t}</h3><p>{d}</p></article>))}
      </section>

      <section className="lifecycle">
        <h2>One lifecycle, fully on record</h2>
        <ol>{STEPS.map((s) => <li key={s}>{s}</li>)}</ol>
        <p>Every status change keeps the actor and the time, so disputes end with a record instead of a phone call.</p>
      </section>

      <footer className="land-foot"><Brand light /><span>© Roadmate</span></footer>
    </div>
  );
}
