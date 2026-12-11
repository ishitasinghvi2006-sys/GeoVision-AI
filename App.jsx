
import { useState } from "react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";

function App() {
  const [active, setActive] = useState("Overview");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [file, setFile] = useState(null);

  const navigation = [
    "Overview",
    "Upload Satellite Data",
    "Change Detection",
    "Land Classification",
    "Performance Analysis",
    "Reports",
  ];

  // Run backend satellite analysis
  const runAnalysis = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/run-demo`, {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Backend analysis failed"
        );
      }

      if (!data.metrics || !data.distribution) {
        throw new Error("Invalid analysis response from backend");
      }

      setResult(data);
    } catch (err) {
      setError(err.message || "Could not connect to backend");
    } finally {
      setLoading(false);
    }
  };

  const openAnalysis = () => {
    if (!result) {
      runAnalysis();
    }
  };

  return (
    <div className="app">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">🌍</div>
          <div>
            <h2>GeoVision AI</h2>
            <span>LAND INTELLIGENCE</span>
          </div>
        </div>

        <p className="menu-label">WORKSPACE</p>

        <nav>
          {navigation.map((item, index) => (
            <button
              key={item}
              className={
                active === item
                  ? "nav-item selected"
                  : "nav-item"
              }
              onClick={() => setActive(item)}
            >
              <span className="nav-icon">
                {["▦", "⇧", "⌁", "◈", "⚡", "▤"][index]}
              </span>
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="status-dot"></span>
            Processing engine ready
          </div>
          <p>GeoVision AI v1.0</p>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* TOPBAR */}
        <header className="topbar">
          <div>
            <p className="breadcrumb">
              WORKSPACE / {active.toUpperCase()}
            </p>
            <h1>{active}</h1>
          </div>

          <div className="profile">
            <span className="online-dot"></span>
            <span>Local Environment</span>
            <div className="avatar">G</div>
          </div>
        </header>

        {/* ERROR MESSAGE */}
        {error && (
          <div
            className="panel"
            style={{
              color: "#ff7777",
              marginBottom: "20px",
            }}
          >
            <strong>Analysis Error</strong>
            <p>{error}</p>
          </div>
        )}

        {/* OVERVIEW */}
        {active === "Overview" && (
          <>
            <Welcome />

            {/* STATISTICS */}
            <section className="stats-grid">

              <Stat
                title="Total Area Analyzed"
                value={
                  result
                    ? result.metrics.total_area_km2
                    : "—"
                }
                unit="km²"
                icon="▧"
                loaded={!!result}
              />

              <Stat
                title="Vegetation Coverage"
                value={
                  result
                    ? result.metrics.vegetation_coverage
                    : "—"
                }
                unit="%"
                icon="🌿"
                loaded={!!result}
              />

              <Stat
                title="Built-up Growth"
                value={
                  result
                    ? result.metrics.built_up_growth
                    : "—"
                }
                unit="%"
                icon="🏙️"
                loaded={!!result}
              />

              <Stat
                title="Land Change Detected"
                value={
                  result
                    ? result.metrics.land_change_detected
                    : "—"
                }
                unit="%"
                icon="⌁"
                loaded={!!result}
              />

            </section>

            {/* LAND INTELLIGENCE */}
            <div className="section-heading">
              <div>
                <h2>Land Intelligence</h2>
                <p>
                  Explore satellite data and land-cover insights.
                </p>
              </div>

              <button
                className="demo-tag"
                onClick={runAnalysis}
                disabled={loading}
                style={{
                  cursor: loading ? "wait" : "pointer",
                  border: "none",
                }}
              >
                {loading
                  ? "RUNNING ANALYSIS..."
                  : "RUN DEMO ANALYSIS"}
              </button>
            </div>

            {result && (
              <AnalysisReport result={result} />
            )}

            <section className="content-grid">

              <SatellitePreview analyzed={!!result} />

              <DistributionPanel result={result} />

            </section>

            <section className="bottom-grid">

              <UploadPanel
                file={file}
                setFile={setFile}
                runAnalysis={runAnalysis}
                loading={loading}
              />

              <WorkflowPanel />

            </section>
          </>
        )}

        {/* UPLOAD SATELLITE DATA */}
        {active === "Upload Satellite Data" && (
          <section className="panel upload-panel">

            <span className="eyebrow">
              SATELLITE DATA INPUT
            </span>

            <h2>Upload Satellite Images</h2>

            <p>
              Select satellite imagery to prepare your land
              monitoring project.
            </p>

            <label className="upload-area">
              <span className="upload-symbol">⇧</span>

              <strong>
                {file ? file.name : "Choose a satellite image"}
              </strong>

              <span>
                Click here to select a file
              </span>

              <input
                type="file"
                accept="image/*,.tif,.tiff,.jp2"
                onChange={(e) =>
                  setFile(e.target.files?.[0] || null)
                }
              />
            </label>

            {file && (
              <div className="info-note">
                Selected file: {file.name}
                <br />
                File size: {(file.size / 1024 / 1024).toFixed(2)} MB
              </div>
            )}

            <div className="info-note">
              The current demo endpoint generates synthetic
              satellite data. Uploading a file is not yet
              connected to backend image processing.
            </div>

            <button
              className="primary-button"
              onClick={runAnalysis}
              disabled={loading}
            >
              {loading
                ? "PROCESSING..."
                : "Run Demo Analysis →"}
            </button>

            {result && (
              <p style={{ color: "#55dda5" }}>
                Previous analysis results are available.
              </p>
            )}

          </section>
        )}

        {/* CHANGE DETECTION */}
        {active === "Change Detection" && (
          <>
            <section className="panel">

              <h3>Land Cover Change Detection</h3>

              <p>
                Detect changes in land cover between two time
                periods using satellite imagery.
              </p>

              <button
                className="primary-button"
                onClick={openAnalysis}
                disabled={loading}
                style={{ width: "100%" }}
              >
                {loading
                  ? "RUNNING CHANGE DETECTION..."
                  : "RUN CHANGE DETECTION"}
              </button>

            </section>

            {result && (
              <>
                <section className="panel">
                  <h3>Change Detection Results</h3>

                  <h2 style={{ color: "#55dda5" }}>
                    Analysis Completed Successfully
                  </h2>

                  <p>
                    Changed Pixels:{" "}
                    {result.verification.changed_pixels.toLocaleString()}
                  </p>

                  <p>
                    Total Pixels:{" "}
                    {result.verification.total_pixels.toLocaleString()}
                  </p>

                  <p>
                    Land Change:{" "}
                    {result.metrics.land_change_detected}%
                  </p>

                  <p>
                    Mean NDVI Change:{" "}
                    {result.verification.mean_dndvi}
                  </p>
                </section>

                <LandChangeTable result={result} />

                <AnalysisReport result={result} />
              </>
            )}

            {!result && !loading && (
              <EmptyState
                message="Run change detection to view land-cover changes."
              />
            )}
          </>
        )}

        {/* LAND CLASSIFICATION */}
        {active === "Land Classification" && (
          <>
            <Welcome />

            <section className="stats-grid">

              <Stat
                title="Total Area Analyzed"
                value={result?.metrics.total_area_km2 ?? "—"}
                unit="km²"
                icon="▧"
                loaded={!!result}
              />

              <Stat
                title="Vegetation Coverage"
                value={result?.metrics.vegetation_coverage ?? "—"}
                unit="%"
                icon="🌿"
                loaded={!!result}
              />

              <Stat
                title="Built-up Growth"
                value={result?.metrics.built_up_growth ?? "—"}
                unit="%"
                icon="🏙️"
                loaded={!!result}
              />

              <Stat
                title="Land Change Detected"
                value={result?.metrics.land_change_detected ?? "—"}
                unit="%"
                icon="⌁"
                loaded={!!result}
              />

            </section>

            <div className="section-heading">
              <div>
                <h2>Land Classification</h2>
                <p>
                  Classification of water, vegetation,
                  built-up areas and bare soil.
                </p>
              </div>

              <button
                className="demo-tag"
                onClick={openAnalysis}
                disabled={loading}
              >
                {loading ? "PROCESSING..." : "RUN ANALYSIS"}
              </button>
            </div>

            <section className="content-grid">

              <SatellitePreview analyzed={!!result} />

              <DistributionPanel result={result} />

            </section>

            {result && (
              <LandChangeTable result={result} />
            )}

          </>
        )}

        {/* PERFORMANCE ANALYSIS */}
        {active === "Performance Analysis" && (
          <>
            <div className="section-heading">
              <div>
                <h2>Performance Analysis</h2>
                <p>
                  Sequential and parallel processing comparison.
                </p>
              </div>

              <button
                className="demo-tag"
                onClick={openAnalysis}
                disabled={loading}
              >
                {loading ? "PROCESSING..." : "RUN ANALYSIS"}
              </button>
            </div>

            {result ? (
              <>
                <section className="stats-grid">

                  <Stat
                    title="Sequential Time"
                    value={result.performance.sequential_seconds ?? "—"}
                    unit="seconds"
                    icon="◷"
                    loaded={true}
                  />

                  <Stat
                    title="Parallel Time"
                    value={result.performance.parallel_seconds ?? "—"}
                    unit="seconds"
                    icon="⚡"
                    loaded={true}
                  />

                  <Stat
                    title="Speedup"
                    value={result.performance.speedup ?? "—"}
                    unit="x"
                    icon="↗"
                    loaded={true}
                  />

                  <Stat
                    title="Efficiency"
                    value={result.performance.efficiency_percent ?? "—"}
                    unit="%"
                    icon="◈"
                    loaded={true}
                  />

                </section>

                <section className="panel">
                  <h3>Processing Performance</h3>

                  <p>
                    Throughput:{" "}
                    {result.performance.throughput_mpixel_s ?? "—"}
                    {" "}Mpixel/s
                  </p>

                  <p>
                    Sequential Execution:{" "}
                    {result.performance.sequential_seconds} seconds
                  </p>

                  <p>
                    Parallel Execution:{" "}
                    {result.performance.parallel_seconds} seconds
                  </p>

                  <p>
                    Speedup: {result.performance.speedup}x
                  </p>

                  <p>
                    Parallel Efficiency:{" "}
                    {result.performance.efficiency_percent}%
                  </p>

                  <div className="info-note">
                    Performance is measured by comparing the
                    sequential and multiprocessing implementations.
                    A speedup below 1 means the parallel execution
                    was slower for this particular workload.
                  </div>
                </section>
              </>
            ) : (
              <EmptyState
                message="Run analysis to calculate processing performance."
              />
            )}
          </>
        )}

        {/* REPORTS */}
        {active === "Reports" && (
          <>
            <div className="section-heading">
              <div>
                <h2>Analysis Reports</h2>
                <p>
                  Complete satellite analysis results.
                </p>
              </div>

              <button
                className="demo-tag"
                onClick={openAnalysis}
                disabled={loading}
              >
                {loading ? "PROCESSING..." : "GENERATE REPORT"}
              </button>
            </div>

            {result ? (
              <>
                <AnalysisReport result={result} />

                <LandChangeTable result={result} />

                <section className="panel">
                  <h3>Complete Processing Output</h3>

                  <pre
                    style={{
                      whiteSpace: "pre-wrap",
                      overflowX: "auto",
                      fontSize: "12px",
                      lineHeight: 1.7,
                      color: "#c8d8e8",
                    }}
                  >
                    {result.output}
                  </pre>
                </section>

                <button
                  className="primary-button"
                  onClick={() => {
                    const blob = new Blob(
                      [result.output],
                      { type: "text/plain" }
                    );

                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");

                    link.href = url;
                    link.download = "GeoVision_Analysis_Report.txt";
                    link.click();

                    URL.revokeObjectURL(url);
                  }}
                >
                  Download Analysis Report ↓
                </button>
              </>
            ) : (
              <EmptyState
                message="No reports available. Run satellite analysis first."
              />
            )}
          </>
        )}

        <footer>
          GeoVision AI · Land Use and Land Cover Change Detection
          <span>Built with React</span>
        </footer>

      </main>
    </div>
  );
}


// WELCOME SECTION
function Welcome() {
  return (
    <section className="welcome">
      <div>
        <span className="eyebrow">
          SATELLITE INTELLIGENCE PLATFORM
        </span>

        <h2>
          Understand how our land is changing.
        </h2>

        <p>
          Monitor land use, detect environmental changes
          and analyze satellite imagery across different
          time periods.
        </p>
      </div>

      <div className="earth-icon">🌐</div>
    </section>
  );
}


// STATISTICS CARD
function Stat({
  title,
  value,
  unit,
  icon,
  loaded,
}) {
  return (
    <div className="stat-card">

      <div className="stat-top">
        <span>{title}</span>
        <span className="stat-icon">{icon}</span>
      </div>

      <div className="stat-value">
        {value}
        <small>{unit}</small>
      </div>

      <p>
        {loaded
          ? "Updated from latest analysis"
          : "Awaiting satellite analysis"}
      </p>

    </div>
  );
}


// SATELLITE PREVIEW
function SatellitePreview({ analyzed }) {
  return (
    <div className="panel map-panel">

      <div className="panel-heading">
        <div>
          <h3>Satellite Overview</h3>
          <p>Land-cover analysis preview</p>
        </div>

        <span className="live-tag">
          ● {analyzed ? "ANALYZED" : "PREVIEW"}
        </span>
      </div>

      <div className="map-preview">

        <div className="map-overlay">
          <span>LAND COVER VISUALIZATION</span>

          <h2>
            {analyzed
              ? "Satellite analysis completed"
              : "Explore your land data"}
          </h2>

          <p>
            {analyzed
              ? "Land-cover statistics are available."
              : "Real geographical maps will appear here after analysis."}
          </p>
        </div>

        <div className="map-legend">
          <span><i className="water"></i> Water</span>
          <span><i className="vegetation"></i> Vegetation</span>
          <span><i className="built"></i> Built-up</span>
          <span><i className="soil"></i> Bare soil</span>
        </div>

      </div>
    </div>
  );
}


// DISTRIBUTION PANEL
function DistributionPanel({ result }) {
  const distribution = result?.distribution;

  return (
    <div className="panel distribution-panel">

      <h3>Land Cover Distribution</h3>
      <p>Classification categories</p>

      <Distribution
        label="Water"
        percent={distribution?.water ?? null}
        color="water-color"
      />

      <Distribution
        label="Vegetation"
        percent={distribution?.vegetation ?? null}
        color="green-color"
      />

      <Distribution
        label="Built-up"
        percent={distribution?.built_up ?? null}
        color="built-color"
      />

      <Distribution
        label="Bare Soil"
        percent={distribution?.bare_soil ?? null}
        color="soil-color"
      />

      <div className="info-note">
        {result
          ? "Distribution calculated from analyzed satellite pixels."
          : "Upload and process satellite data to calculate actual distribution."}
      </div>

    </div>
  );
}


// DISTRIBUTION BAR
function Distribution({ label, percent, color }) {
  const valid = percent !== null && percent !== undefined;

  return (
    <div className="distribution-item">

      <div className="distribution-label">
        <span>{label}</span>

        <strong>
          {valid ? `${percent}%` : "—"}
        </strong>
      </div>

      <div className="progress-track">

        <div
          className={`progress-fill ${color}`}
          style={{
            width: valid
              ? `${Math.max(0, Math.min(100, percent))}%`
              : "0%",
          }}
        />

      </div>

    </div>
  );
}


// UPLOAD PANEL
function UploadPanel({
  file,
  setFile,
  runAnalysis,
  loading,
}) {
  return (
    <div className="panel upload-panel">

      <div>
        <span className="eyebrow">
          START A NEW PROJECT
        </span>

        <h3>Upload Satellite Images</h3>

        <p>
          Select imagery to prepare your land-change
          analysis project.
        </p>
      </div>

      <label className="upload-area">

        <span className="upload-symbol">⇧</span>

        <strong>
          {file
            ? file.name
            : "Choose a satellite image"}
        </strong>

        <span>Click here to select a file</span>

        <input
          type="file"
          accept="image/*,.tif,.tiff,.jp2"
          onChange={(e) =>
            setFile(e.target.files?.[0] || null)
          }
        />

      </label>

      <div className="info-note">
        Current demo analysis uses generated sample data.
        Uploaded file processing requires a separate
        backend upload endpoint.
      </div>

      <button
        className="primary-button"
        onClick={runAnalysis}
        disabled={loading}
      >
        {loading
          ? "PROCESSING..."
          : "Start Demo Analysis →"}
      </button>

    </div>
  );
}


// WORKFLOW PANEL
function WorkflowPanel() {
  const steps = [
    ["01", "Satellite data input"],
    ["02", "NDVI, NDWI and NDBI calculation"],
    ["03", "Land classification"],
    ["04", "Change detection"],
    ["05", "Results and visualization"],
  ];

  return (
    <div className="panel activity-panel">

      <h3>Analysis Workflow</h3>
      <p>Your processing pipeline</p>

      {steps.map(([number, title]) => (
        <div className="workflow-item" key={number}>
          <span>{number}</span>
          <strong>{title}</strong>
        </div>
      ))}

    </div>
  );
}


// ANALYSIS REPORT
function AnalysisReport({ result }) {
  return (
    <section className="panel" style={{ marginBottom: 20 }}>

      <h2 style={{ color: "#55dda5" }}>
        Analysis Completed Successfully
      </h2>

      <p>{result.message}</p>

      <h3>Analysis Summary</h3>

      <p>
        Scene: {result.verification.total_pixels.toLocaleString()}
        {" "}pixels
      </p>

      <p>
        Total Area: {result.metrics.total_area_km2} km²
      </p>

      <p>
        Vegetation Coverage:{" "}
        {result.metrics.vegetation_coverage}%
      </p>

      <p>
        Built-up Growth:{" "}
        {result.metrics.built_up_growth}%
      </p>

      <p>
        Land Change:{" "}
        {result.metrics.land_change_detected}%
      </p>

      <p>
        Mean NDVI Change:{" "}
        {result.verification.mean_dndvi}
      </p>

    </section>
  );
}


// LAND CHANGE TABLE
function LandChangeTable({ result }) {
  const names = [
    ["water", "Water"],
    ["vegetation", "Vegetation"],
    ["built_up", "Built-up"],
    ["bare_soil", "Bare soil"],
  ];

  return (
    <section className="panel">

      <h3>Land Cover Change Statistics</h3>

      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            marginTop: 20,
            textAlign: "left",
          }}
        >

          <thead>
            <tr>
              <th style={{ padding: 12 }}>Category</th>
              <th style={{ padding: 12 }}>Before (pixels)</th>
              <th style={{ padding: 12 }}>After (pixels)</th>
              <th style={{ padding: 12 }}>Area Change (km²)</th>
              <th style={{ padding: 12 }}>Growth (%)</th>
            </tr>
          </thead>

          <tbody>
            {names.map(([key, name]) => (
              <tr key={key}>

                <td style={{ padding: 12 }}>
                  {name}
                </td>

                <td style={{ padding: 12 }}>
                  {result.land_cover.before[key].toLocaleString()}
                </td>

                <td style={{ padding: 12 }}>
                  {result.land_cover.after[key].toLocaleString()}
                </td>

                <td style={{ padding: 12 }}>
                  {result.land_cover.changes[key].area_change_km2}
                </td>

                <td style={{ padding: 12 }}>
                  {result.land_cover.changes[key].growth_percent}%
                </td>

              </tr>
            ))}
          </tbody>

        </table>
      </div>

    </section>
  );
}


// EMPTY STATE
function EmptyState({ message }) {
  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <h3>Awaiting Analysis</h3>
      <p>{message}</p>
    </div>
  );
}

export default App;
