import { useEffect, useMemo, useState } from "react";
import {
  Search,
  CarFront,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  FileText,
  X,
  CalendarDays,
  UserRound
} from "lucide-react";

import { getAllVehicles, getVehicle } from "../services/api";
import "./Vehicles.css";

function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllVehicles();
      setVehicles(data.vehicles || []);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load vehicle records. Check your backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const filteredVehicles = useMemo(() => {
    const query = search.toLowerCase().trim();

    if (!query) return vehicles;

    return vehicles.filter((vehicle) => {
      const registration = vehicle.registration_number || "";
      const owner = vehicle.owner_name || "";
      const model = vehicle.vehicle_model || vehicle.model || "";

      return (
        registration.toLowerCase().includes(query) ||
        owner.toLowerCase().includes(query) ||
        model.toLowerCase().includes(query)
      );
    });
  }, [vehicles, search]);

  const openVehicleDetails = async (registration) => {
    try {
      setDetailsLoading(true);

      const data = await getVehicle(registration);
      setSelectedVehicle(data.vehicle || data);
    } catch (err) {
      console.error("Vehicle details error:", err);
    } finally {
      setDetailsLoading(false);
    }
  };

  const getRiskClass = (risk) => {
    const value = (risk || "Unknown").toLowerCase();

    if (value === "low") return "risk-low";
    if (value === "moderate") return "risk-moderate";
    if (value === "high") return "risk-high";

    return "risk-unknown";
  };

  const totalPending = vehicles.reduce(
    (sum, vehicle) =>
      sum + Number(vehicle.traffic_intelligence?.pending_challans || 0),
    0
  );

  const totalChallans = vehicles.reduce(
    (sum, vehicle) =>
      sum + Number(vehicle.traffic_intelligence?.total_challans || 0),
    0
  );

  return (
    <div className="vehicles-page">

      {/* SUMMARY */}
      <div className="vehicle-stats">

        <div className="vehicle-stat-card">
          <div className="vehicle-stat-icon">
            <CarFront size={21} />
          </div>
          <div>
            <span>Total Vehicles</span>
            <h2>{loading ? "—" : vehicles.length}</h2>
          </div>
        </div>

        <div className="vehicle-stat-card">
          <div className="vehicle-stat-icon">
            <FileText size={21} />
          </div>
          <div>
            <span>Total Challans</span>
            <h2>{loading ? "—" : totalChallans}</h2>
          </div>
        </div>

        <div className="vehicle-stat-card">
          <div className="vehicle-stat-icon pending-icon">
            <AlertCircle size={21} />
          </div>
          <div>
            <span>Pending Challans</span>
            <h2>{loading ? "—" : totalPending}</h2>
          </div>
        </div>

        <div className="vehicle-stat-card">
          <div className="vehicle-stat-icon">
            <ShieldCheck size={21} />
          </div>
          <div>
            <span>Database Status</span>
            <h2 className="database-status">
              {loading ? "Loading" : error ? "Offline" : "Connected"}
            </h2>
          </div>
        </div>

      </div>

      {/* VEHICLE TABLE */}
      <div className="vehicles-panel">

        <div className="vehicles-panel-header">
          <div>
            <h2>Registered Vehicles</h2>
            <p>Vehicle information retrieved from the ANPR-X database.</p>
          </div>

          <button
            className="refresh-vehicles"
            onClick={fetchVehicles}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        <div className="vehicles-toolbar">
          <div className="vehicle-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search registration, owner or model..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <span className="vehicle-count">
            {filteredVehicles.length} records
          </span>
        </div>

        {loading ? (
          <div className="vehicles-message">
            <RefreshCw className="loading-icon" size={25} />
            <p>Loading vehicle records...</p>
          </div>
        ) : error ? (
          <div className="vehicles-message error-message">
            <AlertCircle size={25} />
            <p>{error}</p>
            <button onClick={fetchVehicles}>Try Again</button>
          </div>
        ) : filteredVehicles.length === 0 ? (
          <div className="vehicles-message">
            <CarFront size={30} />
            <p>No matching vehicle records found.</p>
          </div>
        ) : (
          <div className="vehicles-table-wrapper">
            <table className="vehicles-table">
              <thead>
                <tr>
                  <th>Registration</th>
                  <th>Vehicle</th>
                  <th>Owner</th>
                  <th>Challans</th>
                  <th>AI Score</th>
                  <th>Risk Level</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredVehicles.map((vehicle, index) => {
                  const traffic = vehicle.traffic_intelligence || {};

                  return (
                    <tr key={vehicle.registration_number || index}>
                      <td>
                        <span className="registration-number">
                          {vehicle.registration_number || "N/A"}
                        </span>
                      </td>

                      <td>
                        <div className="vehicle-model">
                          <CarFront size={17} />
                          {vehicle.vehicle_model ||
                            vehicle.model ||
                            vehicle.vehicle_type ||
                            "Unknown"}
                        </div>
                      </td>

                      <td>{vehicle.owner_name || "N/A"}</td>

                      <td>
                        <span className="challan-count">
                          {traffic.total_challans || 0}
                        </span>
                      </td>

                      <td>
                        <strong>
                          {vehicle.intelligence_score ?? "—"}
                        </strong>
                        <span className="score-suffix"> / 100</span>
                      </td>

                      <td>
                        <span
                          className={`risk-badge ${getRiskClass(
                            vehicle.risk_category
                          )}`}
                        >
                          {vehicle.risk_category || "Unknown"}
                        </span>
                      </td>

                      <td>
                        <button
                          className="view-vehicle-btn"
                          onClick={() =>
                            openVehicleDetails(vehicle.registration_number)
                          }
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* VEHICLE DETAILS MODAL */}
      {selectedVehicle && (
        <div
          className="vehicle-modal-overlay"
          onClick={() => setSelectedVehicle(null)}
        >
          <div
            className="vehicle-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="vehicle-modal-header">
              <div>
                <span>VEHICLE PROFILE</span>
                <h2>{selectedVehicle.registration_number}</h2>
              </div>

              <button onClick={() => setSelectedVehicle(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="vehicle-modal-body">

              <div className="vehicle-detail-item">
                <UserRound size={18} />
                <div>
                  <span>Owner Name</span>
                  <strong>{selectedVehicle.owner_name || "N/A"}</strong>
                </div>
              </div>

              <div className="vehicle-detail-item">
                <CarFront size={18} />
                <div>
                  <span>Vehicle Model</span>
                  <strong>
                    {selectedVehicle.vehicle_model ||
                      selectedVehicle.model ||
                      selectedVehicle.vehicle_type ||
                      "N/A"}
                  </strong>
                </div>
              </div>

              <div className="vehicle-detail-item">
                <CalendarDays size={18} />
                <div>
                  <span>Registration Date</span>
                  <strong>
                    {selectedVehicle.registration_date || "N/A"}
                  </strong>
                </div>
              </div>

              <div className="vehicle-detail-item">
                <ShieldCheck size={18} />
                <div>
                  <span>Intelligence Score</span>
                  <strong>
                    {selectedVehicle.intelligence_score ?? "—"} / 100
                  </strong>
                </div>
              </div>

              <div className="vehicle-detail-item">
                <FileText size={18} />
                <div>
                  <span>Total Challans</span>
                  <strong>
                    {selectedVehicle.traffic_intelligence?.total_challans || 0}
                  </strong>
                </div>
              </div>

              <div className="vehicle-detail-item">
                <AlertCircle size={18} />
                <div>
                  <span>Pending Challans</span>
                  <strong>
                    {selectedVehicle.traffic_intelligence?.pending_challans || 0}
                  </strong>
                </div>
              </div>

              <div className="vehicle-risk-summary">
                <span>Risk Classification</span>
                <span
                  className={`risk-badge ${getRiskClass(
                    selectedVehicle.risk_category
                  )}`}
                >
                  {selectedVehicle.risk_category || "Unknown"}
                </span>
              </div>

              <p className="vehicle-demo-note">
                Intelligence score and risk classification are demonstration
                metrics generated by the ANPR-X system.
              </p>

            </div>
          </div>
        </div>
      )}

      {detailsLoading && (
        <div className="vehicle-loading-overlay">
          Loading vehicle details...
        </div>
      )}

    </div>
  );
}

export default Vehicles;