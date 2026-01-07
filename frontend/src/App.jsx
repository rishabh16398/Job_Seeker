import React, { useState, useEffect } from "react";

function App() {
  const [view, setView] = useState("search");

  // Search Inputs
  const [term, setTerm] = useState("");
  const [location, setLocation] = useState("Australia");
  const [limit, setLimit] = useState(15);
  
  // Site Selection State
  const [selectedSites, setSelectedSites] = useState({
    indeed: true,
    linkedin: false, // LinkedIn often blocks, so let's default it to off
    glassdoor: true,
    google: true,
    seek: true
  });

  // Results State
  const [jobs, setJobs] = useState([]); 
  const [loading, setLoading] = useState(false);
  
  // Client-side Filter State (Show "All" or just "Indeed" etc.)
  const [filterSite, setFilterSite] = useState("All");

  const [savedJobs, setSavedJobs] = useState([]);

  // --- TOGGLE CHECKBOX HELPER ---
  const handleSiteChange = (site) => {
    setSelectedSites(prev => ({ ...prev, [site]: !prev[site] }));
  };

  const handleSearch = async () => {
    setLoading(true);
    setJobs([]);
    
    // Convert object {indeed: true, seek: false} -> list ["indeed"]
    const activeSites = Object.keys(selectedSites).filter(key => selectedSites[key]);
    
    // Build the query string manually for the list
    const siteParams = activeSites.map(s => `sites=${s}`).join("&");
    
    try {
      const url = `http://127.0.0.1:8000/search?term=${term}&location=${location}&limit=${limit}&${siteParams}`;
      console.log("Fetching:", url);
      
      const response = await fetch(url);
      const data = await response.json();
      setJobs(data.jobs);
    } catch (error) {
      alert("Error connecting to backend.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (job) => {
    try {
      const response = await fetch("http://127.0.0.1:8000/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...job, date_posted: job.date_posted || "Unknown" }),
      });
      if (response.ok) alert("✅ Saved!");
      else alert("⚠️ Already saved.");
    } catch (e) { console.error(e); }
  };

  const fetchSavedJobs = async () => {
    const res = await fetch("http://127.0.0.1:8000/saved-jobs");
    setSavedJobs(await res.json());
  };

  useEffect(() => { if (view === "saved") fetchSavedJobs(); }, [view]);

  // --- FILTERED JOBS LOGIC ---
  // This filters the results *after* we get them, without reloading
  const visibleJobs = jobs.filter(job => 
    filterSite === "All" || job.site === filterSite
  );

  return (
    <div style={{ padding: "40px", fontFamily: "Arial, sans-serif", maxWidth: "900px", margin: "0 auto" }}>
      
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
        <h1>🇦🇺 Job Tracker Pro</h1>
        <div>
          <button onClick={() => setView("search")} style={btnStyle(view === "search")}>🔍 Search</button>
          <button onClick={() => setView("saved")} style={btnStyle(view === "saved")}>💾 My Jobs</button>
        </div>
      </div>

      {view === "search" && (
        <div>
          {/* SEARCH CONTROLS */}
          <div style={{ background: "#f4f4f4", padding: "20px", borderRadius: "8px", marginBottom: "20px" }}>
            
            <div style={{ display: "flex", gap: "10px", marginBottom: "15px" }}>
              <input type="text" placeholder="Job Title" value={term} onChange={(e) => setTerm(e.target.value)} style={inputStyle(2)} />
              <input type="text" placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} style={inputStyle(1)} />
              <input type="number" placeholder="Limit" value={limit} onChange={(e) => setLimit(e.target.value)} style={{...inputStyle(0), width: "60px"}} />
            </div>

            {/* Checkboxes */}
            <div style={{ display: "flex", gap: "15px", alignItems: "center", marginBottom: "15px" }}>
              <span style={{ fontWeight: "bold" }}>Sources:</span>
              {Object.keys(selectedSites).map(site => (
                <label key={site} style={{ cursor: "pointer", textTransform: "capitalize" }}>
                  <input 
                    type="checkbox" 
                    checked={selectedSites[site]} 
                    onChange={() => handleSiteChange(site)} 
                  /> {site}
                </label>
              ))}
            </div>

            <button onClick={handleSearch} disabled={loading} style={searchBtnStyle}>
              {loading ? "Searching..." : "Find Jobs"}
            </button>
          </div>

          {/* RESULTS FILTERS */}
          {jobs.length > 0 && (
            <div style={{ marginBottom: "10px" }}>
              Filter Results: 
              {["All", ...Object.keys(selectedSites)].map(site => (
                 <button 
                   key={site} 
                   onClick={() => setFilterSite(site)}
                   style={{ 
                     marginLeft: "5px", 
                     padding: "5px 10px", 
                     background: filterSite === site ? "#333" : "#ddd", 
                     color: filterSite === site ? "#fff" : "#000",
                     border: "none", borderRadius: "4px", cursor: "pointer", textTransform: "capitalize"
                   }}
                 >
                   {site}
                 </button>
              ))}
            </div>
          )}

          {/* JOB CARDS */}
          <div>
            {visibleJobs.map((job, index) => (
              <div key={index} style={cardStyle}>
                <button onClick={() => handleSave(job)} style={saveBtnStyle}>⭐ Save</button>
                <span style={badgeStyle(job.site)}>{job.site}</span>
                <h3 style={{ margin: "5px 0" }}>{job.title}</h3>
                <p>{job.company} • {job.location}</p>
                <div style={{ fontSize: "0.8em", color: "#666", marginTop: "5px" }}>
                   Posted: {job.date_posted}
                </div>
                <a href={job.job_url} target="_blank" rel="noreferrer" style={linkStyle}>Apply Now &rarr;</a>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === "saved" && (
        <div>
          <h2>Saved Jobs ({savedJobs.length})</h2>
          {savedJobs.map((job) => (
            <div key={job.id} style={cardStyle}>
              <span style={badgeStyle(job.site)}>{job.site}</span>
              <h3>{job.title}</h3>
              <p>{job.company}</p>
              <a href={job.job_url} target="_blank" rel="noreferrer" style={linkStyle}>View Application</a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- STYLES (To keep JSX clean) ---
const inputStyle = (flex) => ({ padding: "10px", flex: flex, fontSize: "16px" });
const btnStyle = (active) => ({ padding: "10px 20px", marginLeft: "10px", background: active ? "#007bff" : "#ddd", color: active ? "white" : "black", border: "none", borderRadius: "5px", cursor: "pointer" });
const searchBtnStyle = { padding: "10px 20px", width: "100%", fontSize: "16px", background: "#28a745", color: "white", border: "none", borderRadius: "5px", cursor: "pointer" };
const cardStyle = { border: "1px solid #ddd", padding: "15px", marginBottom: "10px", borderRadius: "8px", position: "relative", backgroundColor: "white" };
const saveBtnStyle = { position: "absolute", top: "15px", right: "15px", padding: "5px 10px", background: "#ffc107", border: "none", borderRadius: "4px", cursor: "pointer" };
const linkStyle = { display: "inline-block", marginTop: "10px", color: "#007bff", fontWeight: "bold", textDecoration: "none" };
const badgeStyle = (site) => ({ 
  background: site === 'indeed' ? '#2164f3' : site === 'seek' ? '#e60278' : site === 'linkedin' ? '#0077b5' : '#555', 
  color: 'white', padding: "2px 6px", borderRadius: "4px", fontSize: "0.7em", marginRight: "8px", textTransform: "uppercase" 
});

export default App;