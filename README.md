# Roadmate Frontend (React + Vite)

Backend: https://roadmate-backend-g1aa.onrender.com  (set in `.env` as VITE_API_URL)

## Chalane ke steps
```
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```
Deploy: Vercel / Netlify / Render Static Site par `dist` folder (SPA redirect files included).
Render free backend 30-60 sec mein wake hota hai, pehli request slow ho sakti hai.

## Roles aur pages
- Admin: dashboard, users, companies / drivers / vehicles verification, freight, bilty, assignments, trips, documents, locations, payments, reports, audit logs
- Transporter: company, freight, matching, assignments, trips (POD upload), bilty, drivers, vehicles, locations, documents, payments
- Broker: company, freight, matching, assignments, trips, bilty, locations, documents, payments
- Driver: available loads, offers (accept/reject), trips (status steps + POD), vehicle, documents, availability

## Flow
1. Transporter register -> Company profile banaye -> Admin verify kare
2. Locations add -> Freight create -> Publish
3. Matching page se driver + vehicle chun kar offer bhejo
4. Driver offer Accept kare -> Transporter Confirm -> Start trip
5. Driver pickup / in transit / delivered + POD upload -> Transporter close

## Naya driver / nayi company ka flow
**Nayi company (Transporter / Broker)**
1. Register -> seedha Company page khulta hai, profile banao.
2. Dashboard par "Getting started" checklist dikhti hai (company, admin verify, locations, vehicle, driver, freight).
3. Admin company / vehicle / driver ko verify karta hai. Sirf VERIFIED vehicle aur driver ko offer mil sakta hai.

**Naya driver**
1. Driver DRIVER role se register karta hai.
2. Transporter Drivers page par "Add driver" mein driver ka **mobile number** dalta hai (backend patch zaroori).
3. Admin licence verify karta hai, driver Home par "Available" set karta hai, phir loads aur offers aate hain.

## Backend patch
`backend-patch.zip` ke files apne backend mein copy karke redeploy karo (users bug fix, driver by mobile, vendors).
Vendors page ke liye `migrations/001_vendor_relationships.sql` ek baar MySQL par run karo.
