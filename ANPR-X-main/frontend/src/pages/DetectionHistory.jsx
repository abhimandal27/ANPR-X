import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, CalendarClock, CarFront, CheckCircle2, RefreshCw, Search, ScanLine, XCircle, AlertCircle } from "lucide-react";
import { getDetectionHistory } from "../services/api";
import "./DetectionHistory.css";

function formatConfidence(value) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return Number.isFinite(number) ? `${(number <= 1 ? number * 100 : number).toFixed(2)}%` : "—";
}

function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(String(value).replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });
}

function DetectionHistory() {
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await getDetectionHistory();
      const rows = Array.isArray(response?.detections) ? response.detections : [];
      setRecords(rows);
      setTotal(Number(response?.total ?? rows.length));
    } catch (err) {
      console.error("Detection history error:", err);
      setError(err.response?.data?.detail || "Unable to load detection history. Check that the backend is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toUpperCase();
    return query ? records.filter((row) => String(row.registration_number ?? "").toUpperCase().includes(query)) : records;
  }, [records, search]);

  const recognisedCount = records.filter((row) => row.registration_number).length;
  const averageOcr = records.length
    ? records.reduce((sum, row) => sum + (Number.isFinite(Number(row.ocr_confidence)) ? Number(row.ocr_confidence) : 0), 0) / records.length
    : null;

  return (
    <div className="history-page">
      <div className="history-heading">
        <div>
          <span className="history-eyebrow">ANPR MODULE</span>
          <h1>Detection History</h1>
          <p>Review previously recognised vehicle number plates.</p>
        </div>
        <button className="history-refresh" onClick={loadHistory} disabled={loading}>
          <RefreshCw size={17} className={loading ? "history-spin" : ""} /> Refresh
        </button>
      </div>

      <div className="history-stats">
        <article className="history-stat-card">
          <div className="history-stat-icon"><Activity size={20} /></div>
          <div><span>Total detections</span><strong>{total}</strong></div>
        </article>
        <article className="history-stat-card">
          <div className="history-stat-icon"><CarFront size={20} /></div>
          <div><span>Recognised plates</span><strong>{recognisedCount}</strong></div>
        </article>
        <article className="history-stat-card">
          <div className="history-stat-icon"><ScanLine size={20} /></div>
          <div><span>Average OCR confidence</span><strong>{averageOcr === null ? "—" : formatConfidence(averageOcr)}</strong></div>
        </article>
      </div>

      <section className="history-panel">
        <div className="history-panel-heading">
          <div><h2>Detection Records</h2><p>{filteredRecords.length} record{filteredRecords.length === 1 ? "" : "s"} shown</p></div>
          <label className="history-search">
            <Search size={17} />
            <input type="search" placeholder="Search registration number..." value={search} onChange={(event) => setSearch(event.target.value)} />
            {search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")}><XCircle size={16} /></button>}
          </label>
        </div>

        {error && <div className="history-message history-error"><AlertCircle size={18} /><span>{error}</span><button onClick={loadHistory}>Try again</button></div>}

        {loading ? (
          <div className="history-empty"><RefreshCw size={27} className="history-spin" /><h3>Loading detection records...</h3></div>
        ) : !error && filteredRecords.length === 0 ? (
          <div className="history-empty">
            <CalendarClock size={30} />
            <h3>{search ? "No matching records" : "No detection history yet"}</h3>
            <p>{search ? "Try another registration number." : "Run a scan from the Number Plate Scanner. Successful format-valid detections will appear here."}</p>
          </div>
        ) : !error ? (
          <div className="history-table-wrap">
            <table className="history-table">
              <thead><tr><th>Record</th><th>Registration number</th><th>Detection time</th><th>Detection confidence</th><th>OCR confidence</th><th>Status</th></tr></thead>
              <tbody>
                {filteredRecords.map((row, index) => (
                  <tr key={row.id ?? `${row.registration_number}-${index}`}>
                    <td className="history-id">#{row.id ?? "—"}</td>
                    <td><span className="history-plate">{row.registration_number || "Not recognised"}</span></td>
                    <td className="history-date"><CalendarClock size={15} />{formatDate(row.detection_time)}</td>
                    <td>{formatConfidence(row.detection_confidence)}</td>
                    <td>{formatConfidence(row.ocr_confidence)}</td>
                    <td>{row.registration_number
                      ? <span className="history-status recognised"><CheckCircle2 size={14} /> Recorded</span>
                      : <span className="history-status unavailable"><XCircle size={14} /> Unavailable</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}

export default DetectionHistory;
