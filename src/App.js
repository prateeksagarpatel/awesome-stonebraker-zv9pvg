import React, { useEffect, useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import { motion } from "framer-motion";

// Billion Tracker - Single-file React component (clipboard-safe) + Bugatti presets
// Updates:
// - Adds clickable Bugatti preset thumbnails (recommended option). Click to apply as background.
// - Keeps existing clipboard/download fallbacks and default repeating car pattern.

export default function BillionTracker() {
  // default target is 1 billion
  const [target, setTarget] = useState(1_000_000_000);
  const [current, setCurrent] = useState(0);
  const [transactions, setTransactions] = useState([]); // {id, date, type: 'income'|'expense', amount, note}
  const [milestones, setMilestones] = useState([
    { id: 1, label: "10%", value: 0.1 * 1_000_000_000 },
    { id: 2, label: "25%", value: 0.25 * 1_000_000_000 },
    { id: 3, label: "50%", value: 0.5 * 1_000_000_000 },
    { id: 4, label: "100%", value: 1_000_000_000 },
  ]);
  const [annualReturn, setAnnualReturn] = useState(0.12); // 12% default
  const [yearsProjection, setYearsProjection] = useState(10);

  // background state: user can paste an image URL (e.g., a Bugatti car image) or pick a preset
  const [backgroundUrl, setBackgroundUrl] = useState("");
  const [useBlurOverlay, setUseBlurOverlay] = useState(true);

  // quick Bugatti presets (these are example direct-image URLs — they should usually work but may fail if hotlinking is blocked)
  const bugattiPresets = [
    {
      id: "chiron",
      name: "Chiron",
      url: "https://upload.wikimedia.org/wikipedia/commons/6/6f/Bugatti_Chiron_IMG_0002.jpg",
    },
    {
      id: "divo",
      name: "Divo",
      url: "https://upload.wikimedia.org/wikipedia/commons/0/0f/Bugatti_Divo_IMG_0041.jpg",
    },
    {
      id: "la_voiture_noire",
      name: "La Voiture Noire",
      url: "https://upload.wikimedia.org/wikipedia/commons/2/27/Bugatti_La_Voiture_Noire_IMG_001.jpg",
    },
    {
      id: "bolide",
      name: "Bolide",
      url: "https://upload.wikimedia.org/wikipedia/commons/4/4b/Bugatti_Bolide_IMG_003.jpg",
    },
  ];

  // form states
  const [formAmount, setFormAmount] = useState("");
  const [formType, setFormType] = useState("income");
  const [formNote, setFormNote] = useState("");

  // UI feedback
  const [message, setMessage] = useState(null); // {type: 'info'|'error'|'success', text}
  const [showRawJSON, setShowRawJSON] = useState(false);

  // load from localStorage
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("billion-tracker-v1") || "null"
      );
      if (saved) {
        setTarget(saved.target ?? 1_000_000_000);
        setCurrent(saved.current ?? 0);
        setTransactions(saved.transactions ?? []);
        setMilestones(saved.milestones ?? milestones);
        setAnnualReturn(saved.annualReturn ?? 0.12);
        setYearsProjection(saved.yearsProjection ?? 10);
        setBackgroundUrl(saved.backgroundUrl ?? "");
        setUseBlurOverlay(saved.useBlurOverlay ?? true);
      }
    } catch (e) {
      console.warn("Failed to load saved state", e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // save to localStorage on change (safe)
  useEffect(() => {
    const payload = {
      target,
      current,
      transactions,
      milestones,
      annualReturn,
      yearsProjection,
      backgroundUrl,
      useBlurOverlay,
    };
    try {
      localStorage.setItem("billion-tracker-v1", JSON.stringify(payload));
    } catch (e) {
      console.warn("Failed to save to localStorage", e);
    }
  }, [
    target,
    current,
    transactions,
    milestones,
    annualReturn,
    yearsProjection,
    backgroundUrl,
    useBlurOverlay,
  ]);

  // derived values
  const totalIncome = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + Number(t.amount), 0),
    [transactions]
  );
  const totalExpense = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + Number(t.amount), 0),
    [transactions]
  );
  const net = useMemo(
    () => Number(current) + totalIncome - totalExpense,
    [current, totalIncome, totalExpense]
  );
  const progress = Math.min(100, Math.max(0, (net / (target || 1)) * 100));

  function addTransaction(e) {
    e.preventDefault();
    const amt = parseFloat(formAmount);
    if (!amt || !isFinite(amt)) {
      setMessage({ type: "error", text: "Please enter a valid amount (> 0)." });
      return;
    }
    const tx = {
      id: Date.now(),
      date: new Date().toISOString(),
      type: formType,
      amount: amt,
      note: formNote,
    };
    setTransactions((prev) => [tx, ...prev]);
    setFormAmount("");
    setFormNote("");
    setMessage({ type: "success", text: "Transaction added." });
    // clear message after a while
    setTimeout(() => setMessage(null), 2500);
  }

  function removeTransaction(id) {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    setMessage({ type: "info", text: "Transaction removed." });
    setTimeout(() => setMessage(null), 1500);
  }

  function addMilestone(label, value) {
    const id = Date.now();
    setMilestones((prev) => [{ id, label, value: Number(value) }, ...prev]);
  }

  function resetAll() {
    if (!confirm("Reset all saved data? This cannot be undone.")) return;
    setTarget(1_000_000_000);
    setCurrent(0);
    setTransactions([]);
    setMilestones([
      { id: 1, label: "10%", value: 0.1 * 1_000_000_000 },
      { id: 2, label: "25%", value: 0.25 * 1_000_000_000 },
      { id: 3, label: "50%", value: 0.5 * 1_000_000_000 },
      { id: 4, label: "100%", value: 1_000_000_000 },
    ]);
    setMessage({ type: "info", text: "Reset complete." });
    setTimeout(() => setMessage(null), 1500);
  }

  // projection: yearly compound growth from net with annual contributions equal to average income minus expense
  const projectionData = useMemo(() => {
    const txCount = Math.max(1, transactions.length || 1);
    const avgContribution =
      (totalIncome - totalExpense) / Math.max(1, Math.min(12, txCount));
    let balance = net;
    const out = [];
    for (let y = 0; y <= yearsProjection; y++) {
      out.push({ year: y, balance: Math.round(balance) });
      balance = balance * (1 + Number(annualReturn)) + avgContribution * 12; // apply annual return, add yearly contributions
    }
    return out;
  }, [
    net,
    totalIncome,
    totalExpense,
    transactions.length,
    annualReturn,
    yearsProjection,
  ]);

  // prepare export payload
  const exportPayload = useMemo(
    () =>
      JSON.stringify(
        { target, current, net, transactions, milestones },
        null,
        2
      ),
    [target, current, net, transactions, milestones]
  );

  // Attempt to copy JSON to clipboard (user must click a button — this is a user gesture)
  async function copyToClipboard() {
    setMessage(null);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(exportPayload);
        setMessage({
          type: "success",
          text: "Exported JSON copied to clipboard.",
        });
        return;
      }
      // Fallback to execCommand approach
      const ta = document.createElement("textarea");
      ta.value = exportPayload;
      // Make textarea out of viewport and readonly to prevent mobile zoom
      ta.setAttribute("readonly", "");
      ta.style.position = "absolute";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      const selection = document.getSelection();
      const range = document.createRange();
      range.selectNodeContents(ta);
      selection.removeAllRanges();
      selection.addRange(range);
      const ok = document.execCommand("copy");
      selection.removeAllRanges();
      document.body.removeChild(ta);
      if (ok) {
        setMessage({
          type: "success",
          text: "Exported JSON copied to clipboard (fallback).",
        });
      } else {
        throw new Error("execCommand copy failed");
      }
    } catch (err) {
      // Common: NotAllowedError due to permissions policy
      console.warn("Copy failed:", err);
      setMessage({
        type: "error",
        text: 'Copy to clipboard failed due to browser permissions. Use "Download JSON" or click "Show JSON" to copy manually.',
      });
      setShowRawJSON(true);
    }
  }

  // Create a downloadable blob and trigger download (user gesture)
  function downloadJSON() {
    try {
      const blob = new Blob([exportPayload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "billion-tracker-export.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setMessage({ type: "success", text: "Download started." });
      setTimeout(() => setMessage(null), 2000);
    } catch (err) {
      console.warn("Download failed", err);
      setMessage({
        type: "error",
        text: "Download failed — please copy the JSON manually.",
      });
      setShowRawJSON(true);
    }
  }

  // SVG pattern (simple car silhouette) encoded as a data URL for default repeating background
  const carSvg = encodeURIComponent(`
    <svg xmlns='http://www.w3.org/2000/svg' width='200' height='120' viewBox='0 0 200 120'>
      <g fill='none' stroke='%23cbd5e1' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>
        <path d='M10 70 L30 45 L80 45 L110 70 L180 70' />
        <circle cx='55' cy='85' r='10' fill='%23cbd5e1' />
        <circle cx='145' cy='85' r='10' fill='%23cbd5e1' />
      </g>
    </svg>
  `);
  const defaultBg = `data:image/svg+xml;utf8,${carSvg}`;

  // style object for top-level container. Uses user-provided backgroundUrl if set, otherwise uses the SVG pattern.
  const containerStyle = backgroundUrl
    ? {
        backgroundImage: `url(${backgroundUrl})`,
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
      }
    : {
        backgroundImage: `url("${defaultBg}")`,
        backgroundRepeat: "repeat",
        backgroundSize: "220px 132px",
        backgroundPosition: "center",
      };

  return (
    <div style={containerStyle} className="min-h-screen p-6">
      {/* optional overlay to keep readability on photo backgrounds */}
      <div
        style={{
          background: useBlurOverlay ? "rgba(255,255,255,0.86)" : "transparent",
        }}
        className="max-w-6xl mx-auto rounded-2xl p-6 shadow-lg"
      >
        <motion.h1
          className="text-3xl md:text-4xl font-bold mb-4"
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          Billion Tracker — Visualize your path to $1,000,000,000
        </motion.h1>

        {/* Background controls */}
        <div className="mb-4 p-3 rounded bg-white/70">
          <div className="flex flex-col md:flex-row gap-2 md:items-center">
            <label className="text-sm font-medium w-full md:w-auto">
              Background image URL (paste a Bugatti car image URL to use):
            </label>
            <input
              className="flex-1 p-2 border rounded"
              placeholder="https://...jpg"
              value={backgroundUrl}
              onChange={(e) => setBackgroundUrl(e.target.value)}
            />
            <button
              onClick={() => {
                setBackgroundUrl("");
                setMessage({
                  type: "info",
                  text: "Reverted to default car pattern background.",
                });
                setTimeout(() => setMessage(null), 2000);
              }}
              className="px-3 py-2 rounded border"
            >
              Clear
            </button>
            <label className="flex items-center gap-2 ml-2 text-sm">
              <input
                type="checkbox"
                checked={useBlurOverlay}
                onChange={(e) => setUseBlurOverlay(e.target.checked)}
              />{" "}
              Overlay
            </label>
          </div>
          <div className="text-xs text-gray-600 mt-2">
            Tip: If an image doesn't load, make sure the URL is direct to the
            image (ends with .jpg/.png) and allows cross-origin access. You can
            also use the Download/Copy features for exports.
          </div>
        </div>

        {/* message area */}
        {message && (
          <div
            className={`mb-4 p-3 rounded ${
              message.type === "error"
                ? "bg-red-100 text-red-800"
                : message.type === "success"
                ? "bg-green-100 text-green-800"
                : "bg-slate-100 text-slate-800"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="col-span-2 p-4 bg-white rounded-2xl shadow-sm">
            <label className="text-sm">Goal (target amount)</label>
            <div className="flex gap-2 mt-2">
              <input
                type="number"
                className="flex-1 p-2 border rounded"
                value={target}
                onChange={(e) => setTarget(Number(e.target.value || 0))}
              />
              <input
                type="number"
                className="w-32 p-2 border rounded"
                value={current}
                onChange={(e) => setCurrent(Number(e.target.value || 0))}
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Enter target and current net worth. Values are saved locally.
            </p>

            <div className="mt-4">
              <div className="w-full h-4 bg-slate-100 rounded overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-green-400 to-emerald-600"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex justify-between mt-2 text-sm">
                <div>
                  Progress: <strong>{progress.toFixed(2)}%</strong>
                </div>
                <div>
                  Net: <strong>${net.toLocaleString()}</strong>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                {milestones.slice(0, 4).map((m) => (
                  <div key={m.id} className="p-2 border rounded text-sm">
                    <div className="text-xs text-gray-500">{m.label}</div>
                    <div className="font-medium">
                      ${Number(m.value).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 bg-white rounded-2xl shadow-sm">
            <div className="text-sm text-gray-600">KPI</div>
            <div className="mt-3 space-y-2">
              <div className="text-xs text-gray-500">Total income</div>
              <div className="text-lg font-semibold">
                ${totalIncome.toLocaleString()}
              </div>
              <div className="text-xs text-gray-500">Total expense</div>
              <div className="text-lg font-semibold">
                ${totalExpense.toLocaleString()}
              </div>
              <div className="text-xs text-gray-500">
                Projected in {yearsProjection} years
              </div>
              <div className="text-lg font-semibold">
                $
                {projectionData[
                  projectionData.length - 1
                ].balance.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="col-span-1 lg:col-span-1 p-4 bg-white rounded-2xl shadow-sm">
            <h3 className="font-semibold mb-2">Quick transaction</h3>
            <form onSubmit={addTransaction} className="space-y-2">
              <div className="flex gap-2">
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value)}
                  className="p-2 border rounded w-28"
                >
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
                <input
                  type="number"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  className="flex-1 p-2 border rounded"
                  placeholder="amount"
                />
              </div>
              <input
                type="text"
                value={formNote}
                onChange={(e) => setFormNote(e.target.value)}
                className="w-full p-2 border rounded"
                placeholder="note (optional)"
              />
              <div className="flex gap-2">
                <button className="px-3 py-2 rounded bg-indigo-600 text-white">
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormAmount("");
                    setFormNote("");
                  }}
                  className="px-3 py-2 rounded border"
                >
                  Clear
                </button>
              </div>
            </form>

            <hr className="my-4" />
            <h4 className="font-medium">Recent transactions</h4>
            <div className="mt-2 space-y-2 max-h-48 overflow-auto">
              {transactions.length === 0 && (
                <div className="text-sm text-gray-500">
                  No transactions yet.
                </div>
              )}
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex justify-between items-center p-2 border rounded"
                >
                  <div className="text-sm">
                    <div className="font-medium">
                      {tx.type === "income" ? "+" : "-"}$
                      {Number(tx.amount).toLocaleString()}
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(tx.date).toLocaleString()}
                    </div>
                    {tx.note && <div className="text-xs">{tx.note}</div>}
                  </div>
                  <div>
                    <button
                      onClick={() => removeTransaction(tx.id)}
                      className="text-xs text-red-500"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-1 lg:col-span-2 p-4 bg-white rounded-2xl shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Projection</h3>
              <div className="flex gap-2 items-center text-sm">
                <div>
                  <label className="text-xs">Annual return</label>
                  <input
                    type="number"
                    step="0.01"
                    value={annualReturn}
                    onChange={(e) =>
                      setAnnualReturn(Number(e.target.value || 0))
                    }
                    className="w-20 p-1 border rounded ml-2"
                  />
                </div>
                <div>
                  <label className="text-xs">Years</label>
                  <input
                    type="number"
                    value={yearsProjection}
                    onChange={(e) =>
                      setYearsProjection(Number(e.target.value || 0))
                    }
                    className="w-20 p-1 border rounded ml-2"
                  />
                </div>
                <button
                  onClick={() =>
                    addMilestone(`${Math.round(progress)}%`, Math.round(net))
                  }
                  className="px-2 py-1 border rounded text-sm"
                >
                  Add milestone
                </button>
              </div>
            </div>

            <div style={{ width: "100%", height: 300 }} className="mt-4">
              <ResponsiveContainer>
                <LineChart data={projectionData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis tickFormatter={(v) => `$${(v / 1e6).toFixed(0)}M`} />
                  <Tooltip
                    formatter={(val) => `$${Number(val).toLocaleString()}`}
                  />
                  <Line
                    type="monotone"
                    dataKey="balance"
                    stroke="#4f46e5"
                    strokeWidth={3}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4">
              <h4 className="font-medium">Milestones</h4>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {milestones.map((m) => (
                  <div
                    key={m.id}
                    className="p-2 border rounded flex justify-between items-center"
                  >
                    <div>
                      <div className="text-xs text-gray-500">{m.label}</div>
                      <div className="font-medium">
                        ${Number(m.value).toLocaleString()}
                      </div>
                    </div>
                    <div className="text-sm">
                      {net >= m.value ? (
                        <span className="text-green-600">Reached</span>
                      ) : (
                        <span className="text-gray-500">Pending</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex gap-2 items-start">
              <div className="flex gap-2">
                <button onClick={resetAll} className="px-3 py-2 rounded border">
                  Reset
                </button>
                <button
                  onClick={copyToClipboard}
                  className="px-3 py-2 rounded bg-slate-800 text-white"
                >
                  Copy JSON
                </button>
                <button
                  onClick={downloadJSON}
                  className="px-3 py-2 rounded bg-slate-600 text-white"
                >
                  Download JSON
                </button>
                <button
                  onClick={() => setShowRawJSON((s) => !s)}
                  className="px-3 py-2 rounded border"
                >
                  {showRawJSON ? "Hide JSON" : "Show JSON"}
                </button>
              </div>
            </div>

            {showRawJSON && (
              <div className="mt-4">
                <label className="text-xs text-gray-500">
                  Export JSON (select + copy manually if needed)
                </label>
                <textarea
                  className="w-full h-40 p-2 border rounded mt-1 font-mono text-xs"
                  readOnly
                  value={exportPayload}
                />
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 text-sm text-gray-600">
          Tip: Use the projection inputs to test scenarios (higher annual
          return, larger contributions). If "Copy JSON" fails due to browser
          permissions, use "Download JSON" or show the raw JSON and copy
          manually.
        </div>
      </div>
    </div>
  );
}
