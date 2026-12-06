/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
import React, { useEffect, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  Check,
  ClipboardCheck,
  Clock3,
  CreditCard,
  FileWarning,
  Layers3,
  RefreshCw,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import { AREAS, areaView, type Area } from "./areas";
import { config, wpFetch, formatInTimezone } from "./wp";
import {
  isOpen,
  moduleFor,
  priorityRank,
  todayStore,
  type RecordItem,
  type WorkspaceResponse,
} from "./model";

type Amount = { currency: string; value: number };
export type Report = {
  source: string;
  environment: string;
  observedAt: string;
  timezone: string;
  start: string;
  end: string;
  paidCount: number;
  paidValue: Amount[];
  refundCount: number;
  refundValue: Amount[];
  daily: { date: string; orders: number }[];
};

function labelDate(date: string, includeYear = false) {
  return new Date(date + "T12:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: includeYear ? "numeric" : undefined,
    timeZone: "UTC",
  });
}
function formatAmount(amount: Amount, multiple: boolean) {
  const code = amount.currency.toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) {
    return (
      code +
      " " +
      new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(
        amount.value,
      )
    );
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    currencyDisplay: "code",
  }).format(amount.value);
}
function Money({ amounts }: { amounts: Amount[] }) {
  return (
    <>
      {amounts.map((a) => (
        <span className="money-line" key={a.currency}>
          {formatAmount(a, amounts.length > 1)}
        </span>
      ))}
    </>
  );
}

function DailyChart({ report }: { report: Report }) {
  const [selected, setSelected] = useState<string | null>(null);
  const selectedDay = report.daily.find((item) => item.date === selected);
  const max = Math.max(1, ...report.daily.map((item) => item.orders));
  return (
    <div className="volume-chart">
      <div className="volume-plot">
        <div className="chart-scale" aria-hidden="true">
          <span>{max}</span>
          <span>0</span>
        </div>
        <div
          className="chart-bars"
          role="group"
          aria-label="Paid orders by day"
        >
          {report.daily.map((day) => (
            <button
              type="button"
              key={day.date}
              className={
                "daily-column" + (selected === day.date ? " current" : "")
              }
              aria-label={
                labelDate(day.date) + ", " + day.orders + " paid orders"
              }
              aria-pressed={selected === day.date}
              title={labelDate(day.date) + ": " + day.orders + " paid orders"}
              onClick={() =>
                setSelected(selected === day.date ? null : day.date)
              }
            >
              <span
                className="column-fill"
                style={{ height: (day.orders / max) * 100 + "%" }}
              />
            </button>
          ))}
        </div>
      </div>
      <div className="axis-labels">
        <span>{labelDate(report.start)}</span>
        <span>{report.timezone}</span>
        <span>{labelDate(report.end)}</span>
      </div>
      <p className="chart-value" aria-live="polite">
        {selectedDay
          ? labelDate(selectedDay.date, true) +
            " · " +
            selectedDay.orders +
            " paid order" +
            (selectedDay.orders === 1 ? "" : "s")
          : "Select a day to inspect its order count."}
      </p>
    </div>
  );
}

export function AreaDirectory({
  records,
  go,
}: {
  records: RecordItem[];
  go: (v: string) => void;
}) {
  return (
    <section className="areas-section">
      <div className="desk-section-heading">
        <div>
          <h2>Project areas</h2>
          <p>Open an area to review its records and working brief.</p>
        </div>
      </div>
      <div className="area-directory">
        {AREAS.map((area) => {
          const count = records.filter(
            (r) => area.modules.includes(r.module) && isOpen(r),
          ).length;
          return (
            <button
              key={area.id}
              className="area-directory-item"
              onClick={() => go(areaView(area))}
            >
              <span className="area-number">{area.id}</span>
              <span className="area-directory-text">
                <strong>{area.name}</strong>
                <small>{area.intro}</small>
              </span>
              <span
                className="area-count"
                aria-label={count + " open record" + (count === 1 ? "" : "s")}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function DecisionInbox({
  records,
  go,
  open,
}: {
  records: RecordItem[];
  go: (v: string) => void;
  open: (r: RecordItem, tab?: string) => void;
}) {
  const [category, setCategory] = useState("approval");
  const openRecords = records.filter(isOpen);
  const today = todayStore();
  const queues = [
    {
      id: "approval",
      name: "Approvals",
      rows: openRecords.filter((r) => r.status === "Awaiting approval"),
    },
    {
      id: "due",
      name: "Due",
      rows: openRecords.filter((r) => r.nextReview && r.nextReview <= today),
    },
    {
      id: "priority",
      name: "Priority",
      rows: openRecords.filter(
        (r) => r.priority === "Critical" || r.priority === "High",
      ),
    },
  ];
  const queue = queues.find((q) => q.id === category)!;
  const rows = queue.rows
    .slice()
    .sort((a, b) =>
      category === "due"
        ? a.nextReview.localeCompare(b.nextReview) ||
          priorityRank(a.priority) - priorityRank(b.priority)
        : priorityRank(a.priority) - priorityRank(b.priority) ||
          (a.nextReview || "9999").localeCompare(b.nextReview || "9999"),
    );
  const [showAll, setShowAll] = useState(false);
  return (
    <section className="desk-panel inbox-card">
      <div className="desk-panel-head">
        <h2>Decision desk</h2>
        <ClipboardCheck size={20} />
      </div>
      <div className="inbox-tabs" role="group" aria-label="Review queue">
        {queues.map((q) => (
          <button
            type="button"
            key={q.id}
            aria-pressed={category === q.id}
            onClick={() => {
              setCategory(q.id);
              setShowAll(false);
            }}
          >
            {q.name}
            <span>{q.rows.length}</span>
          </button>
        ))}
      </div>
      {rows.length ? (
        <ul className="inbox-rows">
          {(showAll ? rows : rows.slice(0, 3)).map((row) => (
            <li key={row.id}>
              <button
                onClick={() =>
                  open(row, category === "approval" ? "proposal" : "overview")
                }
              >
                <strong>{row.title}</strong>
                <span>
                  {moduleFor(row.module).short}
                  {row.owner && row.owner !== moduleFor(row.module).short
                    ? " · " + row.owner
                    : ""}
                  {row.nextReview ? " · " + labelDate(row.nextReview) : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="desk-empty">
          <Check size={19} />
          <span>
            {category === "approval"
              ? "No proposals awaiting approval."
              : category === "due"
                ? "No reviews are due."
                : "No open high-priority records."}
          </span>
        </div>
      )}
      {category === "approval" ? (
        <button className="desk-link" onClick={() => go("approvals")}>
          Open approval queue
        </button>
      ) : (
        rows.length > 3 && (
          <button className="desk-link" onClick={() => setShowAll(!showAll)}>
            {showAll ? "Show first three" : "View all " + rows.length}
          </button>
        )
      )}
    </section>
  );
}

export function ExecutiveOverview({
  data,
  go,
  open,
  newRecord,
}: {
  data: WorkspaceResponse;
  go: (v: string) => void;
  open: (r: RecordItem, tab?: string) => void;
  newRecord: () => void;
}) {
  const [days, setDays] = useState(7),
    [revision, setRevision] = useState(0);
  const [report, setReport] = useState<Report | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setReport(null);
    setError("");
    (async () => {
      try {
        const response = await wpFetch(
          "overview?days=" + days + (revision ? "&refresh=1" : ""),
          { signal: controller.signal },
        );
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            result.error ||
              result.message ||
              "Could not load the store report.",
          );
        if (!controller.signal.aborted) setReport(result);
      } catch (e) {
        if (!controller.signal.aborted)
          setError(
            e instanceof Error ? e.message : "Store data is unavailable.",
          );
      }
    })();
    return () => controller.abort();
  }, [days, revision]);
  const records = data.workspace.records;
  const approvals = records.filter(
    (r) => r.status === "Awaiting approval",
  ).length;
  const value = (v: React.ReactNode) =>
    report ? v : <span aria-label={error ? "Unavailable" : "Loading"}>—</span>;
  const subtitle = report
    ? labelDate(report.start) + " – " + labelDate(report.end, true)
    : error
      ? "Store data unavailable"
      : "Reading WooCommerce…";
  const options = [
    { days: 1, label: "Today" },
    { days: 7, label: "7 days" },
    { days: 30, label: "30 days" },
  ];
  return (
    <div className="executive">
      <section className="desk-hero" aria-labelledby="executive-title">
        <div className="desk-hero-copy">
          <div className="desk-date">
            <CalendarDays size={15} />
            {labelDate(todayStore(), true)} · {config.timezone}
          </div>
          <h1 id="executive-title">Executive overview</h1>
          <p>Store performance and decisions for {config.brandName}.</p>
          <button
            className="hero-action"
            onClick={newRecord}
            disabled={!data.canEdit}
          >
            New record
          </button>
        </div>
      </section>
      <section className="store-summary" aria-label="Store performance">
        <div className="desk-section-heading">
          <div>
            <h2>Store performance</h2>
            <p>
              {subtitle}
              {report ? " · " + report.timezone : ""}
            </p>
          </div>
          <div className="period-tools">
            <div
              role="group"
              aria-label="Reporting period"
              className="period-switch"
            >
              {options.map((o) => (
                <button
                  aria-pressed={days === o.days}
                  key={o.days}
                  onClick={() => {
                    if (days !== o.days) {
                      setReport(null);
                      setError("");
                      setDays(o.days);
                    }
                  }}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <button
              className="desk-icon"
              title="Refresh store report"
              aria-label="Refresh store report"
              onClick={() => setRevision((v) => v + 1)}
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>
        {error && (
          <div className="desk-error" role="alert">
            <FileWarning size={17} />
            <span>{error}</span>
            <button onClick={() => setRevision((v) => v + 1)}>Retry</button>
          </div>
        )}
        <div className="desk-kpis" aria-busy={!report && !error}>
          <div className="desk-kpi">
            <div>
              <ShoppingBag size={18} />
              <h3>Paid orders</h3>
            </div>
            <strong>{value(report?.paidCount.toLocaleString())}</strong>
            <p>By recorded payment date</p>
          </div>
          <div className="desk-kpi">
            <div>
              <Wallet size={18} />
              <h3>Paid order value</h3>
            </div>
            <strong>
              {value(report && <Money amounts={report.paidValue} />)}
            </strong>
            <p>Includes shipping and tax</p>
          </div>
          <div className="desk-kpi">
            <div>
              <CreditCard size={18} />
              <h3>Refunds issued</h3>
            </div>
            <strong>
              {value(report && <Money amounts={report.refundValue} />)}
            </strong>
            <p>
              {report
                ? report.refundCount +
                  " refund record" +
                  (report.refundCount === 1 ? "" : "s")
                : "By refund creation date"}
            </p>
          </div>
          <button
            className="desk-kpi desk-kpi-action"
            onClick={() => go("approvals")}
          >
            <div>
              <ClipboardCheck size={18} />
              <h3>Awaiting approval</h3>
            </div>
            <strong>{approvals}</strong>
            <p>Current workspace queue</p>
          </button>
        </div>
      </section>
      <div className="desk-middle">
        <section className="desk-panel chart-card">
          <div className="desk-panel-head">
            <div>
              <h2>Paid order activity</h2>
              <p>Daily order count</p>
            </div>
            <BarChart3 size={20} />
          </div>
          {report ? (
            <DailyChart key={report.start + report.end} report={report} />
          ) : (
            <div className="chart-empty">
              {error
                ? "Chart unavailable for this period."
                : "Loading daily activity…"}
            </div>
          )}
        </section>
        <DecisionInbox records={records} go={go} open={open} />
      </div>
      <div className="overview-source">
        <div>
          <Layers3 size={15} />
          <span>
            {report
              ? (config.demo
                  ? "WooCommerce · Sample data"
                  : "WooCommerce · " +
                    report.source +
                    " · " +
                    report.environment) +
                " · Read " +
                formatInTimezone(report.observedAt, {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                }, report.timezone) +
                " (" +
                report.timezone +
                ")"
              : "WooCommerce · " +
                (error ? "Report unavailable" : "Reading source")}
          </span>
        </div>
        <details>
          <summary>Metric definitions</summary>
          <p>
            Paid orders have a payment date in the store time zone. Pending,
            cancelled, failed and draft orders are excluded. Paid order value is
            the total before separately recorded refunds. Refunds use their own
            creation date. Each currency has its own total. The approval count
            always covers the current workspace.
          </p>
        </details>
      </div>
      <AreaDirectory records={records} go={go} />
    </div>
  );
}

export function AreaContent({
  area,
  records,
  go,
  onDraft,
  canEdit,
}: {
  area: Area;
  records: RecordItem[];
  go: (id: string) => void;
  onDraft: () => void;
  canEdit: boolean;
}) {
  return (
    <>
      <section className="desk-panel area-brief">
        <div>
          <small>Suggested review · adapt to your store</small>
          <p>{area.reference}</p>
        </div>
        <button
          className="button secondary"
          disabled={!canEdit}
          onClick={onDraft}
        >
          Draft review
        </button>
      </section>
      <section className="area-streams" aria-label="Workstreams">
        {area.modules.map((id) => {
          const m = moduleFor(id);
          const count = records.filter(
            (r) => r.module === id && isOpen(r),
          ).length;
          return (
            <button key={id} onClick={() => go(id)}>
              <strong>{m.label}</strong>
              <span>{m.description}</span>
              <small>
                {count} open record{count === 1 ? "" : "s"}
              </small>
            </button>
          );
        })}
      </section>
    </>
  );
}
