export const API = import.meta.env.VITE_API_URL || "https://roadmate-backend-g1aa.onrender.com/api/v1";

export const getToken = () => localStorage.getItem("rm_token");
export const setToken = (t) => (t ? localStorage.setItem("rm_token", t) : localStorage.removeItem("rm_token"));

async function parse(res) {
  let body = null;
  try { body = await res.json(); } catch { /* not json */ }
  if (res.status === 401 && getToken()) {
    setToken(null);
    localStorage.removeItem("rm_user");
    window.dispatchEvent(new Event("rm-logout"));
  }
  if (!res.ok || (body && body.success === false)) {
    const err = new Error((body && (body.message || body.error)) || `Request failed (${res.status})`);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

export async function api(path, { method = "GET", body, query, form } = {}) {
  const url = new URL(API + path);
  if (query) Object.entries(query).forEach(([k, v]) => v !== undefined && v !== "" && v !== null && url.searchParams.set(k, v));
  const headers = {};
  const t = getToken();
  if (t) headers.Authorization = `Bearer ${t}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
  try {
    return await parse(await fetch(url, { method, headers, body: payload }));
  } catch (e) {
    if (e instanceof TypeError) throw new Error("Server se connect nahi ho pa raha. Render server so raha ho sakta hai, 30-60 second baad dobara try karein.");
    throw e;
  }
}

// Pull the list out of any backend response shape.
export function rows(json) {
  if (!json) return [];
  if (Array.isArray(json)) return json;
  const d = json.data;
  if (Array.isArray(d)) return d;
  if (d && typeof d === "object") {
    for (const k of Object.keys(d)) if (Array.isArray(d[k]) && !["eligible_vehicles", "eligible_drivers"].includes(k)) return d[k];
    return [d];
  }
  for (const k of ["drivers", "vehicles", "freights", "bilties", "trips", "assignments", "notifications", "documents", "users", "companies", "logs", "payments", "locations"]) {
    if (Array.isArray(json[k])) return json[k];
  }
  return [];
}

export async function openProtectedFile(path) {
  const res = await fetch(API + path, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) throw new Error("File open nahi ho payi");
  const blob = await res.blob();
  window.open(URL.createObjectURL(blob), "_blank");
}

export const fmtDate = (v) => (v ? new Date(v).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");
export const fmtDateTime = (v) => (v ? new Date(v).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");
export const money = (v) => (v === null || v === undefined || v === "" ? "—" : "₹" + Number(v).toLocaleString("en-IN"));
export const short = (id) => (id ? String(id).slice(0, 8) : "—");

// Walk every page of a paginated endpoint (page size 100) so dropdowns are never cut short.
export async function fetchAll(path, query = {}, maxPages = 10) {
  let all = [];
  for (let page = 1; page <= maxPages; page++) {
    const j = await api(path, { query: { ...query, page, limit: 100 } });
    all = all.concat(rows(j));
    if (!j.pagination || page >= (j.pagination.totalPages || 1)) break;
  }
  return all;
}
