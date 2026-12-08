import React, { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, Beaker, Bell, Boxes, Check,
  ChevronDown, CircleHelp, Clock3, Download, Droplets, Factory, FlaskConical,
  Gauge, LayoutDashboard, Leaf, Menu, Play, Plus, Radio, RotateCcw, Settings2,
  ShieldAlert, Sparkles, Square, Thermometer, Waves, X,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const STAGES = [
  "E-waste sorting",
  "Pre-processing",
  "Prepared metal-containing stream",
  "Selected-metal recovery",
  "Process-liquid treatment",
  "Filtration",
];
const STATUS_OPTIONS = ["Pending", "In Progress", "Completed"];
const DEFAULT_THRESHOLDS = { phMin: 5.5, phMax: 8.5, conductivityMax: 1800, temperatureMax: 40, flowMin: 1.5 };
const NAV_ITEMS = [
  { id: "overview", label: "Dashboard overview", icon: LayoutDashboard },
  { id: "monitoring", label: "Live monitoring", icon: Activity },
  { id: "process", label: "Process status", icon: Factory },
  { id: "recovery", label: "Metal recovery", icon: Boxes },
  { id: "treatment", label: "Liquid treatment", icon: Droplets },
  { id: "alerts", label: "Alerts", icon: Bell },
  { id: "history", label: "Batch history & reports", icon: Clock3 },
  { id: "ai", label: "Future AI analysis", icon: Sparkles },
];
const INITIAL_READINGS = { ph: 6.8, conductivity: 1240, temperature: 27.4, flow: 3.2 };
const INITIAL_STAGES = ["Completed", "Completed", "In Progress", "Pending", "Pending", "Pending"];
const formatTime = (date = new Date()) => date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const makeReading = () => ({
  ph: +(6.2 + Math.random() * 1.7).toFixed(1),
  conductivity: Math.round(920 + Math.random() * 760),
  temperature: +(24 + Math.random() * 9).toFixed(1),
  flow: +(2.1 + Math.random() * 2.2).toFixed(1),
});

function readStored(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function App() {
  const [activePage, setActivePage] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [readings, setReadings] = useState(INITIAL_READINGS);
  const [history, setHistory] = useState(() => Array.from({ length: 18 }, (_, i) => ({
    time: formatTime(new Date(Date.now() - (17 - i) * 60000)),
    ph: +(6.5 + Math.random() * 0.8).toFixed(1),
    conductivity: Math.round(1100 + Math.random() * 350),
    temperature: +(25 + Math.random() * 5).toFixed(1),
    flow: +(2.5 + Math.random() * 1.3).toFixed(1),
  })));
  const [stages, setStages] = useState(INITIAL_STAGES);
  const [thresholds, setThresholds] = useState(() => readStored("remetra-thresholds", DEFAULT_THRESHOLDS));
  const [batches, setBatches] = useState(() => readStored("remetra-batches", []));
  const [batchId, setBatchId] = useState("RM-2026-001");
  const [observation, setObservation] = useState("");
  const [sensorConnected, setSensorConnected] = useState(true);
  const [notice, setNotice] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  useEffect(() => { localStorage.setItem("remetra-batches", JSON.stringify(batches)); }, [batches]);
  useEffect(() => { localStorage.setItem("remetra-thresholds", JSON.stringify(thresholds)); }, [thresholds]);
  useEffect(() => {
    if (!running || !sensorConnected) return undefined;
    const timer = window.setInterval(() => updateReadings(makeReading()), 3000);
    return () => window.clearInterval(timer);
  }, [running, sensorConnected]);
  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function updateReadings(next) {
    setReadings(next);
    setLastUpdated(new Date());
    setHistory((previous) => [...previous.slice(-23), { time: formatTime(), ...next }]);
  }
  function notify(message, type = "success") { setNotice({ message, type }); }
  function generateReadings() {
    updateReadings(makeReading());
    notify("New simulated sensor readings generated.");
  }
  function resetDemo() {
    setRunning(false);
    setSensorConnected(true);
    setReadings(INITIAL_READINGS);
    setStages(INITIAL_STAGES);
    setThresholds(DEFAULT_THRESHOLDS);
    setHistory((previous) => [...previous.slice(-23), { time: formatTime(), ...INITIAL_READINGS }]);
    setNotice({ message: "Demo readings, thresholds, and process stages reset. Saved batch records were kept.", type: "success" });
  }

  const alerts = useMemo(() => {
    const list = [];
    if (readings.ph < Number(thresholds.phMin) || readings.ph > Number(thresholds.phMax)) list.push({ name: "Abnormal pH reading", detail: `pH ${readings.ph} is outside ${thresholds.phMin}–${thresholds.phMax}.`, icon: FlaskConical, level: "warning" });
    if (readings.conductivity > Number(thresholds.conductivityMax)) list.push({ name: "High conductivity", detail: `${readings.conductivity} µS/cm exceeds ${thresholds.conductivityMax} µS/cm.`, icon: Waves, level: "warning" });
    if (readings.temperature > Number(thresholds.temperatureMax)) list.push({ name: "Temperature warning", detail: `${readings.temperature} °C exceeds ${thresholds.temperatureMax} °C.`, icon: Thermometer, level: "warning" });
    if (readings.flow < Number(thresholds.flowMin)) list.push({ name: "Low flow rate", detail: `${readings.flow} L/min is below ${thresholds.flowMin} L/min.`, icon: Droplets, level: "warning" });
    if (!sensorConnected) list.push({ name: "Sensor connection failure", detail: "Demo sensor link is disconnected.", icon: Radio, level: "critical" });
    return list;
  }, [readings, thresholds, sensorConnected]);
  const completedStages = stages.filter((stage) => stage === "Completed").length;
  const activeStage = stages.findIndex((stage) => stage === "In Progress");
  const currentBatch = batches.length ? batches[0].id : "RM-2026-001";

  function saveBatch(event) {
    event.preventDefault();
    if (!batchId.trim()) {
      notify("Enter a batch ID before saving.", "warning");
      return;
    }
    if (batches.some((batch) => batch.id.toLowerCase() === batchId.trim().toLowerCase())) {
      notify("That batch ID already exists. Choose a unique ID.", "warning");
      return;
    }
    const record = {
      id: batchId.trim(),
      date: new Date().toISOString(),
      observation: observation.trim() || "No process observations recorded.",
      readings: { ...readings },
      stages: [...stages],
    };
    setBatches((previous) => [record, ...previous]);
    setBatchId(`RM-${new Date().getFullYear()}-${String(batches.length + 2).padStart(3, "0")}`);
    setObservation("");
    notify(`Demo batch ${record.id} saved on this device.`);
  }

  function exportCsv() {
    if (!batches.length) {
      notify("There are no saved batch records to export.", "warning");
      return;
    }
    const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
    const rows = [
      ["Batch ID", "Recorded at", "Observation", "pH (simulated)", "Conductivity µS/cm (simulated)", "Temperature °C (simulated)", "Flow L/min (simulated)", "Process stages"],
      ...batches.map((batch) => [batch.id, new Date(batch.date).toLocaleString(), batch.observation, batch.readings.ph, batch.readings.conductivity, batch.readings.temperature, batch.readings.flow, batch.stages.join("; ")]),
    ];
    const csv = rows.map((row) => row.map(quote).join(",")).join("\r\n");
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    link.href = url;
    link.download = "remetra-demo-batch-records.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    notify("Batch records exported as CSV.");
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Leaf size={21} strokeWidth={2.2} /></div>
          <div><div className="brand-name">REMETRA<span>®</span></div><div className="brand-caption">PROCESS INTELLIGENCE</div></div>
          <button className="icon-button mobile-close" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>
        <div className="project-chip"><span className="chip-dot" /> E-WASTE RECOVERY SYSTEM</div>
        <div className="nav-section-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${activePage === id ? "nav-active" : ""}`} onClick={() => { setActivePage(id); setSidebarOpen(false); }}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{id === "alerts" && alerts.length > 0 && <span className="nav-count">{alerts.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="system-card">
            <div className="system-card-top"><span className={`status-pulse ${sensorConnected ? "" : "pulse-off"}`} /><span>{sensorConnected ? "Demo sensors online" : "Demo sensors offline"}</span></div>
            <p>{sensorConnected ? "Simulated data stream active" : "Connection failure simulated"}</p>
            <div className="system-card-foot"><span>NO ESP32 CONNECTED</span><Radio size={14} /></div>
          </div>
          <div className="sidebar-tagline">Recycle <i>•</i> Recover <i>•</i> Rebuild.</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu size={21} /></button><div className="breadcrumb">Workspace <span>/</span> <b>{NAV_ITEMS.find((item) => item.id === activePage)?.label}</b></div></div>
          <div className="topbar-right">
            <div className="connection-pill"><span className={`status-pulse ${sensorConnected ? "" : "pulse-off"}`} />{sensorConnected ? "Demo mode" : "Disconnected"}</div>
            <div className="topbar-date"><span className="date-dot" /> Prototype environment</div>
            <button className="avatar" aria-label="Engineering demo user">E</button>
          </div>
        </header>

        <div className="page-content">
          <div className="demo-banner"><div className="demo-banner-icon"><Activity size={17} /></div><div><strong>DEMO MODE — SIMULATED SENSOR DATA</strong><span>Prototype only. No live hardware or laboratory measurements are connected.</span></div><span className="demo-banner-tag">SIMULATION</span></div>
          <PageHeading activePage={activePage} onReset={resetDemo} onGenerate={generateReadings} onToggle={() => { setRunning((value) => !value); notify(running ? "Automatic demo updates stopped." : "Automatic demo updates started."); }} running={running} />

          {activePage === "overview" && <Overview readings={readings} alerts={alerts} stages={stages} completedStages={completedStages} activeStage={activeStage} sensorConnected={sensorConnected} history={history} setActivePage={setActivePage} lastUpdated={lastUpdated} currentBatch={currentBatch} totalBatches={batches.length} />}
          {activePage === "monitoring" && <Monitoring readings={readings} history={history} updateReadings={updateReadings} notify={notify} running={running} lastUpdated={lastUpdated} />}
          {activePage === "process" && <ProcessStatus stages={stages} setStages={setStages} />}
          {activePage === "recovery" && <Recovery currentBatch={currentBatch} stage={stages[3]} observation={batches[0]?.observation} />}
          {activePage === "treatment" && <Treatment readings={readings} stages={stages} />}
          {activePage === "alerts" && <AlertsPage alerts={alerts} thresholds={thresholds} setThresholds={setThresholds} sensorConnected={sensorConnected} setSensorConnected={setSensorConnected} />}
          {activePage === "history" && <HistoryPage batches={batches} batchId={batchId} setBatchId={setBatchId} observation={observation} setObservation={setObservation} saveBatch={saveBatch} exportCsv={exportCsv} />}
          {activePage === "ai" && <FutureAI />}

          <footer className="page-footer"><span>REMETRA · E-Waste Metal Recovery & Advanced Resource Treatment System</span><span>Engineering prototype <b>·</b> {formatTime(lastUpdated)}</span></footer>
        </div>
        {notice && <div className={`toast toast-${notice.type}`} role="status"><span className="toast-icon">{notice.type === "success" ? <Check size={17} /> : <ShieldAlert size={17} />}</span>{notice.message}<button onClick={() => setNotice(null)} aria-label="Dismiss notification"><X size={15} /></button></div>}
      </main>
    </div>
  );
}

function PageHeading({ activePage, onReset, onGenerate, onToggle, running }) {
  const titles = {
    overview: ["System overview", "A real-time view of your resource recovery process."],
    monitoring: ["Live monitoring", "Simulated sensor telemetry for your process stream."],
    process: ["Process status", "Track and manually update each stage in the demo workflow."],
    recovery: ["Metal recovery", "Selected-metal recovery process overview."],
    treatment: ["Process-liquid treatment", "Monitor treatment stages and liquid parameters."],
    alerts: ["Alerts & thresholds", "Configure demo thresholds and review simulated alerts."],
    history: ["Batch history & reports", "Create local demo batch records and export reports."],
    ai: ["Future AI analysis", "A roadmap for future intelligent process monitoring."],
  };
  const [title, subtitle] = titles[activePage];
  return <section className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> REMETRA / ENGINEERING CONSOLE</div><h1>{title}</h1><p>{subtitle}</p></div><div className="heading-actions"><button className="button button-quiet" onClick={onReset}><RotateCcw size={15} /> Reset demo</button><button className="button button-quiet generate-button" onClick={onGenerate}><Activity size={15} /> New readings</button><button className={`button ${running ? "button-stop" : "button-primary"}`} onClick={onToggle}>{running ? <Square size={14} fill="currentColor" /> : <Play size={15} fill="currentColor" />}{running ? "Stop demo" : "Start demo"}</button></div></section>;
}

function PanelTitle({ icon: Icon, label, note, action }) {
  return <div className="panel-title"><div className="panel-title-icon"><Icon size={17} /></div><div><h2>{label}</h2>{note && <p>{note}</p>}</div>{action && <div className="panel-action">{action}</div>}</div>;
}

function MetricCard({ label, value, unit, icon: Icon, tone, change, note }) {
  return <article className={`metric-card metric-${tone}`}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={17} /></span></div><div className="metric-value">{value}<small>{unit}</small></div><div className="metric-bottom">{change && <span className="metric-change"><ArrowUpRight size={13} /> {change}</span>}<span>{note}</span></div><div className="metric-spark"><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /></div></article>;
}

function StageBadge({ status }) {
  return <span className={`stage-badge badge-${status.toLowerCase().replace(" ", "-")}`}><span />{status}</span>;
}

function Overview({ readings, alerts, stages, completedStages, activeStage, sensorConnected, history, setActivePage, lastUpdated, currentBatch, totalBatches }) {
  const sensors = [
    { label: "pH level", value: readings.ph, unit: "pH", icon: FlaskConical, tone: "mint", change: "in range", note: "Simulated reading" },
    { label: "Conductivity", value: readings.conductivity.toLocaleString(), unit: "µS/cm", icon: Waves, tone: "blue", change: "in range", note: "Simulated reading" },
    { label: "Temperature", value: readings.temperature, unit: "°C", icon: Thermometer, tone: "amber", change: "in range", note: "Simulated reading" },
    { label: "Flow rate", value: readings.flow, unit: "L/min", icon: Droplets, tone: "violet", change: "in range", note: "Simulated reading" },
  ];
  return <>
    <div className="metric-grid overview-metrics">
      <MetricCard label="Total demo batches" value={String(totalBatches).padStart(2, "0")} unit="batches" icon={Boxes} tone="mint" change="Local records" note="Saved demo batches" />
      <MetricCard label="System status" value={sensorConnected ? "Operational" : "Offline"} unit="" icon={Gauge} tone={sensorConnected ? "blue" : "amber"} note="Simulated environment" />
      <MetricCard label="Metal recovery" value={stages[3] === "Completed" ? "Complete" : stages[3] === "In Progress" ? "Active" : "Standby"} unit="" icon={Factory} tone="violet" note="Stage workflow status" />
      <MetricCard label="Liquid treatment" value={stages[4] === "Completed" ? "Complete" : stages[4] === "In Progress" ? "Active" : "Standby"} unit="" icon={Droplets} tone="amber" note="Stage workflow status" />
    </div>
    <div className="sensor-strip">{sensors.map((sensor) => <MetricCard key={sensor.label} {...sensor} />)}</div>
    <div className="overview-main-grid">
      <section className="panel process-panel"><PanelTitle icon={Factory} label="Process overview" note="Current demo workflow progress" action={<button className="text-button" onClick={() => setActivePage("process")}>Manage stages <ArrowUpRight size={14} /></button>} />
        <div className="process-progress-head"><span>Overall progress</span><strong>{Math.round(completedStages / STAGES.length * 100)}%</strong></div><div className="progress-track"><span style={{ width: `${completedStages / STAGES.length * 100}%` }} /></div>
        <div className="mini-stage-list">{STAGES.map((stage, index) => <div className="mini-stage" key={stage}><div className={`stage-marker ${stages[index] === "Completed" ? "marker-done" : stages[index] === "In Progress" ? "marker-current" : ""}`}>{stages[index] === "Completed" ? <Check size={12} /> : String(index + 1).padStart(2, "0")}</div><span className={stages[index] === "Pending" ? "muted" : ""}>{stage}</span><StageBadge status={stages[index]} /></div>)}</div>
      </section>
      <section className="panel chart-panel"><PanelTitle icon={Activity} label="Process signals" note="Live-style simulated telemetry" action={<span className="live-label"><span className="status-pulse" /> DEMO LIVE</span>} />
        <div className="chart-legend"><span><i className="legend-line legend-teal" /> pH</span><span><i className="legend-line legend-blue" /> Temperature °C</span></div>
        <SensorChart data={history} keys={[{ key: "ph", color: "#25c7a2", domain: [0, 14] }, { key: "temperature", color: "#60a5fa", domain: [0, 50] }]} yDomain={[0, "auto"]} />
        <div className="chart-footer"><span>Last updated {formatTime(lastUpdated)}</span><button className="text-button" onClick={() => setActivePage("monitoring")}>View telemetry <ArrowUpRight size={14} /></button></div>
      </section>
    </div>
    <div className="overview-bottom-grid">
      <section className="panel alert-panel"><PanelTitle icon={ShieldAlert} label="Recent alerts" note="Threshold-based demo notifications" action={<button className="text-button" onClick={() => setActivePage("alerts")}>All alerts <ArrowUpRight size={14} /></button>} />
        {alerts.length ? <div className="recent-alerts">{alerts.slice(0, 3).map((alert) => <AlertRow key={alert.name} alert={alert} />)}</div> : <div className="empty-alert"><div className="empty-check"><Check size={16} /></div><div><strong>No active alerts</strong><span>Simulated readings are within configured demo thresholds.</span></div></div>}
      </section>
      <section className="panel batch-panel"><PanelTitle icon={Boxes} label="Current batch" note="Prototype batch context" /><div className="batch-id-row"><span className="batch-id">{currentBatch}</span><span className="demo-chip">DEMO</span></div><div className="batch-details"><span><span>Active stage</span><strong>{activeStage >= 0 ? STAGES[activeStage] : "No stage in progress"}</strong></span><span><span>Sensor connection</span><strong className={sensorConnected ? "text-positive" : "text-warning"}>{sensorConnected ? "Simulated · Connected" : "Simulated · Offline"}</strong></span></div></section>
    </div>
  </>;
}

function SensorChart({ data, keys, yDomain }) {
  return <div className="sensor-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 8, right: 5, left: -19, bottom: 0 }}><defs>{keys.map((item) => <linearGradient key={item.key} id={`fill-${item.key}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={item.color} stopOpacity={0.24} /><stop offset="100%" stopColor={item.color} stopOpacity={0.01} /></linearGradient>)}</defs><CartesianGrid stroke="#263b4b" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="time" tick={{ fill: "#8295a6", fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={32} />{keys.map((item, index) => <YAxis key={item.key} yAxisId={item.key} orientation={index === 0 ? "left" : "right"} domain={item.domain || yDomain} tick={{ fill: "#8295a6", fontSize: 10 }} axisLine={false} tickLine={false} width={38} />)}<Tooltip contentStyle={{ background: "#102435", border: "1px solid #284253", borderRadius: 9, color: "#e5edf3", fontSize: 12 }} labelStyle={{ color: "#92a4b4" }} /><Area isAnimationActive type="monotone" dataKey={keys[0].key} yAxisId={keys[0].key} stroke={keys[0].color} strokeWidth={2} fill={`url(#fill-${keys[0].key})`} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />{keys.slice(1).map((item) => <Area key={item.key} isAnimationActive type="monotone" dataKey={item.key} yAxisId={item.key} stroke={item.color} strokeWidth={2} fill={`url(#fill-${item.key})`} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />)}</AreaChart></ResponsiveContainer></div>;
}

function Monitoring({ readings, history, updateReadings, notify, running, lastUpdated }) {
  const [form, setForm] = useState(readings);
  useEffect(() => setForm(readings), [readings]);
  const cards = [
    { key: "ph", label: "pH Sensor", unit: "pH", icon: FlaskConical, tone: "mint", range: "Typical demo range 6.0–8.0", decimals: 1, chart: "ph" },
    { key: "conductivity", label: "Conductivity Sensor", unit: "µS/cm", icon: Waves, tone: "blue", range: "Simulated process-liquid stream", decimals: 0, chart: "conductivity" },
    { key: "temperature", label: "Temperature Sensor", unit: "°C", icon: Thermometer, tone: "amber", range: "Typical demo range 20–35 °C", decimals: 1, chart: "temperature" },
    { key: "flow", label: "Flow Sensor", unit: "L/min", icon: Droplets, tone: "violet", range: "Simulated circulation flow", decimals: 1, chart: "flow" },
  ];
  function submitReadings(event) {
    event.preventDefault();
    const values = { ph: Number(form.ph), conductivity: Number(form.conductivity), temperature: Number(form.temperature), flow: Number(form.flow) };
    if (Object.values(form).some((value) => value === "") || Object.values(values).some((value) => !Number.isFinite(value) || value < 0) || values.ph > 14) {
      notify("Enter valid non-negative readings (pH must be 0–14).", "warning");
      return;
    }
    updateReadings(values);
    notify("Simulated sensor readings applied.");
  }
  return <>
    <div className="section-note"><span className="status-pulse" /> {running ? "Automatic simulated updates are running every 3 seconds." : "Automatic updates are paused."} Last reading: {formatTime(lastUpdated)} <span className="demo-chip">SIMULATED</span></div>
    <div className="monitor-grid">{cards.map(({ key, label, unit, icon: Icon, tone, range, decimals }) => <article className={`panel sensor-card sensor-${tone}`} key={key}><div className="sensor-card-head"><span className="sensor-icon"><Icon size={19} /></span><span className="sensor-connection"><span className="status-pulse" /> DEMO</span></div><div className="sensor-label">{label}</div><div className="sensor-reading">{readings[key]}<small>{unit}</small></div><div className="sensor-range">{range}</div><div className="sensor-mini-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={history.slice(-14)}><Area isAnimationActive type="monotone" dataKey={key} stroke="var(--sensor-color)" strokeWidth={2} fill="var(--sensor-fill)" dot={false} /></AreaChart></ResponsiveContainer></div><label className="manual-field">Set simulated value<input aria-label={`Set ${label} value`} type="number" step={decimals ? "0.1" : "1"} min="0" value={form[key]} onChange={(event) => setForm((previous) => ({ ...previous, [key]: event.target.value }))} /></label></article>)}</div>
    <div className="monitor-bottom"><section className="panel monitor-chart-panel"><PanelTitle icon={Activity} label="Sensor trend" note="Change a reading or generate a new sample to update the chart." action={<span className="chart-period">Recent samples <ChevronDown size={13} /></span>} /><div className="chart-legend"><span><i className="legend-line legend-teal" /> pH</span><span><i className="legend-line legend-blue" /> Temperature °C</span></div><SensorChart data={history} keys={[{ key: "ph", color: "#25c7a2", domain: [0, 14] }, { key: "temperature", color: "#60a5fa", domain: [0, 50] }]} yDomain={[0, "auto"]} /></section><section className="panel manual-panel"><PanelTitle icon={Settings2} label="Manual input" note="Enter demo sensor values" /><form className="manual-form" onSubmit={submitReadings}><div className="form-grid">{cards.map(({ key, label, unit }) => <label key={key}>{label} <small>({unit})</small><input type="number" min="0" step={key === "conductivity" ? 1 : 0.1} value={form[key]} onChange={(event) => setForm((previous) => ({ ...previous, [key]: event.target.value }))} /></label>)}</div><button className="button button-primary full-button" type="submit"><Check size={15} /> Apply simulated readings</button><div className="form-disclaimer">Manual values are for demonstration only. They are added to the sensor trend as a new sample.</div></form></section></div>
  </>;
}

function ProcessStatus({ stages, setStages }) {
  const updateStage = (index, status) => setStages((previous) => previous.map((item, i) => i === index ? status : item));
  return <><div className="section-note"><Factory size={15} /> Workflow statuses can be manually adjusted for this local demo. No equipment control is performed.</div><section className="panel full-panel"><PanelTitle icon={Factory} label="Recovery & treatment workflow" note={`${stages.filter((stage) => stage === "Completed").length} of ${STAGES.length} stages completed`} action={<span className="demo-chip">MANUAL DEMO</span>} /><div className="workflow-list">{STAGES.map((stage, index) => <div className="workflow-row" key={stage}><div className="workflow-index">{String(index + 1).padStart(2, "0")}</div><div className={`workflow-icon ${stages[index] === "Completed" ? "workflow-done" : stages[index] === "In Progress" ? "workflow-active" : ""}`}>{index < 2 ? <Boxes size={18} /> : index === 3 ? <Factory size={18} /> : <Droplets size={18} />}</div><div className="workflow-info"><strong>{stage}</strong><span>{stageDescription(index)}</span></div><div className="workflow-current"><StageBadge status={stages[index]} /></div><label className="stage-select-label"><span>Update status</span><select value={stages[index]} onChange={(event) => updateStage(index, event.target.value)} aria-label={`Set status for ${stage}`}>{STATUS_OPTIONS.map((status) => <option key={status}>{status}</option>)}</select></label></div>)}</div><div className="workflow-disclaimer"><CircleHelp size={15} /> Process stage statuses are manually managed demo states; they do not represent verified operational conditions.</div></section></>;
}
function stageDescription(index) {
  return [
    "Manual sorting of incoming e-waste materials.",
    "Preparation and conditioning of sorted material.",
    "Prepared feed stream containing target metals.",
    "Selected-metal recovery workflow; target metal not finalized.",
    "Treatment of process liquids following recovery.",
    "Filtration stage for process-liquid treatment.",
  ][index];
}

function Recovery({ currentBatch, stage, observation }) {
  return   <div className="detail-grid"><section className="panel detail-main"><PanelTitle icon={Factory} label="Recovery process overview" note="Demo workflow context" /><div className="recovery-visual"><div className="recovery-visual-orbit orbit-one" /><div className="recovery-visual-orbit orbit-two" /><div className="recovery-visual-core"><Boxes size={30} /></div><span className="orbit-label orbit-label-a">E-WASTE FEED</span><span className="orbit-label orbit-label-b">RECOVERY</span><span className="orbit-label orbit-label-c">MATERIAL STREAM</span></div><p className="detail-copy">This prototype represents the selected-metal recovery stage within the proposed REMETRA process. Recovery conditions and the actual recovery method are not specified in this software demonstration.</p><div className="info-callout"><ShieldAlert size={18} /><div><strong>No performance claims</strong><span>Recovery efficiency, purity, yield, and experimental outcomes are not measured or reported by this prototype.</span></div></div></section><section className="panel detail-side"><PanelTitle icon={Beaker} label="Batch information" note="Current demo workflow" /><InfoRow label="Batch ID" value={currentBatch} /><InfoRow label="Target metal" value="Not yet finalized" /><InfoRow label="Process status" value={<StageBadge status={stage} />} /><InfoRow label="Data source" value={<span className="demo-chip">SIMULATED</span>} /><div className="notes-box"><div className="notes-label">LATEST BATCH OBSERVATION</div><p>{observation || "No batch observations have been recorded. Add notes when saving a batch in Batch History."}</p></div></section></div>;
}
function InfoRow({ label, value }) { return <div className="info-row"><span>{label}</span><strong>{value}</strong></div>; }

function Treatment({ readings, stages }) {
  const items = [
    { label: "Treatment stage", status: stages[4], icon: Droplets, detail: "Process-liquid treatment workflow" },
    { label: "Filtration stage", status: stages[5], icon: Waves, detail: "Filtration workflow status" },
  ];
  return <><div className="treatment-stage-grid">{items.map(({ label, status, icon: Icon, detail }) => <div className="panel treatment-stage" key={label}><div className="treatment-icon"><Icon size={20} /></div><div><span>{detail}</span><strong>{label}</strong></div><StageBadge status={status} /></div>)}</div><div className="treatment-grid"><section className="panel"><PanelTitle icon={Activity} label="Liquid monitoring" note="Current simulated readings" /><div className="liquid-reading-list"><div className="liquid-reading"><div className="liquid-reading-icon"><FlaskConical size={18} /></div><div><span>pH monitoring</span><strong>{readings.ph} <small>pH</small></strong></div><span className="monitor-state"><span className="status-pulse" /> DEMO</span></div><div className="liquid-reading"><div className="liquid-reading-icon blue-liquid"><Waves size={18} /></div><div><span>Conductivity monitoring</span><strong>{readings.conductivity.toLocaleString()} <small>µS/cm</small></strong></div><span className="monitor-state"><span className="status-pulse" /> DEMO</span></div></div></section><section className="panel"><PanelTitle icon={CircleHelp} label="Treatment observations" note="Prototype limitations" /><div className="treatment-notes"><div className="treatment-note-row"><Check size={15} /><span>Stages are shown for process demonstration only.</span></div><div className="treatment-note-row"><Check size={15} /><span>Sensor values shown here are simulated, not measured.</span></div><div className="validation-warning"><ShieldAlert size={18} /><p><strong>Experimental validation required</strong><br />Treatment performance and discharge suitability require experimental validation. This dashboard does not establish either.</p></div></div></section></div></>;
}

function AlertRow({ alert }) {
  const Icon = alert.icon;
  return <div className={`alert-row alert-${alert.level}`}><div className="alert-row-icon"><Icon size={16} /></div><div className="alert-row-copy"><strong>{alert.name}<span className="simulated-tag">SIMULATED</span></strong><span>{alert.detail}</span></div><span className="alert-time">Now</span></div>;
}

function AlertsPage({ alerts, thresholds, setThresholds, sensorConnected, setSensorConnected }) {
  const fields = [
    ["phMin", "pH minimum", "pH"], ["phMax", "pH maximum", "pH"],
    ["conductivityMax", "Conductivity maximum", "µS/cm"], ["temperatureMax", "Temperature maximum", "°C"], ["flowMin", "Flow minimum", "L/min"],
  ];
  return <div className="alerts-layout"><section className="panel"><PanelTitle icon={ShieldAlert} label="Active demo alerts" note="Evaluated against your configurable thresholds" action={<span className="alert-count">{alerts.length} active</span>} />{alerts.length ? <div className="alert-list">{alerts.map((alert) => <AlertRow key={alert.name} alert={alert} />)}</div> : <div className="empty-state"><div className="empty-check"><Check size={19} /></div><strong>All simulated readings within thresholds</strong><span>Alerts will appear when demo readings cross a configured limit.</span></div>}<div className="simulated-notice"><Activity size={16} /> Alerts on this page are simulated and do not indicate actual equipment or laboratory conditions.</div></section><section className="panel threshold-panel"><PanelTitle icon={Settings2} label="Demo thresholds" note="Set notification boundaries" /><form className="threshold-form" onSubmit={(event) => { event.preventDefault(); }}><div className="threshold-grid">{fields.map(([key, label, unit]) => <label key={key}>{label}<div className="threshold-input"><input type="number" step={key.startsWith("ph") || key === "flowMin" ? "0.1" : "1"} value={thresholds[key]} onChange={(event) => setThresholds((previous) => ({ ...previous, [key]: event.target.value }))} /><span>{unit}</span></div></label>)}</div><div className="sensor-failure-control"><div><strong>Sensor connection failure</strong><span>Simulate a demo sensor disconnect alert.</span></div><button type="button" className={`toggle ${sensorConnected ? "" : "toggle-on"}`} aria-label={sensorConnected ? "Simulate sensor disconnection" : "Reconnect demo sensor"} aria-pressed={!sensorConnected} onClick={() => setSensorConnected((value) => !value)}><i /></button></div><div className="threshold-footnote">Changes apply immediately to simulated readings. Default values are for demonstration purposes.</div></form></section></div>;
}

function HistoryPage({ batches, batchId, setBatchId, observation, setObservation, saveBatch, exportCsv }) {
  return <><div className="history-topline"><div className="section-note"><Boxes size={15} /> Records are stored locally in this browser only.</div><button className="button button-quiet" onClick={exportCsv}><Download size={15} /> Export CSV</button></div><div className="history-layout"><section className="panel create-batch-panel"><PanelTitle icon={Plus} label="Create demo batch" note="Record a process observation" /><form className="batch-form" onSubmit={saveBatch}><label>Batch ID<input value={batchId} onChange={(event) => setBatchId(event.target.value)} placeholder="e.g. RM-2026-001" required /></label><div className="recorded-at-field"><span>Recorded date & time</span><strong><Clock3 size={15} /> {new Date().toLocaleString()}</strong><small>Captured automatically when you save.</small></div><label>Process observations<textarea value={observation} onChange={(event) => setObservation(event.target.value)} placeholder="Note any process observations for this demo batch..." rows="5" /></label><button className="button button-primary full-button" type="submit"><Check size={15} /> Save demo batch</button><div className="form-disclaimer">Current simulated readings and process statuses are saved with the record.</div></form></section><section className="panel records-panel"><PanelTitle icon={Clock3} label="Previous batch records" note={`${batches.length} saved locally`} action={<span className="demo-chip">LOCAL STORAGE</span>} />{batches.length ? <div className="records-list">{batches.map((batch) => <article className="record-card" key={`${batch.id}-${batch.date}`}><div className="record-card-top"><div><span className="record-id">{batch.id}</span><span className="demo-chip">DEMO</span></div><time>{new Date(batch.date).toLocaleString()}</time></div><p>{batch.observation}</p><div className="record-readings"><span>pH <b>{batch.readings.ph}</b></span><span>Conductivity <b>{Number(batch.readings.conductivity).toLocaleString()} µS/cm</b></span><span>Temperature <b>{batch.readings.temperature} °C</b></span><span>Flow <b>{batch.readings.flow} L/min</b></span></div><div className="record-stages"><span>Stage statuses:</span> {batch.stages.map((status, index) => `${STAGES[index]}: ${status}`).join(" · ")}</div></article>)}</div> : <div className="empty-state records-empty"><div className="records-empty-icon"><Boxes size={21} /></div><strong>No batch records yet</strong><span>Use the form to create your first local demo batch record.</span></div>}</section></div></>;
}

function FutureAI() {
  const features = [
    { title: "Anomaly detection", description: "Identify unusual sensor patterns and early process deviations.", icon: Activity, tag: "SIGNAL INTELLIGENCE" },
    { title: "Predictive maintenance", description: "Anticipate equipment service needs from operating patterns.", icon: Settings2, tag: "EQUIPMENT HEALTH" },
    { title: "Process-condition analysis", description: "Explore how process conditions relate to recovery stages.", icon: FlaskConical, tag: "PROCESS INSIGHTS" },
    { title: "Recovery process optimization", description: "Support future investigation of process parameter trade-offs.", icon: Sparkles, tag: "DECISION SUPPORT" },
  ];
  return <><div className="future-banner"><div className="future-banner-icon"><Sparkles size={22} /></div><div><strong>FUTURE DEVELOPMENT — AI FEATURES NOT YET IMPLEMENTED</strong><span>These concepts are planned development directions, not available capabilities.</span></div><span className="roadmap-chip">ROADMAP</span></div><section className="future-intro"><div className="future-intro-graphic"><div className="ai-orbit ai-orbit-one" /><div className="ai-orbit ai-orbit-two" /><Sparkles size={27} /></div><div><div className="eyebrow"><span className="eyebrow-line" /> RESEARCH ROADMAP</div><h2>From process data to process understanding.</h2><p>Future REMETRA development may explore data-driven tools to support engineering analysis. The features below are proposed concepts only and are not implemented or validated in this prototype.</p></div></section><div className="future-grid">{features.map(({ title, description, icon: Icon, tag }, index) => <article className="panel future-card" key={title}><div className="future-card-top"><div className="future-card-icon"><Icon size={19} /></div><span>0{index + 1}</span></div><div className="future-tag">{tag}</div><h3>{title}</h3><p>{description}</p><div className="planned-label"><span /> Planned concept</div></article>)}</div><div className="future-disclaimer"><ShieldAlert size={17} /><span>AI outputs, model predictions, optimization recommendations, and automated controls are not present in this software demonstration.</span></div></>;
}

export default App;
