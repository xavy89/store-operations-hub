/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
import React, { useState, useEffect, useRef } from "react";
import { wpFetch, config, formatInTimezone } from "./wp";
import { emptyRecord, todayStore, type RecordItem } from "./model";
type Result = {
  items: any[];
  kind: string;
  total: number;
  page: number;
  pages: number;
  source: string;
  timezone: string;
  environment: string;
  observedAt: string;
  notice: string;
  error?: string;
};
export function StoreData({ onReview }: { onReview: (r: RecordItem) => void }) {
  const [kind, setKind] = useState("products"),
    [page, setPage] = useState(1),
    [sku, setSku] = useState(""),
    [parent, setParent] = useState(""),
    [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [status, setStatus] = useState(""),
    [gateway, setGateway] = useState("");
  const [data, setData] = useState<Result | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const serial = useRef(0);
  const load = async () => {
    const n = ++serial.current;
    setBusy(true);
    setError("");
    setData(null);
    try {
      const q = new URLSearchParams({
        kind,
        page: String(page),
        sku,
        parent,
        from,
        to,
        status,
        gateway,
      });
      const r = await wpFetch("store?" + q);
      const d = await r.json();
      if (!r.ok)
        throw new Error(d.error || d.message || "Unable to read store data.");
      if (n === serial.current) setData(d);
    } catch (e) {
      if (n === serial.current) setError((e as Error).message);
    } finally {
      if (n === serial.current) setBusy(false);
    }
  };
  useEffect(() => {
    void load();
    return () => {
      serial.current++;
    };
  }, [kind, page, parent]);
  const review = (item: any) => {
    if (!data) return;
    const product = data.kind === "products";
    const r = emptyRecord(product ? "catalog" : "orders");
    r.title = product
      ? "Review stock: " + item.name
      : "Review order #" + item.number;
    r.product = product ? item.name : "All products";
    r.channel = "WooCommerce";
    r.date = todayStore();
    r.evidenceLevel = "Verified";
    r.description = product
      ? "Store-reported stock; physical inventory is not confirmed."
      : "Store-reported order state; settlement and delivery are not independently confirmed.";
    r.fields = product
      ? {
          SKU: item.sku,
          "Variant / format": item.name,
          "Physical stock": "Not confirmed",
          "Reserved units": "Not confirmed",
        }
      : {
          "Order reference": String(item.number),
          "Payment state": item.status,
          "Fulfillment state": "Not confirmed",
        };
    r.evidence = [
      {
        id: "",
        label: "WooCommerce snapshot · " + data.source,
        date: todayStore(),
        url: product ? item.editUrl : item.url,
        classification: "Verified",
        note: JSON.stringify(
          {
            observedAt: data.observedAt,
            source: data.source,
            installationTimezone: data.timezone,
            record: item,
            limitation: data.notice,
          },
          null,
          2,
        ),
      },
    ];
    onReview(r);
  };
  const exportPage = () => {
    if (!data) return;
    const a = document.createElement("a");
    const u = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    a.href = u;
    a.download = "store-ops-" + data.kind + "-page-" + data.page + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };
  return (
    <section>
      <div className="store-warning">
        <strong>Source installation matters.</strong> This page reads the
        WordPress installation where the plugin is running. Staging data is not
        live production data. No product, order, payment or shipment can be
        changed here.
      </div>
      <div className="store-tools">
        <label>
          View{" "}
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value);
              setPage(1);
              setParent("");
              setData(null);
            }}
          >
            <option value="products">Products & inventory</option>
            <option value="orders">Orders & payment state</option>
          </select>
        </label>
        {kind === "products" ? (
          <>
            <label>
              SKU{" "}
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="SKU filter"
              />
            </label>
            {parent && (
              <button
                className="button secondary"
                onClick={() => {
                  setParent("");
                  setPage(1);
                }}
              >
                All parent products
              </button>
            )}
          </>
        ) : (
          <>
            <label>
              From{" "}
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label>
              To{" "}
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
            <label>
              Status{" "}
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All statuses</option>
                {[
                  "pending",
                  "processing",
                  "on-hold",
                  "completed",
                  "cancelled",
                  "refunded",
                  "failed",
                ].map((s) => (
                  <option key={s} value={"wc-" + s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Gateway ID{" "}
              <input
                value={gateway}
                onChange={(e) => setGateway(e.target.value)}
                placeholder="Optional exact method ID"
              />
            </label>
          </>
        )}
        <button
          className="button primary"
          disabled={busy}
          onClick={() => {
            if (page !== 1) setPage(1);
            else void load();
          }}
        >
          {busy ? "Reading…" : "Apply / Refresh"}
        </button>
        <button
          className="button secondary"
          disabled={!data || busy}
          onClick={exportPage}
        >
          Export loaded page
        </button>
      </div>
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      {busy && <p>Reading store data…</p>}
      {data && (
        <>
          <p className="panel-foot">
            <strong>{data.source}</strong> · Retrieved{" "}
            {formatInTimezone(data.observedAt, {
              month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
            }, data.timezone)}{" "}
            · Store timezone: {data.timezone} · Environment label:{" "}
            {data.environment} (not a guarantee of production freshness)
          </p>
          <div className="panel store-scroll">
            <table className="store-table">
              <thead>
                <tr>
                  {(data.kind === "products"
                    ? [
                        "Product / SKU",
                        "Type",
                        "Stock state",
                        "Managed quantity",
                        "Price",
                        "Review",
                      ]
                    : [
                        "Order / created",
                        "Status",
                        "Order total",
                        "Refunded",
                        "Payment method",
                        "Paid date recorded",
                        "Review",
                      ]
                  ).map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((x) => (
                  <tr key={x.id}>
                    {data.kind === "products" ? (
                      <>
                        <td>
                          <strong>{x.name}</strong>
                          <br />
                          {x.sku || "No SKU"} · #{x.id}
                          {x.type === "variable" && (
                            <>
                              <br />
                              <button
                                onClick={() => {
                                  setParent(String(x.id));
                                  setSku("");
                                  setPage(1);
                                }}
                              >
                                View variants
                              </button>
                            </>
                          )}
                        </td>
                        <td>{x.type}</td>
                        <td>{x.status}</td>
                        <td>
                          {x.quantity === null ? "Not tracked" : x.quantity}
                          {x.type === "variable" && " · see variants"}
                        </td>
                        <td>
                          {x.price === ""
                            ? "Not set"
                            : x.currency + " " + x.price}
                        </td>
                      </>
                    ) : (
                      <>
                        <td>
                          #{x.number}
                          <br />
                          {x.date
                            ? formatInTimezone(x.date, {
                                year: "numeric", month: "short", day: "numeric",
                              }, data.timezone)
                            : "No date"}
                        </td>
                        <td>{x.status}</td>
                        <td>
                          {x.currency} {x.total}
                        </td>
                        <td>
                          {x.currency} {x.refunded}
                        </td>
                        <td>{x.paymentMethod || "Not recorded"}</td>
                        <td>
                          {x.paidAt
                            ? formatInTimezone(x.paidAt, {
                                year: "numeric", month: "short", day: "numeric",
                              }, data.timezone)
                            : "Not recorded"}
                        </td>
                      </>
                    )}
                    <td>
                      <button
                        disabled={config.demo}
                        title={
                          config.demo
                            ? "Available in the WordPress admin panel"
                            : undefined
                        }
                        onClick={() => review(x)}
                      >
                        Create review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data.items.length && (
              <p className="panel-foot">
                No matching rows. This is not a connection error.
              </p>
            )}
          </div>
          <div className="store-tools">
            <button
              className="button secondary"
              disabled={busy || page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <span>
              Page {data.page} of {Math.max(1, data.pages)} · {data.total}{" "}
              matching rows
            </span>
            <button
              className="button secondary"
              disabled={busy || page >= data.pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
          <p className="panel-foot">
            {data.notice} Date filters and review dates use the store timezone ({config.timezone}). Order totals include tax and
            shipping; refunds are shown separately.
          </p>
        </>
      )}
    </section>
  );
}
export function Connections() {
  const [data, setData] = useState<any>(null),
    [error, setError] = useState("");
  useEffect(() => {
    wpFetch("connections")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || d.message);
        setData(d);
      })
      .catch((e) => setError(e.message));
  }, []);
  return (
    <section>
      {error && <div className="error-banner">{error}</div>}
      {!data && !error && <p>Checking installed plugins…</p>}
      {data && (
        <>
          <div className="store-warning">{data.notice}</div>
          <p className="panel-foot">
            Source: {data.source} · Checked{" "}
            {formatInTimezone(data.observedAt, {
              month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
            }, data.timezone)}
          </p>
          <div className="connection-grid">
            {data.items.map((x: any) => (
              <article className="connection-card" key={x.name}>
                <h3>{x.name}</h3>
                <span className="badge">{x.adapter}</span>
                <p>{x.scope}</p>
                {x.plugins.map((p: any) => (
                  <p key={p.name}>
                    {p.name} {p.version} ·{" "}
                    {p.active ? "Active" : "Installed, inactive"}
                  </p>
                ))}
                {!x.plugins.length && (
                  <p>Not detected / custom mapping required</p>
                )}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
