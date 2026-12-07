import React, { useCallback, useEffect, useMemo, useState } from "react";
import { rows as pickRows } from "./api.js";
import { Badge, Empty, Form, Modal, PageHead, Spinner, toInput, useDialog, useToast } from "./ui.jsx";

/**
 * Config-driven data page: list + search + filters + create/edit modal + row actions.
 * One component powers almost every module so the whole app stays consistent.
 */
export default function Resource({
  title, sub, load, columns, fields = [], create, update, remove, actions, filters = [],
  server = false, paged = false, pageSize = 10, createLabel = "Add new", extraHead, emptyText, createInitial = {},
}) {
  const toast = useToast();
  const dialog = useDialog();
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [fv, setFv] = useState({});
  const [modal, setModal] = useState(null); // {mode:'create'|'edit', row}

  const paginated = server || paged;
  const query = useMemo(() => ({ ...fv, ...(paginated ? { page, limit: pageSize } : {}), ...(server && q ? { search: q } : {}) }), [fv, page, q, server, paginated, pageSize]);

  const refresh = useCallback(async () => {
    setErr("");
    try {
      const json = await load(query);
      setData(pickRows(json));
      setMeta(json?.pagination || null);
    } catch (e) { setErr(e.message); setData([]); }
  }, [load, query]);

  useEffect(() => {
    setData(null);
    const t = setTimeout(refresh, server && q ? 350 : 0);
    return () => clearTimeout(t);
  }, [refresh, server, q]);

  const view = useMemo(() => {
    if (!data) return null;
    if (server || !q) return data;
    const n = q.toLowerCase();
    return data.filter((r) => JSON.stringify(r).toLowerCase().includes(n));
  }, [data, q, server]);

  const run = async (fn, ok, confirmText) => {
    if (confirmText && !(await dialog.confirm(confirmText, { danger: true }))) return;
    try { await fn(); toast(ok); refresh(); } catch (e) { toast(e.message, "bad"); }
  };

  const hasRowActions = actions || update || remove;

  return (
    <>
      <PageHead title={title} sub={sub}>
        {extraHead}
        {create && <button className="btn primary" onClick={() => setModal({ mode: "create" })}>+ {createLabel}</button>}
      </PageHead>

      <div className="toolbar">
        <input className="search" placeholder="Search…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search" />
        {filters.map((f) => (
          <select key={f.key} value={fv[f.key] || ""} onChange={(e) => { setFv({ ...fv, [f.key]: e.target.value }); setPage(1); }} aria-label={f.label}>
            <option value="">{f.label}</option>
            {f.options.map((o) => <option key={o} value={o}>{o.replace(/_/g, " ")}</option>)}
          </select>
        ))}
        <button className="btn ghost" onClick={() => { setData(null); refresh(); }}>Refresh</button>
      </div>

      {err && <div className="form-error">{err}{/^Failed to fetch/i.test(err) && <small className="err-hint"> The server could not read this list. If it keeps happening, open <a href="#/health" target="_blank" rel="noreferrer">Server check</a> to see what is failing.</small>}</div>}
      {!view ? <Spinner /> : view.length === 0 ? (
        <Empty title="Nothing here yet" text={emptyText || "Records will show up here once they are created."} />
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr>{columns.map((c) => <th key={c.label}>{c.label}</th>)}{hasRowActions && <th className="right">Actions</th>}</tr></thead>
            <tbody>
              {view.map((r, i) => {
                const acts = (actions ? actions(r) : []).filter(Boolean);
                return (
                  <tr key={r.id || i}>
                    {columns.map((c) => (
                      <td key={c.label} data-label={c.label}>
                        {c.render ? c.render(r) : c.badge ? <Badge value={r[c.key]} /> : r[c.key] ?? "—"}
                      </td>
                    ))}
                    {hasRowActions && (
                      <td className="right row-actions" data-label="Actions">
                        {acts.map((a) => (
                          <button key={a.label} className={`btn sm ${a.tone || "ghost"}`}
                            onClick={() => (a.open ? a.open(r, refresh) : run(() => a.run(r), a.ok || "Done", a.confirm))}>{a.label}</button>
                        ))}
                        {update && <button className="btn sm ghost" onClick={() => setModal({ mode: "edit", row: r })}>Edit</button>}
                        {remove && <button className="btn sm danger" onClick={() => run(() => remove(r), "Deleted", "Delete this record? This cannot be undone.")}>Delete</button>}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {paginated && meta && meta.totalPages > 1 && (
        <div className="pager">
          <button className="btn sm ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {meta.page} of {meta.totalPages} · {meta.total} records</span>
          <button className="btn sm ghost" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}

      {modal && (
        <Modal title={modal.mode === "create" ? createLabel : `Edit ${title.toLowerCase()}`} onClose={() => setModal(null)}>
          <Form
            fields={modal.mode === "edit" ? fields.filter((f) => !f.createOnly) : fields}
            initial={modal.mode === "edit"
              ? Object.fromEntries(fields.map((f) => [f.name, toInput(modal.row[f.name], f.type)]))
              : createInitial}
            submitLabel={modal.mode === "create" ? "Create" : "Save changes"}
            onCancel={() => setModal(null)}
            onSubmit={async (v) => {
              if (modal.mode === "create") await create(v); else await update(modal.row, v);
              toast(modal.mode === "create" ? "Created successfully" : "Changes saved");
              setModal(null); refresh();
            }}
          />
        </Modal>
      )}
    </>
  );
}
