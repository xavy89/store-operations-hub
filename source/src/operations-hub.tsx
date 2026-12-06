/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  ClipboardCheck,
  Clock3,
  CreditCard,
  ExternalLink,
  FileCheck2,
  FileText,
  Filter,
  Globe2,
  History,
  Inbox,
  Layers3,
  ListChecks,
  Loader2,
  LockKeyhole,
  Mail,
  Menu,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Truck,
  Users,
  X,
  Clapperboard,
  AlertTriangle,
  BookOpen,
  Link2,
} from "lucide-react";
import {
  MODULES,
  PRIORITIES,
  STATES,
  LEVELS,
  KINDS,
  CHANNELS,
  METRICS,
  emptyRecord,
  moduleFor,
  todayStore,
  filterRecords,
  priorityRank,
  isOpen,
  compareMeasurements,
  type RecordItem,
  type WorkspaceResponse,
  type Filters,
  type Measurement,
  type Evidence,
  type ModuleId,
} from "./model";
import { wpFetch, config, formatInTimezone, dateInStore } from "./wp";
import { StoreData, Connections } from "./store";
import { AREAS, areaView, findArea, owningArea } from "./areas";
import { ExecutiveOverview, AreaContent } from "./overview";
import {
  Compass,
  Palette,
  PanelsTopLeft,
  ChartNoAxesCombined,
  Megaphone,
  Boxes,
  MessagesSquare,
  Gift,
  Wallet,
  ChartColumnIncreasing,
  Languages,
  Files,
} from "lucide-react";
const ICONS: Record<string, React.ElementType> = {
  Package,
  FileCheck2,
  Truck,
  CreditCard,
  Globe2,
  Clapperboard,
  Layers3,
  Users,
  Mail,
  CalendarDays,
  Compass,
  Palette,
  PanelsTopLeft,
  ChartNoAxesCombined,
  Megaphone,
  Boxes,
  MessagesSquare,
  Gift,
  Wallet,
  ChartColumnIncreasing,
  Languages,
  Files,
  ShieldCheck,
};
const NAV = [
  { id: "overview", label: "Executive overview", icon: Layers3 },
  { id: "approvals", label: "Approval queue", icon: ClipboardCheck },
  { id: "store", label: "Store data", icon: Package },
  { id: "connections", label: "Connections", icon: Link2 },
  { id: "decisions", label: "Decision log", icon: History },
  { id: "risks", label: "Risk register", icon: ShieldAlert },
  { id: "compare", label: "Compare periods", icon: BarChart3 },
  { id: "evidence", label: "Evidence library", icon: BookOpen },
];
const validViews = new Set([
  ...NAV.map((n) => n.id),
  ...MODULES.map((m) => m.id),
  ...AREAS.map(areaView),
]);
function currentView() {
  const id = window.location.hash.slice(1);
  return validViews.has(id) ? id : "overview";
}
const DEFAULT_FILTERS: Filters = {
  from: "",
  to: "",
  priority: "",
  product: "",
  channel: "",
  status: "",
  evidence: "",
  search: "",
};
const fmtDate = (value: string) =>
  value ? formatInTimezone(
    value.length === 10 ? `${value}T12:00:00Z` : value,
    { month: "short", day: "numeric", year: "numeric" },
    value.length === 10 ? "UTC" : config.timezone,
  ) : "Not scheduled";
const dateStore = (value: string) => dateInStore(value);
const timeDate = (value: string) => formatInTimezone(value, {
  month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
});
const offsetDate = (base: string, offset: number) => {
  const d = new Date(`${base}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};
const slug = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-");
function Badge({ value, small = false }: { value: string; small?: boolean }) {
  return (
    <span className={`badge ${slug(value)} ${small ? "small" : ""}`}>
      <span className="badge-dot" />
      {value}
    </span>
  );
}
function ModuleIcon({ id, size = 17 }: { id: string; size?: number }) {
  const m = moduleFor(id);
  const I = ICONS[m.icon];
  return (
    <span className={`module-icon ${m.color}`}>
      <I size={size} />
    </span>
  );
}
function Empty({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <Inbox size={28} />
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
function Field({
  label,
  children,
  wide = false,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  wide?: boolean;
  hint?: string;
}) {
  return (
    <label className={`field ${wide ? "wide" : ""}`}>
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
function SelectFilter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <label className="filter-select">
      <span>{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">
          {label === "Product" ? "Any" : "All"}{" "}
          {label.toLowerCase() === "status"
            ? "statuses"
            : label.toLowerCase() === "priority"
              ? "priorities"
              : label.toLowerCase() === "evidence"
                ? "evidence levels"
                : label.toLowerCase() + "s"}
        </option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
function Dialog({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`dialog ${wide ? "dialog-wide" : ""}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog-head">
        <h2>{title}</h2>
        <button
          aria-label="Close dialog"
          className="icon-button"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function download(name: string, data: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export default function OperationsHub() {
  const [data, setData] = useState<WorkspaceResponse | null>(null),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false),
    [toast, setToast] = useState("");
  const [view, setView] = useState(currentView),
    [mobile, setMobile] = useState(false),
    [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS),
    [moreFilters, setMoreFilters] = useState(false);
  const [selected, setSelected] = useState<string | null>(null),
    [detailTab, setDetailTab] = useState("overview"),
    [editor, setEditor] = useState<RecordItem | null>(null),
    [evidenceFor, setEvidenceFor] = useState<RecordItem | null>(null),
    [decisionFor, setDecisionFor] = useState<RecordItem | null>(null),
    [measurement, setMeasurement] = useState<Partial<Measurement> | null>(null);
  const [riskCell, setRiskCell] = useState<[number, number] | null>(null),
    [showHelp, setShowHelp] = useState(false);
  const load = async () => {
    setError("");
    try {
      const r = await wpFetch("workspace", { cache: "no-store" });
      const d = (await r.json()) as WorkspaceResponse;
      if (!r.ok)
        throw new Error(
          d.error || (d as any).message || "Unable to load the workspace.",
        );
      setData(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load.");
    }
  };
  useEffect(() => {
    void load();
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(t);
  }, [toast]);
  const mutate = async (command: unknown) => {
    if (!data?.canEdit)
      throw new Error("Sign in to save records in your private workspace.");
    setSaving(true);
    try {
      const r = await wpFetch("workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision: data.revision, command }),
      });
      const d = (await r.json()) as WorkspaceResponse;
      if (!r.ok) {
        if (r.status === 409) {
          await load();
          throw new Error(
            "A newer revision was loaded. Your draft is still open; review it against the latest record before saving again.",
          );
        }
        throw new Error(d.error || (d as any).message || "Unable to save.");
      }
      setData(d);
      setToast("Saved to your workspace");
      return d as WorkspaceResponse;
    } finally {
      setSaving(false);
    }
  };
  useEffect(() => {
    const onHash = () => {
      setView(currentView());
      setMobile(false);
      setRiskCell(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobile(false);
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  const go = (id: string) => {
    if (!validViews.has(id)) return;
    if (view === "overview") setFilters(DEFAULT_FILTERS);
    setView(id);
    setMobile(false);
    setRiskCell(null);
    if (window.location.hash !== "#" + id) window.location.hash = id;
    window.scrollTo(0, 0);
  };
  const setF = (k: keyof Filters, v: string) =>
    setFilters((f) => ({ ...f, [k]: v }));
  const all = data?.workspace.records || [];
  const products = Array.from(
    new Set([
      ...all.map((r) => r.product),
      ...(data?.workspace.measurements || []).map((m) => m.product),
    ]),
  ).sort();
  const channels = Array.from(
    new Set([...CHANNELS, ...all.map((r) => r.channel)]),
  ).sort();
  const filtered = useMemo(() => filterRecords(all, filters), [all, filters]);
  const active = filtered.filter(isOpen),
    awaiting = filtered.filter((r) => r.status === "Awaiting approval");
  const currentModule = MODULES.find((m) => m.id === view);
  const currentArea = findArea(view);
  const sectionArea = currentArea || owningArea(view);
  const shown = currentArea
    ? filtered.filter((r) => currentArea.modules.includes(r.module))
    : currentModule
      ? filtered.filter((r) => r.module === view)
      : view === "approvals"
        ? awaiting
        : view === "risks"
          ? active.filter((r) =>
              riskCell
                ? r.riskLikelihood === riskCell[0] &&
                  r.riskImpact === riskCell[1]
                : r.riskImpact * r.riskLikelihood >= 8 || r.kind === "Risk",
            )
          : filtered;
  const selectedRecord = all.find((r) => r.id === selected);
  const title =
    currentArea?.name ||
    currentModule?.label ||
    NAV.find((n) => n.id === view)?.label ||
    "Overview";
  const datesInvalid = !!(
    filters.from &&
    filters.to &&
    filters.from > filters.to
  );
  const openRecord = (r: RecordItem, tab = "overview") => {
    setSelected(r.id);
    setDetailTab(tab);
  };
  const newRecord = () =>
    setEditor(
      emptyRecord(currentModule?.id || currentArea?.modules[0] || "direction"),
    );
  const draftBrief = () => {
    if (!currentArea || !data?.canEdit) return;
    const entry = emptyRecord(currentArea.starter.module);
    entry.title = currentArea.starter.title;
    entry.description = currentArea.starter.question;
    setEditor(entry);
  };
  const scopeNote = (
    <>
      {view === "decisions"
        ? "Decision dates"
        : view === "compare"
          ? "Register dates"
          : "Record observation dates"}{" "}
      · {config.timezone}{data?.mode === "preview" ? " · Read-only preview" : ""}
    </>
  );
  const decisions = (data?.workspace.decisions || [])
    .filter(
      (d) =>
        (!filters.from || dateStore(d.at) >= filters.from) &&
        (!filters.to || dateStore(d.at) <= filters.to) &&
        (!filters.priority || d.priority === filters.priority) &&
        (!filters.product || d.product === filters.product) &&
        (!filters.channel || d.channel === filters.channel) &&
        (!filters.status || d.disposition === filters.status) &&
        (!filters.evidence || d.evidenceLevel === filters.evidence) &&
        (!filters.search ||
          `${d.title} ${d.reason} ${d.revisitWhen}`
            .toLowerCase()
            .includes(filters.search.toLowerCase())),
    )
    .slice()
    .reverse();
  const exportView = () =>
    download(`store-ops-${view}-${todayStore()}.json`, {
      exportedAt: new Date().toISOString(),
      view,
      filters,
      limitations:
        "Administrator review records and dated snapshots. Not a live-system audit. Approval records do not execute external actions.",
      records: view === "decisions" ? [] : shown,
      decisions:
        view === "decisions"
          ? decisions
          : decisions.filter((d) => shown.some((r) => r.id === d.recordId)),
      measurements: (data?.workspace.measurements || []).filter(
        (m) =>
          (!filters.from || m.date >= filters.from) &&
          (!filters.to || m.date <= filters.to) &&
          (!filters.product || m.product === filters.product) &&
          (!filters.channel || m.channel === filters.channel) &&
          (!filters.evidence || m.evidenceLevel === filters.evidence) &&
          (!currentModule || m.module === view) &&
          (!currentArea || currentArea.modules.includes(m.module)),
      ),
      measurementFilterNote:
        "Priority and status do not apply to measurements.",
    });
  return (
    <div className="app-shell">
      {mobile && (
        <button
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={`sidebar ${mobile ? "is-open" : ""}`}>
        <a
          className="brand"
          href="#overview"
          aria-label="Store Operations Hub, executive overview"
          onClick={(e) => {
            e.preventDefault();
            go("overview");
          }}
        >
          <Package size={28} aria-hidden="true" />
          <strong>Store Operations Hub</strong>
          <span>{config.brandName}</span>
        </a>
        <nav aria-label="Main navigation">
          <div className="nav-section-label">Workspace</div>
          {NAV.slice(0, 4).map((n) => {
            const I = n.icon;
            return (
              <button
                key={n.id}
                className={"nav-item " + (view === n.id ? "selected" : "")}
                aria-current={view === n.id ? "page" : undefined}
                onClick={() => go(n.id)}
              >
                <I size={17} />
                <span>{n.label}</span>
                {n.id === "approvals" && (
                  <span className="nav-count">
                    {all.filter((r) => r.status === "Awaiting approval").length}
                  </span>
                )}
              </button>
            );
          })}
          <div className="nav-section-label workstreams-label">
            Project areas
          </div>
          {AREAS.map((area) => (
            <button
              key={area.id}
              className={
                "nav-item area-nav " +
                (sectionArea?.id === area.id ? "selected" : "")
              }
              aria-current={currentArea?.id === area.id ? "page" : undefined}
              onClick={() => go(areaView(area))}
            >
              <i>{area.id}</i>
              <span>{area.short}</span>
            </button>
          ))}
          <div className="nav-section-label workstreams-label">
            Review tools
          </div>
          {NAV.slice(4).map((n) => {
            const I = n.icon;
            return (
              <button
                key={n.id}
                className={"nav-item " + (view === n.id ? "selected" : "")}
                aria-current={view === n.id ? "page" : undefined}
                onClick={() => go(n.id)}
              >
                <I size={16} />
                <span>{n.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <div className="workspace-mini">
            <LockKeyhole size={16} />
            <div>
              <strong>Internal workspace</strong>
              <span>Review, decide, track</span>
            </div>
          </div>
          <button className="profile-button" onClick={() => setShowHelp(true)}>
            <span className="avatar">{config.initials}</span>
            <span>
              <strong>{config.user}</strong>
              <small>
                {config.demo ? "Sample workspace" : "Private workspace"}
              </small>
            </span>
            <ChevronDown size={14} />
          </button>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-button mobile-menu"
              aria-label={mobile ? "Close navigation" : "Open navigation"}
              aria-expanded={mobile}
              onClick={() => setMobile(!mobile)}
            >
              <Menu size={21} />
            </button>
            <button
              className="mobile-wordmark"
              aria-label="Executive overview"
              onClick={() => go("overview")}
            >
              <Package size={22} aria-hidden="true" />
              <span>Store Ops</span>
            </button>
            <button className="crumb-home" onClick={() => go("overview")}>
              Operations Hub
            </button>
            <span className="crumb-section">
              <ChevronRight size={14} />
              {currentModule && sectionArea && (
                <>
                  <button onClick={() => go(areaView(sectionArea))}>
                    {sectionArea.short}
                  </button>
                  <ChevronRight size={14} />
                </>
              )}
              {title}
            </span>
          </div>
          <div className="top-actions">
            {config.demo ? (
              <span className="demo-flag">Preview · Sample data</span>
            ) : (
              <span className="private-pill">
                <LockKeyhole size={13} />
                Administrators
              </span>
            )}
            <button
              className="icon-button"
              title="Refresh workspace"
              aria-label="Refresh workspace"
              onClick={() => void load()}
            >
              <RefreshCw size={16} />
            </button>
            <button
              className="icon-button"
              title="Workspace guide"
              aria-label="Workspace guide"
              onClick={() => setShowHelp(true)}
            >
              <CircleHelp size={18} />
            </button>
            <span className="avatar small-avatar">{config.initials}</span>
          </div>
        </header>
        <main>
          {view !== "overview" && (
            <div className="page-heading">
              <div>
                {sectionArea && (
                  <div className="eyebrow">Project area {sectionArea.id}</div>
                )}
                <h1>{title}</h1>
                <p>
                  {currentArea?.intro ||
                    currentModule?.description ||
                    (
                      {
                        store:
                          "Read products and orders from this installation.",
                        connections:
                          "Installed plugins and available reporting connections.",
                        approvals:
                          "Review proposed changes, their evidence and rollback plans.",
                        decisions:
                          "Recorded decisions, reasons and conditions for review.",
                        risks:
                          "Likelihood, impact and mitigation of open risks.",
                        compare:
                          "Compare measurements across two defined periods.",
                        evidence:
                          "Sources and verification status for operational records.",
                      } as Record<string, string>
                    )[view]}
                </p>
              </div>
              <div className="heading-actions">
                {!["store", "connections"].includes(view) && (
                  <button
                    className="button secondary export-button"
                    onClick={exportView}
                    disabled={!data}
                  >
                    <ArrowDownToLine size={15} />
                    Export view
                  </button>
                )}
                <button
                  className="button primary"
                  onClick={newRecord}
                  disabled={!data?.canEdit}
                >
                  <Plus size={17} />
                  New record
                </button>
              </div>
            </div>
          )}
          {error && (
            <div className="error-banner" role="alert">
              <AlertTriangle size={17} />
              {error}
              <button className="text-button" onClick={() => void load()}>
                Retry
              </button>
              {!data && (
                <a href={config.login} target="_top">
                  Sign in
                </a>
              )}
            </div>
          )}
          {!data && !error && (
            <div className="loading">
              <Loader2 className="spin" />
              Loading your workspace…
            </div>
          )}
          {data && (
            <>
              {!["store", "connections", "overview"].includes(view) && (
                <>
                  <section
                    className="filter-bar"
                    aria-label="Workspace filters"
                  >
                    <div className="search-box">
                      <Search size={16} />
                      <input
                        aria-label="Search records and decisions"
                        placeholder="Search records, products, decisions…"
                        value={filters.search}
                        onChange={(e) => setF("search", e.target.value)}
                      />
                      {filters.search && (
                        <button
                          aria-label="Clear search"
                          onClick={() => setF("search", "")}
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                    <div className="date-filters">
                      <label>
                        <span>From</span>
                        <input
                          type="date"
                          aria-label="From date"
                          value={filters.from}
                          onInput={(e) => setF("from", e.currentTarget.value)}
                        />
                      </label>
                      <span className="date-dash">—</span>
                      <label>
                        <span>To</span>
                        <input
                          type="date"
                          aria-label="To date"
                          value={filters.to}
                          onInput={(e) => setF("to", e.currentTarget.value)}
                        />
                      </label>
                    </div>
                    <button
                      className={`button filter-toggle ${moreFilters ? "toggled" : ""}`}
                      onClick={() => setMoreFilters(!moreFilters)}
                    >
                      <SlidersHorizontal size={15} />
                      Filters
                      {Object.entries(filters).filter(
                        ([k, v]) => !["search", "from", "to"].includes(k) && v,
                      ).length > 0 && (
                        <span className="filter-number">
                          {
                            Object.entries(filters).filter(
                              ([k, v]) =>
                                !["search", "from", "to"].includes(k) && v,
                            ).length
                          }
                        </span>
                      )}
                    </button>
                    <button
                      className="icon-button reset-filter"
                      title="Reset all filters"
                      aria-label="Reset all filters"
                      onClick={() => {
                        setFilters(DEFAULT_FILTERS);
                        setRiskCell(null);
                      }}
                    >
                      <RefreshCw size={15} />
                    </button>
                    {moreFilters && (
                      <div className="expanded-filters">
                        <SelectFilter
                          label="Priority"
                          value={filters.priority}
                          onChange={(v) => setF("priority", v)}
                          options={[...PRIORITIES]}
                        />
                        <SelectFilter
                          label="Product"
                          value={filters.product}
                          onChange={(v) => setF("product", v)}
                          options={products}
                        />
                        <SelectFilter
                          label="Channel"
                          value={filters.channel}
                          onChange={(v) => setF("channel", v)}
                          options={channels}
                        />
                        <SelectFilter
                          label="Status"
                          value={filters.status}
                          onChange={(v) => setF("status", v)}
                          options={[...STATES]}
                        />
                        <SelectFilter
                          label="Evidence"
                          value={filters.evidence}
                          onChange={(v) => setF("evidence", v)}
                          options={[...LEVELS]}
                        />
                      </div>
                    )}
                  </section>
                  {datesInvalid && (
                    <div className="error-banner">
                      The start date must be on or before the end date.
                    </div>
                  )}
                  <div className="scope-row">
                    <span>
                      {view === "decisions" ? decisions.length : shown.length}{" "}
                      {view === "decisions" ? "decisions" : "records"} in view{" "}
                      <span className="dot-separator">·</span> {scopeNote}
                    </span>
                    <button onClick={() => go("evidence")}>
                      <span className="amber-dot" />
                      Evidence library
                    </button>
                  </div>
                </>
              )}
              {view === "store" && <StoreData onReview={(r) => setEditor(r)} />}
              {view === "connections" && <Connections />}
              {view === "overview" && (
                <ExecutiveOverview
                  data={data}
                  go={go}
                  open={openRecord}
                  newRecord={newRecord}
                />
              )}
              {currentArea && (
                <>
                  <AreaContent
                    area={currentArea}
                    records={shown}
                    go={go}
                    onDraft={draftBrief}
                    canEdit={data.canEdit}
                  />
                  <section className="panel">
                    <div className="panel-heading">
                      <h2>Area records</h2>
                      <span>{shown.length} in view</span>
                    </div>
                    <RecordList records={shown} onOpen={openRecord} />
                  </section>
                </>
              )}
              {currentModule && (
                <>
                  <div className="module-summary">
                    <ModuleIcon id={view} size={24} />
                    <div>
                      <strong>
                        {shown.filter(isOpen).length} open records
                      </strong>
                      <span>
                        {
                          shown.filter((r) => r.evidenceLevel === "Verified")
                            .length
                        }{" "}
                        verified ·{" "}
                        {
                          shown.filter((r) => r.status === "Awaiting approval")
                            .length
                        }{" "}
                        awaiting approval
                      </span>
                    </div>
                    <button
                      className="button secondary"
                      onClick={() =>
                        setMeasurement({ module: currentModule.id })
                      }
                      disabled={!data.canEdit}
                    >
                      <Plus size={15} />
                      Add measurement
                    </button>
                  </div>
                  <section className="panel">
                    <div className="panel-heading">
                      <h2>
                        {view === "weekly"
                          ? "Review checklist"
                          : "Operational records"}
                      </h2>
                      <span className="muted">{shown.length} records</span>
                    </div>
                    <RecordList records={shown} onOpen={openRecord} />
                  </section>
                  <div className="module-tips">
                    <div>
                      <h3>What to capture</h3>
                      <div className="field-chips">
                        {currentModule.fields.map((f) => (
                          <span key={f}>{f}</span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3>One record. A complete trail.</h3>
                      <p>
                        Evidence → hypothesis → reversible proposal → approval →
                        observed result. Add owners and review dates to keep the
                        loop moving.
                      </p>
                    </div>
                  </div>
                </>
              )}
              {view === "approvals" && (
                <>
                  <div className="notice-line">
                    <ShieldCheck size={17} />
                    <span>
                      Approval records a decision only. Changes to external
                      systems and messages are never executed from this
                      workspace.
                    </span>
                  </div>
                  <div className="approval-grid">
                    {awaiting.map((r) => (
                      <article className="panel proposal-card" key={r.id}>
                        <div className="proposal-top">
                          <ModuleIcon id={r.module} />
                          <span>{moduleFor(r.module).short}</span>
                          <Badge value={r.priority} />
                        </div>
                        <h2>{r.title}</h2>
                        <p>{r.proposedChange}</p>
                        <div className="proposal-evidence">
                          <Badge value={r.evidenceLevel} small />
                        </div>
                        <dl>
                          <div>
                            <dt>Owner</dt>
                            <dd>{r.owner}</dd>
                          </div>
                          <div>
                            <dt>Next review</dt>
                            <dd>{fmtDate(r.nextReview)}</dd>
                          </div>
                        </dl>
                        <div className="rollback-preview">
                          <History size={15} />
                          <span>
                            <strong>Rollback</strong>
                            {r.rollbackPlan || "A rollback plan is required."}
                          </span>
                        </div>
                        <button
                          className="button secondary full-button"
                          onClick={() => openRecord(r, "proposal")}
                        >
                          Review proposal
                          <ArrowRight size={15} />
                        </button>
                      </article>
                    ))}
                  </div>
                  {!awaiting.length && (
                    <Empty
                      title="No proposals in this selection"
                      description="Create a reversible proposal and set its status to Awaiting approval, or reset your filters."
                      action={
                        <button
                          className="button secondary"
                          onClick={() => setFilters(DEFAULT_FILTERS)}
                        >
                          Reset filters
                        </button>
                      }
                    />
                  )}
                </>
              )}
              {view === "decisions" && (
                <>
                  <div className="decision-intro">
                    <History size={19} />
                    <span>
                      Each decision keeps its rationale, proposal snapshot,
                      rollback, and conditions for revisiting it.
                    </span>
                    <span className="count-pill">
                      {decisions.length} decisions
                    </span>
                  </div>
                  <div className="decision-list">
                    {decisions.map((d) => (
                      <article className="panel decision-card" key={d.id}>
                        <div className="decision-date">
                          <span className="timeline-dot" />
                          {fmtDate(d.at)}
                        </div>
                        <div className="decision-content">
                          <div className="decision-title">
                            <h2>{d.title}</h2>
                            <Badge value={d.disposition} />
                          </div>
                          <p>{d.reason}</p>
                          <div className="revisit">
                            <RefreshCw size={14} />
                            <span>
                              <strong>Revisit when</strong> {d.revisitWhen}
                            </span>
                          </div>
                          <div className="decision-meta">
                            <span>{d.actor}</span>
                            <span>{moduleFor(d.module).label}</span>
                            <Badge value={d.evidenceLevel} small />
                            <button
                              className="text-button"
                              onClick={() => {
                                setSelected(d.recordId);
                                setDetailTab("history");
                              }}
                            >
                              Open record
                              <ArrowUpRight size={14} />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                  {!decisions.length && (
                    <Empty
                      title="No decisions match these filters"
                      description="Recorded approvals, deferrals, rejections, and superseded decisions appear here."
                    />
                  )}
                  <section className="panel audit-panel">
                    <div className="panel-heading">
                      <h2>Change history</h2>
                      <span className="muted">
                        Latest 100 saved events · workspace-wide
                      </span>
                    </div>
                    {data.audit.length ? (
                      data.audit.map((a) => (
                        <details className="audit-row" key={a.id}>
                          <summary>
                            <History size={14} />
                            <strong>{a.action}</strong>
                            <span>{a.title}</span>
                            <time>{timeDate(a.at)} {config.timezone}</time>
                          </summary>
                          <pre>
                            {JSON.stringify(JSON.parse(a.detail), null, 2)}
                          </pre>
                        </details>
                      ))
                    ) : (
                      <p className="panel-foot">
                        Changes will be recorded here when you save your first
                        update. The log identifies the account that saved
                        each change.
                      </p>
                    )}
                  </section>
                </>
              )}
              {view === "risks" && (
                <>
                  <div className="risk-layout">
                    <section className="panel risk-matrix">
                      <div className="panel-heading">
                        <div>
                          <h2>Risk assessment</h2>
                          <p>Likelihood × impact · working assessments</p>
                        </div>
                      </div>
                      <div className="matrix-wrap">
                        <span className="matrix-y">LIKELIHOOD</span>
                        <div className="matrix-grid">
                          {[5, 4, 3, 2, 1].flatMap((l) =>
                            [1, 2, 3, 4, 5].map((i) => {
                              const n = active.filter(
                                (r) =>
                                  r.riskLikelihood === l && r.riskImpact === i,
                              ).length;
                              return (
                                <button
                                  key={`${l}-${i}`}
                                  aria-label={`Likelihood ${l}, impact ${i}: ${n} records`}
                                  className={`matrix-cell score-${l * i >= 15 ? "high" : l * i >= 8 ? "medium" : "low"} ${riskCell?.[0] === l && riskCell[1] === i ? "active" : ""}`}
                                  onClick={() =>
                                    setRiskCell(
                                      riskCell?.[0] === l && riskCell[1] === i
                                        ? null
                                        : [l, i],
                                    )
                                  }
                                >
                                  {n || "·"}
                                </button>
                              );
                            }),
                          )}
                        </div>
                        <div className="matrix-x">
                          <span>1</span>
                          <span>2</span>
                          <span>3</span>
                          <span>4</span>
                          <span>5</span>
                        </div>
                        <span className="matrix-x-label">IMPACT</span>
                      </div>
                      <div className="matrix-key">
                        <span>
                          <i className="risk-low" />
                          1–7 lower
                        </span>
                        <span>
                          <i className="risk-medium" />
                          8–14 elevated
                        </span>
                        <span>
                          <i className="risk-high" />
                          15–25 high
                        </span>
                      </div>
                      {riskCell && (
                        <button
                          className="text-button"
                          onClick={() => setRiskCell(null)}
                        >
                          Clear selected cell
                          <X size={13} />
                        </button>
                      )}
                    </section>
                    <div className="risk-explainer">
                      <ShieldAlert size={25} />
                      <h2>Uncertainty is part of the record.</h2>
                      <p>
                        Scores are qualitative review aids, not verified
                        probabilities. Initial ratings are suggestions; update
                        them as evidence improves.
                      </p>
                      <div>
                        <strong>
                          {
                            active.filter(
                              (r) => r.riskImpact * r.riskLikelihood >= 8,
                            ).length
                          }
                        </strong>
                        <span>
                          open records with elevated or high working scores
                        </span>
                      </div>
                    </div>
                  </div>
                  <section className="panel">
                    <div className="panel-heading">
                      <h2>
                        {riskCell
                          ? `Likelihood ${riskCell[0]} · Impact ${riskCell[1]}`
                          : "Risk and mitigation queue"}
                      </h2>
                      <span className="muted">Sorted by working score</span>
                    </div>
                    <RecordList
                      records={active
                        .filter((r) =>
                          riskCell
                            ? r.riskLikelihood === riskCell[0] &&
                              r.riskImpact === riskCell[1]
                            : r.riskImpact * r.riskLikelihood >= 8 ||
                              r.kind === "Risk",
                        )
                        .sort(
                          (a, b) =>
                            b.riskImpact * b.riskLikelihood -
                            a.riskImpact * a.riskLikelihood,
                        )}
                      onOpen={openRecord}
                      risk
                    />
                  </section>
                </>
              )}
              {view === "compare" && (
                <CompareView
                  data={data}
                  filters={filters}
                  onAdd={() => setMeasurement({})}
                  onEdit={(m) => setMeasurement(m)}
                />
              )}
              {view === "evidence" && (
                <>
                  <div className="evidence-legend">
                    <div>
                      <span className="legend-check">
                        <CheckCheck size={18} />
                      </span>
                      <h3>Verified</h3>
                      <p>
                        Source checked and a dated verification note recorded.
                        Not an independent certification by this app.
                      </p>
                    </div>
                    <div>
                      <span className="legend-claim">
                        <FileText size={18} />
                      </span>
                      <h3>Third-party claim</h3>
                      <p>
                        Attributed to a named source, with independent
                        confirmation still outstanding.
                      </p>
                    </div>
                    <div>
                      <span className="legend-pending">
                        <Clock3 size={18} />
                      </span>
                      <h3>Pending confirmation</h3>
                      <p>
                        Historical context, hypotheses, or details that still
                        need source verification.
                      </p>
                    </div>
                  </div>
                  <section className="panel">
                    <div className="panel-heading">
                      <h2>Evidence register</h2>
                      <span className="muted">
                        Source entries linked to filtered records
                      </span>
                    </div>
                    <div className="evidence-list">
                      {filtered.flatMap((r) =>
                        r.evidence
                          .filter(
                            (e) =>
                              !filters.evidence ||
                              e.classification === filters.evidence,
                          )
                          .map((e) => (
                            <div
                              className="evidence-row"
                              key={`${r.id}-${e.id}`}
                            >
                              <span className="document-icon">
                                <FileText size={20} />
                              </span>
                              <div>
                                <button
                                  className="evidence-title"
                                  onClick={() => openRecord(r, "evidence")}
                                >
                                  {e.label}
                                </button>
                                <p>{e.note}</p>
                                <div className="evidence-meta">
                                  <span>{fmtDate(e.date)}</span>
                                  <span>{r.id}</span>
                                  <span>{r.title}</span>
                                </div>
                              </div>
                              <div className="evidence-right">
                                <Badge value={e.classification} small />
                                {e.url && (
                                  <a
                                    href={e.url}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                  >
                                    Open source
                                    <ExternalLink size={12} />
                                  </a>
                                )}
                              </div>
                            </div>
                          )),
                      )}
                    </div>
                    {!filtered.length && (
                      <Empty
                        title="No evidence in this selection"
                        description="Reset the filters or add a source to a record."
                      />
                    )}
                  </section>
                </>
              )}
              <footer className="content-footer">
                <span>
                  <LockKeyhole size={12} />
                  {data.mode === "preview"
                    ? "Sample workspace"
                    : "Saved workspace"}
                  <span className="dot-separator">·</span>{" "}
                  {data.mode === "saved"
                    ? `Revision ${data.revision}`
                    : "Read-only preview"}
                </span>
                <span>Store Operations Hub · Internal workspace</span>
                <button
                  onClick={() =>
                    download(`store-ops-workspace-backup-${todayStore()}.json`, {
                      ...data,
                      exportedAt: new Date().toISOString(),
                    })
                  }
                >
                  Download backup
                  <ArrowDownToLine size={12} />
                </button>
              </footer>
            </>
          )}
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          <CircleCheck size={18} />
          {toast}
        </div>
      )}
      {selectedRecord && (
        <RecordDrawer
          record={selectedRecord}
          tab={detailTab}
          setTab={setDetailTab}
          onClose={() => setSelected(null)}
          onEdit={() => setEditor(structuredClone(selectedRecord))}
          onEvidence={() => setEvidenceFor(selectedRecord)}
          onDecide={() => setDecisionFor(selectedRecord)}
          data={data!}
          onRepeat={() => {
            const r = {
              ...structuredClone(selectedRecord),
              id: "",
              title: selectedRecord.title,
              date: todayStore(),
              nextReview: offsetDate(todayStore(), 7),
              status: "Open" as const,
              result: "",
              createdAt: "",
              updatedAt: "",
              evidenceLevel: "Pending confirmation" as const,
            };
            setEditor(r);
          }}
        />
      )}
      {editor && (
        <RecordEditor
          record={editor}
          onClose={() => setEditor(null)}
          onSave={async (r) => {
            const d = await mutate({ type: "saveRecord", record: r });
            setEditor(null);
            if (!r.id) {
              setSelected(d.workspace.records.at(-1)!.id);
              setDetailTab("overview");
            }
          }}
          saving={saving}
          data={data!}
        />
      )}
      {evidenceFor && (
        <EvidenceEditor
          onClose={() => setEvidenceFor(null)}
          saving={saving}
          onSave={async (e) => {
            await mutate({
              type: "addEvidence",
              recordId: evidenceFor.id,
              evidence: e,
            });
            setEvidenceFor(null);
          }}
        />
      )}
      {decisionFor && (
        <DecisionEditor
          record={decisionFor}
          saving={saving}
          onClose={() => setDecisionFor(null)}
          onSave={async (c) => {
            await mutate({ type: "decision", recordId: decisionFor.id, ...c });
            setDecisionFor(null);
            setDetailTab("history");
          }}
        />
      )}
      {measurement && (
        <MeasurementEditor
          initial={measurement}
          products={products}
          saving={saving}
          onClose={() => setMeasurement(null)}
          onSave={async (m) => {
            await mutate({ type: "saveMeasurement", measurement: m });
            setMeasurement(null);
          }}
        />
      )}
      {showHelp && (
        <Dialog
          title="Your operating workspace"
          onClose={() => setShowHelp(false)}
        >
          <div className="dialog-body guide">
            <div className="guide-intro">
              <BookOpen size={28} />
              <h3>Workspace guide</h3>
            </div>
            <h4>Keep customer information minimal</h4>
            <p>
              Use order references and masked transaction IDs. Keep passwords,
              API keys and full payment details out of workspace notes.
            </p>
            <h4>Proposals, then approval</h4>
            <p>
              Every operational change stays a proposal with a rollback plan.
              Approval only saves your decision here. This plugin has no tools
              to change WooCommerce, payments, ads, pixels, content, or send
              communications.
            </p>
            <h4>Start with your store</h4>
            <p>
              The workspace starts empty. Suggested area briefs are review
              checklists, not verified facts about your store. Add records
              and dated evidence as you work.
            </p>
            <h4>Save and compare</h4>
            <p>
              Signed-in records persist across sessions and devices. Add daily
              measurements with one consistent scope and source; missing
              observations remain missing. Decisions and saved changes retain
              their history. Weekly records are reusable checklists, not
              scheduled automations.
            </p>
            <h4>Workspace access</h4>
            <p>
              This is a shared WordPress workspace for administrators with the
              Operations Hub capability. Each change records the administrator
              who saved it. A saved approval does not execute an external
              action.
            </p>
            <button
              className="button primary"
              onClick={() => setShowHelp(false)}
            >
              Back to workspace
              <ArrowRight size={15} />
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
function RecordList({
  records,
  onOpen,
  compact = false,
  risk = false,
}: {
  records: RecordItem[];
  onOpen: (r: RecordItem, tab?: string) => void;
  compact?: boolean;
  risk?: boolean;
}) {
  if (!records.length)
    return (
      <Empty
        title="Nothing in this selection"
        description="Try another filter or create a record for this workstream."
      />
    );
  return (
    <div className={`record-list ${compact ? "compact" : ""}`}>
      <div className="record-table-head">
        <span>RECORD / WORKSTREAM</span>
        <span>{risk ? "RISK SCORE" : "PRIORITY"}</span>
        <span>STATUS</span>
        {!compact && <span>NEXT REVIEW</span>}
        <span />
      </div>
      {records.map((r) => (
        <button className="record-row" key={r.id} onClick={() => onOpen(r)}>
          <div className="record-main">
            <ModuleIcon id={r.module} />
            <div>
              <strong>{r.title}</strong>
              <span>
                {r.id}
                <b>·</b>
                {compact ? moduleFor(r.module).label : r.product}
                <b>·</b>
                {r.evidenceLevel === "Verified" ? (
                  <span className="verified-text">Verified</span>
                ) : (
                  "To confirm"
                )}
              </span>
            </div>
          </div>
          <div>
            {risk ? (
              <span
                className={`risk-score ${r.riskImpact * r.riskLikelihood >= 15 ? "high-risk" : ""}`}
              >
                {r.riskImpact * r.riskLikelihood}
                <small>/25</small>
              </span>
            ) : (
              <Badge value={r.priority} small />
            )}
          </div>
          <div>
            <Badge value={r.status} small />
          </div>
          {!compact && (
            <div className="record-date">
              <span>{fmtDate(r.nextReview)}</span>
              <small>{r.owner}</small>
            </div>
          )}
          <ChevronRight size={15} />
        </button>
      ))}
    </div>
  );
}
function RecordDrawer({
  record: r,
  tab,
  setTab,
  onClose,
  onEdit,
  onEvidence,
  onDecide,
  onRepeat,
  data,
}: {
  record: RecordItem;
  tab: string;
  setTab: (t: string) => void;
  onClose: () => void;
  onEdit: () => void;
  onEvidence: () => void;
  onDecide: () => void;
  onRepeat: () => void;
  data: WorkspaceResponse;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const decisions = data.workspace.decisions
    .filter((d) => d.recordId === r.id)
    .slice()
    .reverse();
  const missing = [
    !r.proposedChange && "proposed change",
    !r.rollbackPlan && "rollback plan",
    !r.successCriteria && "success criteria",
    r.owner === "Unassigned" && "named owner",
    !r.nextReview && "next review",
    !r.evidence.length && "source evidence",
  ].filter(Boolean);
  return (
    <dialog
      ref={ref}
      className="record-drawer"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="drawer-content">
        <div className="drawer-top">
          <span>
            <ModuleIcon id={r.module} />
            {moduleFor(r.module).label}
            <b> / </b>
            {r.id}
          </span>
          <button
            className="icon-button"
            aria-label="Close record"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        <div className="drawer-title">
          <div className="badge-row">
            <Badge value={r.priority} />
            <Badge value={r.status} />
          </div>
          <h2>{r.title}</h2>
          <div className="drawer-meta">
            <span>{r.product}</span>
            <span>{r.channel}</span>
            <Badge value={r.evidenceLevel} small />
          </div>
        </div>
        <div className="drawer-tabs" role="tablist" aria-label="Record details">
          {["overview", "evidence", "proposal", "history"].map((t) => (
            <button
              role="tab"
              aria-selected={tab === t}
              key={t}
              className={tab === t ? "active" : ""}
              onClick={() => setTab(t)}
            >
              {t[0].toUpperCase() + t.slice(1)}
              {t === "evidence" && <span>{r.evidence.length}</span>}
              {t === "history" && <span>{decisions.length}</span>}
            </button>
          ))}
        </div>
        <div className="drawer-body">
          {tab === "overview" && (
            <>
              <div className="detail-facts">
                <div>
                  <span>Responsible owner</span>
                  <strong>{r.owner}</strong>
                </div>
                <div>
                  <span>Next review</span>
                  <strong>{fmtDate(r.nextReview)}</strong>
                </div>
                <div>
                  <span>Observed / recorded on</span>
                  <strong>{fmtDate(r.date)}</strong>
                </div>
                <div>
                  <span>Record type</span>
                  <strong>{r.kind}</strong>
                </div>
              </div>
              <Detail label="Context" value={r.description} />
              <Detail
                label="Working hypothesis"
                value={r.hypothesis || "No hypothesis recorded."}
              />
              <div className="module-field-list">
                <h3>{moduleFor(r.module).label} details</h3>
                {moduleFor(r.module).fields.map((f) => (
                  <div key={f}>
                    <span>{f}</span>
                    <strong>{r.fields[f] || "Not recorded"}</strong>
                  </div>
                ))}
              </div>
              <Detail
                label="Observed result"
                value={
                  r.result ||
                  "No result recorded. A proposal is not a measured outcome."
                }
              />
              <div className="risk-detail">
                <ShieldAlert size={17} />
                <span>
                  Working risk assessment:{" "}
                  <strong>
                    {r.riskLikelihood} likelihood × {r.riskImpact} impact ={" "}
                    {r.riskLikelihood * r.riskImpact}/25
                  </strong>
                </span>
              </div>
              {r.module === "weekly" && (
                <button
                  className="button secondary"
                  disabled={!data.canEdit}
                  onClick={onRepeat}
                >
                  <CalendarDays size={15} />
                  Create next weekly review
                </button>
              )}
            </>
          )}
          {tab === "evidence" && (
            <>
              <div className="detail-section-heading">
                <h3>Source trail</h3>
                <button
                  className="button secondary"
                  disabled={!data.canEdit}
                  onClick={onEvidence}
                >
                  <Plus size={14} />
                  Add evidence
                </button>
              </div>
              {r.evidence.map((e) => (
                <article className="source-card" key={e.id}>
                  <div>
                    <FileText size={17} />
                    <h4>{e.label}</h4>
                  </div>
                  <p>{e.note}</p>
                  <div className="source-footer">
                    <Badge value={e.classification} small />
                    <span>{fmtDate(e.date)}</span>
                    {e.url && (
                      <a href={e.url} target="_blank" rel="noreferrer noopener">
                        Open source
                        <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                </article>
              ))}
              {!r.evidence.length && (
                <Empty
                  title="No evidence attached"
                  description="Add a source label, a dated note, and an optional link."
                />
              )}
              <p className="field-help">
                Adding evidence does not automatically mark the record verified.
                Record verification explicitly after checking the source.
              </p>
            </>
          )}
          {tab === "proposal" && (
            <>
              <div className="proposal-boundary">
                <LockKeyhole size={17} />
                <span>
                  Review only. Nothing will be changed or sent outside this
                  workspace.
                </span>
              </div>
              <Detail
                label="Proposed change"
                value={r.proposedChange || "No change proposed yet."}
              />
              <Detail
                label="Rollback plan"
                value={
                  r.rollbackPlan ||
                  "A reversible plan is required before approval."
                }
              />
              <Detail
                label="Success criteria"
                value={
                  r.successCriteria || "Define how the outcome will be checked."
                }
              />
              <Detail
                label="Observed result"
                value={r.result || "Awaiting an observed outcome."}
              />
              {r.status === "Awaiting approval" ? (
                <>
                  {missing.length > 0 && (
                    <div className="missing-note">
                      <AlertTriangle size={17} />
                      <span>Before approval, add: {missing.join(", ")}.</span>
                    </div>
                  )}
                  <button
                    className="button primary full-button"
                    disabled={!data.canEdit}
                    onClick={onDecide}
                  >
                    <ClipboardCheck size={16} />
                    Record a decision
                  </button>
                </>
              ) : (
                <p className="field-help">
                  Edit this record and choose Awaiting approval to submit a new
                  or revised proposal.
                </p>
              )}
            </>
          )}
          {tab === "history" && (
            <>
              {decisions.map((d) => (
                <article className="source-card" key={d.id}>
                  <div>
                    <Badge value={d.disposition} />
                    <span className="muted">{timeDate(d.at)} {config.timezone}</span>
                  </div>
                  <h4>{d.title}</h4>
                  <p>{d.reason}</p>
                  <Detail label="Revisit when" value={d.revisitWhen} />
                  <details>
                    <summary>Proposal and rollback at decision time</summary>
                    <p>{d.proposal}</p>
                    <p>
                      <strong>Rollback:</strong> {d.rollback}
                    </p>
                  </details>
                  <small>
                    {d.actor} · {d.evidenceLevel}
                  </small>
                </article>
              ))}
              {!decisions.length && (
                <Empty
                  title="No decision recorded yet"
                  description="The rationale, evidence status, and proposal snapshot will stay here after review."
                />
              )}
              <h3 className="subheading">Saved record changes</h3>
              {data.audit
                .filter((a) => a.recordId === r.id)
                .map((a) => (
                  <div className="record-audit" key={a.id}>
                    <History size={14} />
                    <div>
                      <strong>{a.action}</strong>
                      <span>
                        {timeDate(a.at)} {config.timezone} · {a.actor}
                      </span>
                    </div>
                  </div>
                ))}
              <p className="field-help">
                Decision history is retained. Editing an approved record
                supersedes the approval and returns it for review.
              </p>
            </>
          )}
        </div>
        <div className="drawer-bottom">
          <span>
            <Clock3 size={13} />
            Updated {fmtDate(r.updatedAt)}
          </span>
          <button
            className="button primary"
            disabled={!data.canEdit}
            onClick={onEdit}
          >
            <Pencil size={14} />
            Edit record
          </button>
        </div>
      </div>
    </dialog>
  );
}
function Detail({ label, value }: { label: string; value: string }) {
  return (
    <section className="detail-block">
      <h3>{label}</h3>
      <p>{value}</p>
    </section>
  );
}
function RecordEditor({
  record,
  onClose,
  onSave,
  saving,
  data,
}: {
  record: RecordItem;
  onClose: () => void;
  onSave: (r: RecordItem) => Promise<void>;
  saving: boolean;
  data: WorkspaceResponse;
}) {
  const [r, setR] = useState(record),
    [err, setErr] = useState(""),
    [section, setSection] = useState("details");
  const set = (key: keyof RecordItem, value: unknown) =>
    setR((v) => ({ ...v, [key]: value }));
  const related = data.workspace.decisions.filter(
    (d) =>
      d.recordId === r.id ||
      (r.title.length > 5 &&
        r.title
          .toLowerCase()
          .split(/\W+/)
          .filter((w) => w.length > 4 && d.title.toLowerCase().includes(w))
          .length >= 2),
  );
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      await onSave(r);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Unable to save.");
    }
  };
  return (
    <Dialog
      title={r.id ? "Edit record" : "New operational record"}
      onClose={onClose}
      wide
    >
      <form noValidate onSubmit={submit}>
        <div className="editor-tabs">
          {["details", "analysis & proposal", "workstream fields"].map((s) => (
            <button
              type="button"
              key={s}
              className={section === s ? "active" : ""}
              onClick={() => setSection(s)}
            >
              {s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        <div className="dialog-body">
          <p className="form-note">
            <ShieldCheck size={14} />
            This saves a workspace record. It never changes a source system.
          </p>
          {related.length > 0 && (
            <details className="related-decisions">
              <summary>
                <History size={14} />
                {related.length} related decision
                {related.length === 1 ? "" : "s"} — review before repeating
                analysis
              </summary>
              {related.map((d) => (
                <div key={d.id}>
                  <strong>{d.title}</strong>
                  <p>{d.reason}</p>
                  <small>Revisit: {d.revisitWhen}</small>
                </div>
              ))}
            </details>
          )}
          <div
            className={section === "details" ? "form-grid" : "form-grid hidden"}
          >
            <Field label="Title" wide>
              <input
                required
                minLength={3}
                maxLength={240}
                value={r.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <Field label="Workstream">
              <select
                value={r.module}
                onChange={(e) =>
                  setR((v) => ({
                    ...v,
                    module: e.target.value as ModuleId,
                    fields: {},
                  }))
                }
              >
                {MODULES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Record type">
              <select
                value={r.kind}
                onChange={(e) => set("kind", e.target.value)}
              >
                {KINDS.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </Field>
            <Field label="Priority">
              <select
                value={r.priority}
                onChange={(e) => set("priority", e.target.value)}
              >
                {PRIORITIES.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </Field>
            <Field
              label="Status"
              hint="Approve or reject through the decision review."
            >
              <select
                value={r.status}
                onChange={(e) => set("status", e.target.value)}
              >
                {STATES.filter(
                  (v) =>
                    !["Approved", "Rejected"].includes(v) ||
                    v === record.status,
                ).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </Field>
            <Field label="Product / variant">
              <input
                required
                value={r.product}
                list="products-list"
                onChange={(e) => set("product", e.target.value)}
              />
              <datalist id="products-list">
                {Array.from(
                  new Set(data.workspace.records.map((x) => x.product)),
                ).map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </datalist>
            </Field>
            <Field label="Channel">
              <input
                required
                list="channel-list"
                value={r.channel}
                onChange={(e) => set("channel", e.target.value)}
              />
              <datalist id="channel-list">
                {CHANNELS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </datalist>
            </Field>
            <Field label="Responsible owner">
              <input
                required
                value={r.owner}
                placeholder="Name or role"
                onChange={(e) => set("owner", e.target.value)}
              />
            </Field>
            <Field
              label="Evidence status"
              hint="Verified requires a verified source entry."
            >
              <select
                value={r.evidenceLevel}
                onChange={(e) => set("evidenceLevel", e.target.value)}
              >
                {LEVELS.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </Field>
            <Field label="Observation date">
              <input
                type="date"
                required
                value={r.date}
                onInput={(e) => set("date", e.currentTarget.value)}
              />
            </Field>
            <Field label="Next review date">
              <input
                type="date"
                value={r.nextReview}
                onInput={(e) => set("nextReview", e.currentTarget.value)}
              />
            </Field>
            <Field label="Context / evidence summary" wide>
              <textarea
                rows={4}
                value={r.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
          </div>
          <div
            className={
              section === "analysis & proposal"
                ? "form-grid"
                : "form-grid hidden"
            }
          >
            <Field
              label="Working hypothesis"
              wide
              hint="Keep interpretations separate from observations."
            >
              <textarea
                rows={3}
                value={r.hypothesis}
                onChange={(e) => set("hypothesis", e.target.value)}
              />
            </Field>
            <Field label="Proposed change" wide>
              <textarea
                rows={3}
                value={r.proposedChange}
                onChange={(e) => set("proposedChange", e.target.value)}
              />
            </Field>
            <Field
              label="Rollback plan"
              wide
              hint="Explain how the proposed change can be withdrawn or reversed."
            >
              <textarea
                rows={3}
                value={r.rollbackPlan}
                onChange={(e) => set("rollbackPlan", e.target.value)}
              />
            </Field>
            <Field label="Expected result / success criteria" wide>
              <textarea
                rows={3}
                value={r.successCriteria}
                onChange={(e) => set("successCriteria", e.target.value)}
              />
            </Field>
            <Field
              label="Observed result"
              wide
              hint="Required before resolving a record."
            >
              <textarea
                rows={3}
                value={r.result}
                onChange={(e) => set("result", e.target.value)}
              />
            </Field>
            <Field label="Risk likelihood (working assessment)">
              <select
                value={r.riskLikelihood}
                onChange={(e) => set("riskLikelihood", Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} ·{" "}
                    {
                      ["Very low", "Low", "Possible", "Likely", "Very likely"][
                        n - 1
                      ]
                    }
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Risk impact (working assessment)">
              <select
                value={r.riskImpact}
                onChange={(e) => set("riskImpact", Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} ·{" "}
                    {
                      ["Minor", "Limited", "Moderate", "Significant", "Severe"][
                        n - 1
                      ]
                    }
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div
            className={
              section === "workstream fields" ? "form-grid" : "form-grid hidden"
            }
          >
            {moduleFor(r.module).fields.map((f) => (
              <Field key={f} label={f}>
                <input
                  value={r.fields[f] || ""}
                  onChange={(e) =>
                    setR((v) => ({
                      ...v,
                      fields: { ...v.fields, [f]: e.target.value },
                    }))
                  }
                />
              </Field>
            ))}
            <div className="wide field-help">
              Use masked references for orders and payments. Add source links
              and dated verification notes through the Evidence tab after
              saving.
            </div>
          </div>
          {err && (
            <div className="error-banner" role="alert">
              {err}
            </div>
          )}
          {record.status === "Approved" && (
            <p className="missing-note">
              Saving changes will supersede the existing approval and require a
              new decision.
            </p>
          )}
        </div>
        <div className="dialog-actions">
          <button
            type="button"
            className="button secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button type="submit" className="button primary" disabled={saving}>
            {saving ? (
              <Loader2 className="spin" size={15} />
            ) : (
              <Check size={15} />
            )}
            Save record
          </button>
        </div>
      </form>
    </Dialog>
  );
}
function EvidenceEditor({
  onClose,
  onSave,
  saving,
}: {
  onClose: () => void;
  onSave: (e: Evidence) => Promise<void>;
  saving: boolean;
}) {
  const [e, setE] = useState<Evidence>({
      id: "",
      label: "",
      url: "",
      note: "",
      date: todayStore(),
      classification: "Pending confirmation",
    }),
    [err, setErr] = useState("");
  return (
    <Dialog title="Add source evidence" onClose={onClose}>
      <form
        onSubmit={async (ev) => {
          ev.preventDefault();
          setErr("");
          try {
            await onSave(e);
          } catch (err) {
            setErr(err instanceof Error ? err.message : "Unable to save.");
          }
        }}
      >
        <div className="dialog-body form-grid">
          <Field label="Source label" wide>
            <input
              required
              value={e.label}
              placeholder="e.g. Processor response · support case reference"
              onChange={(v) => setE({ ...e, label: v.target.value })}
            />
          </Field>
          <Field label="Source URL (optional)" wide>
            <input
              type="url"
              value={e.url}
              placeholder="https://…"
              onChange={(v) => setE({ ...e, url: v.target.value })}
            />
          </Field>
          <Field label="Observation / verification date">
            <input
              type="date"
              required
              value={e.date}
              onInput={(v) => setE({ ...e, date: v.currentTarget.value })}
            />
          </Field>
          <Field label="Evidence classification">
            <select
              value={e.classification}
              onChange={(v) =>
                setE({
                  ...e,
                  classification: v.target.value as Evidence["classification"],
                })
              }
            >
              {LEVELS.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </Field>
          <Field
            label="What the source establishes"
            wide
            hint="For Verified, explain what was checked and by whom. For a third-party claim, name the source and preserve uncertainty."
          >
            <textarea
              required
              rows={5}
              value={e.note}
              onChange={(v) => setE({ ...e, note: v.target.value })}
            />
          </Field>
          {err && (
            <div className="error-banner wide" role="alert">
              {err}
            </div>
          )}
        </div>
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary" disabled={saving}>
            Save evidence
          </button>
        </div>
      </form>
    </Dialog>
  );
}
function DecisionEditor({
  record: r,
  onClose,
  onSave,
  saving,
}: {
  record: RecordItem;
  onClose: () => void;
  onSave: (c: Record<string, unknown>) => Promise<void>;
  saving: boolean;
}) {
  const [disposition, setDisposition] = useState("Approved"),
    [reason, setReason] = useState(""),
    [revisitWhen, setRevisit] = useState(""),
    [ack, setAck] = useState(false),
    [err, setErr] = useState("");
  return (
    <Dialog title="Record a decision" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setErr("");
          try {
            await onSave({
              disposition,
              reason,
              revisitWhen,
              acknowledge: ack,
            });
          } catch (e) {
            setErr(e instanceof Error ? e.message : "Unable to save.");
          }
        }}
      >
        <div className="dialog-body">
          <h3>{r.title}</h3>
          <div className="decision-options">
            {["Approved", "Deferred", "Rejected"].map((v) => (
              <button
                type="button"
                key={v}
                className={disposition === v ? "selected" : ""}
                onClick={() => setDisposition(v)}
              >
                {v === "Approved" ? (
                  <Check size={15} />
                ) : v === "Deferred" ? (
                  <Clock3 size={15} />
                ) : (
                  <X size={15} />
                )}{" "}
                {v === "Approved"
                  ? "Approve"
                  : v === "Deferred"
                    ? "Defer"
                    : "Reject"}
              </button>
            ))}
          </div>
          <div className="form-grid">
            <Field label="Decision rationale" wide>
              <textarea
                required
                minLength={5}
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="What evidence supports this decision? Which uncertainty remains?"
              />
            </Field>
            <Field label="Revisit when / next checkpoint" wide>
              <textarea
                required
                minLength={3}
                rows={2}
                value={revisitWhen}
                onChange={(e) => setRevisit(e.target.value)}
                placeholder="A date, new evidence, or a measurable condition"
              />
            </Field>
          </div>
          <div className="decision-evidence-note">
            <Badge value={r.evidenceLevel} />
            <p>
              Evidence status is preserved in the decision. Approval does not
              turn a pending claim into a verified fact.
            </p>
          </div>
          <label className="acknowledgement">
            <input
              type="checkbox"
              required
              checked={ack}
              onChange={(e) => setAck(e.target.checked)}
            />
            <span>
              I am recording a decision only. No external change, payment,
              campaign update, publication, or message will be executed.
            </span>
          </label>
          {err && (
            <div className="error-banner" role="alert">
              {err}
            </div>
          )}
        </div>
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary" disabled={saving || !ack}>
            Save decision
          </button>
        </div>
      </form>
    </Dialog>
  );
}
function MeasurementEditor({
  initial,
  products,
  onClose,
  onSave,
  saving,
}: {
  initial: Partial<Measurement>;
  products: string[];
  onClose: () => void;
  onSave: (m: Measurement) => Promise<void>;
  saving: boolean;
}) {
  const [m, setM] = useState<Measurement>({
      id: "",
      metric: "paid_orders",
      value: 0,
      date: todayStore(),
      module: "analytics",
      channel: "WooCommerce",
      product: "All products",
      source: "",
      url: "",
      scope: "",
      evidenceLevel: "Pending confirmation",
      createdAt: "",
      ...initial,
    }),
    [err, setErr] = useState(""),
    [valueText, setValueText] = useState(
      initial.value === undefined ? "" : String(initial.value),
    );
  const set = (key: keyof Measurement, value: unknown) =>
    setM((v) => ({ ...v, [key]: value }));
  return (
    <Dialog
      title={m.id ? "Correct a measurement" : "Add a daily measurement"}
      onClose={onClose}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setErr("");
          try {
            await onSave({ ...m, value: Number(valueText) });
          } catch (e) {
            setErr(e instanceof Error ? e.message : "Unable to save.");
          }
        }}
      >
        <div className="dialog-body form-grid">
          <Field label="Metric" hint={
            m.metric === "revenue" || m.metric === "ad_spend"
              ? `Use ${config.currency} only. Currency is not stored per observation; keep other currencies in a separate source.`
              : undefined
          }>
            <select
              value={m.metric}
              onChange={(e) => set("metric", e.target.value)}
            >
              {METRICS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} ({v.unit})
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Value"
            hint="Enter an observed number; leave missing days unrecorded."
          >
            <input
              type="number"
              step="any"
              min="0"
              required
              value={valueText}
              onChange={(e) => setValueText(e.target.value)}
            />
          </Field>
          <Field label="Observation date (store time)">
            <input
              type="date"
              required
              value={m.date}
              onInput={(e) => set("date", e.currentTarget.value)}
            />
          </Field>
          <Field label="Workstream">
            <select
              value={m.module}
              onChange={(e) => set("module", e.target.value)}
            >
              {MODULES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Channel">
            <input
              required
              list="measure-channels"
              value={m.channel}
              onChange={(e) => set("channel", e.target.value)}
            />
            <datalist id="measure-channels">
              {CHANNELS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </datalist>
          </Field>
          <Field label="Product / variant">
            <input
              required
              list="measure-products"
              value={m.product}
              onChange={(e) => set("product", e.target.value)}
            />
            <datalist id="measure-products">
              {products.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </datalist>
          </Field>
          <Field
            label="Comparable scope"
            wide
            hint="Reuse the same scope for each day. Include campaign/account, attribution window and whether totals overlap."
          >
            <input
              required
              minLength={3}
              value={m.scope}
              placeholder="e.g. Campaign A · paid clicks · 7-day click attribution"
              onChange={(e) => set("scope", e.target.value)}
            />
          </Field>
          <Field label="Source / verification note" wide>
            <textarea
              required
              minLength={3}
              rows={3}
              value={m.source}
              onChange={(e) => set("source", e.target.value)}
            />
          </Field>
          <Field label="Source URL (optional)" wide>
            <input
              type="url"
              value={m.url}
              onChange={(e) => set("url", e.target.value)}
            />
          </Field>
          <Field label="Evidence classification" wide>
            <select
              value={m.evidenceLevel}
              onChange={(e) => set("evidenceLevel", e.target.value)}
            >
              {LEVELS.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </Field>
          {err && (
            <div className="error-banner wide" role="alert">
              {err}
            </div>
          )}
        </div>
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary" disabled={saving}>
            Save measurement
          </button>
        </div>
      </form>
    </Dialog>
  );
}
function CompareView({
  data,
  filters,
  onAdd,
  onEdit,
}: {
  data: WorkspaceResponse;
  filters: Filters;
  onAdd: () => void;
  onEdit: (m: Measurement) => void;
}) {
  const today = todayStore();
  const [aStart, setAS] = useState(offsetDate(today, -6)),
    [aEnd, setAE] = useState(today),
    [bStart, setBS] = useState(offsetDate(today, -13)),
    [bEnd, setBE] = useState(offsetDate(today, -7)),
    [metric, setMetric] = useState("paid_orders"),
    [scope, setScope] = useState("");
  const evidence = filters.evidence || "Verified";
  const eligible = data.workspace.measurements.filter(
    (m) =>
      (!filters.product || m.product === filters.product) &&
      (!filters.channel || m.channel === filters.channel) &&
      m.evidenceLevel === evidence &&
      (!filters.search ||
        `${m.source} ${m.scope} ${m.product}`
          .toLowerCase()
          .includes(filters.search.toLowerCase())),
  );
  const metricRows = eligible.filter((m) => m.metric === metric);
  const key = (m: Measurement) =>
    [m.module, m.channel, m.product, m.scope.trim().toLowerCase()].join(" | ");
  const scopes = Array.from(
    new Map(metricRows.map((m) => [key(m), m])).entries(),
  );
  const effective = scopes.some(([k]) => k === scope)
    ? scope
    : scopes[0]?.[0] || "";
  const comparable = metricRows.filter((m) => key(m) === effective);
  const a = compareMeasurements(comparable, metric, aStart, aEnd),
    b = compareMeasurements(comparable, metric, bStart, bEnd);
  const cfg = METRICS.find((m) => m.id === metric)!;
  const valid = !!(
    aStart &&
    aEnd &&
    bStart &&
    bEnd &&
    aStart <= aEnd &&
    bStart <= bEnd
  );
  const overlap = valid && aStart <= bEnd && bStart <= aEnd;
  const days = (s: string, e: string) =>
    valid ? Math.round((Date.parse(e) - Date.parse(s)) / 86400000) + 1 : 0;
  const format = (v: number | null) =>
    v === null
      ? "—"
      : cfg.unit === config.currency
        ? new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: config.currency,
            maximumFractionDigits: 2,
          }).format(v)
        : v.toLocaleString("en-US");
  const delta = a.value !== null && b.value !== null ? a.value - b.value : null;
  const recs = filterRecords(data.workspace.records, {
    ...filters,
    from: "",
    to: "",
  });
  const count = (s: string, e: string) =>
    recs.filter((r) => r.date >= s && r.date <= e).length;
  const measurementList = eligible
    .filter(
      (m) =>
        (!filters.from || m.date >= filters.from) &&
        (!filters.to || m.date <= filters.to),
    )
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <div className="compare-heading">
        <span>
          <BarChart3 size={18} />
          Compare a consistent scope
        </span>
        <button
          className="button primary"
          disabled={!data.canEdit}
          onClick={onAdd}
        >
          <Plus size={15} />
          Add measurement
        </button>
      </div>
      <div className="period-grid">
        <div className="period-card">
          <div>
            <span className="period-letter">A</span>
            <strong>Current period</strong>
            <small>{days(aStart, aEnd)} days</small>
          </div>
          <div className="period-inputs">
            <Field label="Current period start">
              <input
                type="date"
                required
                value={aStart}
                onInput={(e) => setAS(e.currentTarget.value)}
              />
            </Field>
            <span>→</span>
            <Field label="Current period end">
              <input
                type="date"
                required
                value={aEnd}
                onInput={(e) => setAE(e.currentTarget.value)}
              />
            </Field>
          </div>
        </div>
        <div className="period-card">
          <div>
            <span className="period-letter previous">B</span>
            <strong>Comparison period</strong>
            <small>{days(bStart, bEnd)} days</small>
          </div>
          <div className="period-inputs">
            <Field label="Comparison period start">
              <input
                type="date"
                required
                value={bStart}
                onInput={(e) => setBS(e.currentTarget.value)}
              />
            </Field>
            <span>→</span>
            <Field label="Comparison period end">
              <input
                type="date"
                required
                value={bEnd}
                onInput={(e) => setBE(e.currentTarget.value)}
              />
            </Field>
          </div>
        </div>
      </div>
      {(!valid || overlap) && (
        <div className="error-banner">
          {!valid
            ? "Select valid date ranges."
            : "These periods overlap. Select non-overlapping periods for comparison."}
        </div>
      )}
      {valid && !overlap && days(aStart, aEnd) !== days(bStart, bEnd) && (
        <div className="missing-note">
          Periods have different lengths. Totals are not normalized; interpret
          changes with care.
        </div>
      )}
      <section className="panel comparison-panel">
        <div className="comparison-controls">
          <Field label="Measurement">
            <select
              value={metric}
              onChange={(e) => {
                setMetric(e.target.value);
                setScope("");
              }}
            >
              {METRICS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Exact source scope">
            <select
              value={effective}
              onChange={(e) => setScope(e.target.value)}
            >
              {!scopes.length && (
                <option value="">No matching measurements</option>
              )}
              {scopes.map(([k, m]) => (
                <option value={k} key={k}>
                  {m.channel} · {m.product} · {m.scope}
                </option>
              ))}
            </select>
          </Field>
          <Badge value={evidence} />
        </div>
        <div className="comparison-values">
          <div>
            <span>CURRENT PERIOD</span>
            <strong>{valid && !overlap ? format(a.value) : "—"}</strong>
            <small>
              {a.count} observations · {a.days}/{days(aStart, aEnd)} days
              covered
            </small>
          </div>
          <div>
            <span>COMPARISON PERIOD</span>
            <strong>{valid && !overlap ? format(b.value) : "—"}</strong>
            <small>
              {b.count} observations · {b.days}/{days(bStart, bEnd)} days
              covered
            </small>
          </div>
          <div>
            <span>CHANGE · A − B</span>
            <strong>
              {valid && !overlap && delta !== null
                ? `${delta > 0 ? "+" : ""}${format(delta)}`
                : "—"}
            </strong>
            <small>
              {delta === null
                ? "Both periods need evidence"
                : b.value === 0
                  ? "Percentage unavailable: zero baseline"
                  : `${((delta / b.value!) * 100).toFixed(1)}% vs. comparison`}
            </small>
          </div>
        </div>
        <div className="comparison-method">
          <CircleHelp size={15} />
          <span>
            {cfg.aggregation === "last"
              ? "Uses the latest observed snapshot within each period, never a sum of stock or index snapshots."
              : "Sums recorded daily observations in one exact scope. Missing days are not zero and may make totals incomplete."}{" "}
            {evidence !== "Verified"
              ? "These values are unverified claims or pending observations."
              : ""}
          </span>
        </div>
        {!comparable.length && (
          <Empty
            title="No measurements to compare yet"
            description="Add dated observations with a source and consistent scope. The workspace starts without invented sales, spend, stock, or performance numbers."
            action={
              <button
                className="button secondary"
                disabled={!data.canEdit}
                onClick={onAdd}
              >
                <Plus size={14} />
                Add the first measurement
              </button>
            }
          />
        )}
      </section>
      <p className="filter-scope-note">
        The two periods above control the comparison. Product, channel,
        evidence, and search filters apply to measurements; priority and status
        apply only to records. Verified evidence is used unless you select
        another classification. Manual monetary observations use the current
        store currency ({config.currency}) without conversion. If the store
        currency changes, review historical observations before comparing them.
      </p>
      <section className="panel activity-comparison">
        <div className="panel-heading">
          <h2>Operational record comparison</h2>
          <span className="muted">
            By observation date, not business performance
          </span>
        </div>
        <div className="comparison-table">
          <div>
            <span>Measure</span>
            <span>Period A</span>
            <span>Period B</span>
            <span>Difference</span>
          </div>
          <div>
            <strong>Records observed / logged</strong>
            <span>{valid && !overlap ? count(aStart, aEnd) : "—"}</span>
            <span>{valid && !overlap ? count(bStart, bEnd) : "—"}</span>
            <span>
              {valid && !overlap
                ? count(aStart, aEnd) - count(bStart, bEnd)
                : "—"}
            </span>
          </div>
        </div>
        <p className="panel-foot">
          Counts describe workspace records by their observation dates. They
          do not measure changes in store performance.
        </p>
      </section>
      <section className="panel measurements-panel">
        <div className="panel-heading">
          <h2>Measurement register</h2>
          <span className="muted">
            {measurementList.length} observations · global date filters
          </span>
          <button
            className="text-button"
            onClick={() =>
              download(`store-ops-measurements-${today}.json`, {
                filters,
                comparison: {
                  aStart,
                  aEnd,
                  bStart,
                  bEnd,
                  metric,
                  scope: effective,
                },
                observations: measurementList,
              })
            }
          >
            Export evidence
            <ArrowDownToLine size={14} />
          </button>
        </div>
        {measurementList.length ? (
          <div className="measurements-table">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Metric</th>
                  <th>Value</th>
                  <th>Scope / source</th>
                  <th>Evidence</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {measurementList.map((m) => (
                  <tr key={m.id}>
                    <td>{fmtDate(m.date)}</td>
                    <td>
                      {METRICS.find((v) => v.id === m.metric)?.label}
                      <small>
                        {m.channel} · {m.product}
                      </small>
                    </td>
                    <td>
                      {m.value.toLocaleString()}{" "}
                      {METRICS.find((v) => v.id === m.metric)?.unit}
                    </td>
                    <td>
                      {m.scope}
                      <small>{m.source}</small>
                      {m.url && (
                        <a
                          href={m.url}
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          Source
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </td>
                    <td>
                      <Badge value={m.evidenceLevel} small />
                    </td>
                    <td>
                      <button
                        className="icon-button"
                        aria-label={`Edit ${m.metric} measurement`}
                        onClick={() => onEdit(m)}
                        disabled={!data.canEdit}
                      >
                        <Pencil size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="panel-foot">
            No observations match this evidence classification and filter
            selection.
          </p>
        )}
      </section>
    </>
  );
}
