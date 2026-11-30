import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  FileText,
  CheckCircle2,
  Clock,
  IndianRupee,
  AlertCircle
} from "lucide-react";

import { getAllChallans } from "../services/api";
import "./Challans.css";

function Challans() {
  const [data, setData] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchChallans = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAllChallans();
      setData(response);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load challan records."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallans();
  }, []);

  const challans = data?.challans || [];

  const filteredChallans = useMemo(() => {
    return challans.filter((challan) => {
      const query = search.toLowerCase().trim();

      const matchesSearch =
        (challan.registration_number || "")
          .toLowerCase()
          .includes(query) ||
        (challan.violation_type || "")
          .toLowerCase()
          .includes(query);

      const status = (challan.payment_status || "").toLowerCase();

      const matchesFilter =
        filter === "All" ||
        status === filter.toLowerCase();

      return matchesSearch && matchesFilter;
    });
  }, [challans, search, filter]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  return (
    <div className="challans-page">

      {/* SUMMARY CARDS */}

      <div className="challan-stats">

        <div className="challan-stat-card">
          <div className="challan-stat-icon">
            <FileText size={21} />
          </div>
          <div>
            <span>Total Challans</span>
            <h2>{loading ? "—" : data?.total || 0}</h2>
          </div>
        </div>

        <div className="challan-stat-card">
          <div className="challan-stat-icon paid-icon">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Paid Challans</span>
            <h2>{loading ? "—" : data?.paid || 0}</h2>
          </div>
        </div>

        <div className="challan-stat-card">
          <div className="challan-stat-icon pending-icon">
            <Clock size={21} />
          </div>
          <div>
            <span>Pending Challans</span>
            <h2>{loading ? "—" : data?.pending || 0}</h2>
          </div>
        </div>

        <div className="challan-stat-card">
          <div className="challan-stat-icon fine-icon">
            <IndianRupee size={21} />
          </div>
          <div>
            <span>Total Fine Amount</span>
            <h2 className="fine-amount">
              {loading ? "—" : formatCurrency(data?.total_fine_amount)}
            </h2>
          </div>
        </div>

      </div>

      {/* CHALLAN TABLE */}

      <div className="challan-panel">

        <div className="challan-panel-header">
          <div>
            <h2>Challan Records</h2>
            <p>Traffic violation and payment records.</p>
          </div>

          <button
            className="challan-refresh"
            onClick={fetchChallans}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        <div className="challan-toolbar">

          <div className="challan-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search registration or violation..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="challan-filters">
            {["All", "Paid", "Pending"].map((item) => (
              <button
                key={item}
                className={filter === item ? "active-filter" : ""}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>

        </div>

        {loading ? (
          <div className="challan-message">
            <RefreshCw className="challan-loading" size={25} />
            <p>Loading challan records...</p>
          </div>
        ) : error ? (
          <div className="challan-message challan-error">
            <AlertCircle size={25} />
            <p>{error}</p>
            <button onClick={fetchChallans}>Try Again</button>
          </div>
        ) : filteredChallans.length === 0 ? (
          <div className="challan-message">
            <FileText size={30} />
            <p>No challan records found.</p>
          </div>
        ) : (
          <div className="challan-table-wrapper">
            <table className="challan-table">

              <thead>
                <tr>
                  <th>Challan ID</th>
                  <th>Registration</th>
                  <th>Violation</th>
                  <th>Violation Date</th>
                  <th>Fine Amount</th>
                  <th>Payment Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredChallans.map((challan, index) => {
                  const status = (
                    challan.payment_status || "Unknown"
                  ).toLowerCase();

                  return (
                    <tr key={challan.id || challan.challan_id || index}>

                      <td>
                        <strong className="challan-id">
                          {challan.challan_id ||
                            challan.id ||
                            `CH-${index + 1}`}
                        </strong>
                      </td>

                      <td>
                        <span className="challan-registration">
                          {challan.registration_number || "N/A"}
                        </span>
                      </td>

                      <td>
                        <span className="violation-name">
                          {challan.violation_type || "Unknown"}
                        </span>
                      </td>

                      <td>
                        {formatDate(challan.violation_date)}
                      </td>

                      <td>
                        <strong className="challan-amount">
                          {formatCurrency(challan.amount)}
                        </strong>
                      </td>

                      <td>
                        <span
                          className={`payment-badge ${
                            status === "paid"
                              ? "payment-paid"
                              : status === "pending"
                              ? "payment-pending"
                              : "payment-unknown"
                          }`}
                        >
                          {status === "paid" ? (
                            <CheckCircle2 size={12} />
                          ) : (
                            <Clock size={12} />
                          )}

                          {challan.payment_status || "Unknown"}
                        </span>
                      </td>

                    </tr>
                  );
                })}
              </tbody>

            </table>
          </div>
        )}

        {!loading && !error && (
          <div className="challan-table-footer">
            Showing {filteredChallans.length} of {challans.length} records
          </div>
        )}

      </div>

      {/* VIOLATION SUMMARY */}

      <div className="violation-panel">

        <div>
          <h2>Violation Overview</h2>
          <p>Breakdown of recorded traffic violations.</p>
        </div>

        <div className="violation-list">
          {Object.entries(data?.violations || {}).length === 0 ? (
            <p className="no-violations">No violation data available.</p>
          ) : (
            Object.entries(data?.violations || {}).map(
              ([name, count]) => (
                <div className="violation-item" key={name}>
                  <span>{name}</span>
                  <strong>{count}</strong>
                </div>
              )
            )
          )}
        </div>

        <div className="pending-fine-summary">
          <span>Pending Fine Amount</span>
          <strong>
            {loading ? "—" : formatCurrency(data?.pending_fine_amount)}
          </strong>
        </div>

      </div>

    </div>
  );
}

export default Challans;