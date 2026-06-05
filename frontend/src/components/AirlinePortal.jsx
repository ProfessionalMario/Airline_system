import { useState, useEffect } from 'react';

export default function AirlinePortal({ theme }) {
  // Safe fallback if theme object isn't fully ready
  const currentTheme = theme || {
    isDarkMode: true,
    surface: '#161925',
    textPrimary: '#f8f9fa',
    textSecondary: '#a0aec0',
    border: '#2d3142',
    inputBg: '#1f2335'
  };

  const [airlineName, setAirlineName] = useState('');
  const [iataCode, setIataCode] = useState('');
  const [hqAddress, setHqAddress] = useState('');
  const [gstin, setGstin] = useState('');
  
  // New operational metadata state parameters
  const [contractStart, setContractStart] = useState('');
  const [contractEnd, setContractEnd] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editHq, setEditHq] = useState('');
  const [editGstin, setEditGstin] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  
  // Dynamic state tied to PostgreSQL engine records
  const [airlinesList, setAirlinesList] = useState([]);

  // =====================================================================
  // HIGH-SPEED LIVE IN-LINE DATE MASK FORMATTER ENGINE
  // =====================================================================
  const handleDateInput = (value, prevValue) => {
    // Strip out non-digits
    const cleanValue = value.replace(/\D/g, '');
    
    // Check if the user is hitting backspace over a slash
    if (prevValue && value.length < prevValue.length && (prevValue.endsWith('/') || prevValue.length === 3 || prevValue.length === 6)) {
      return value;
    }

    // Intercept string length chunks and inject strict slashes matching DD/MM/YYYY
    if (cleanValue.length <= 2) {
      return cleanValue;
    } else if (cleanValue.length <= 4) {
      return `${cleanValue.slice(0, 2)}/${cleanValue.slice(2)}`;
    } else {
      return `${cleanValue.slice(0, 2)}/${cleanValue.slice(2, 4)}/${cleanValue.slice(4, 8)}`;
    }
  };

  // =====================================================================
  // LIFECYCLE HOOK: FETCH LIVE RECORDS ON INITIAL COMPONENT LOAD
  // =====================================================================
  useEffect(() => {
    const loadAirlines = async () => {
      try {
        const response = await fetch("http://127.0.0.1:8000/api/v1/airlines");
        if (response.ok) {
          const data = await response.json();
          setAirlinesList(data);
        } else {
          console.error("Failed to read ledger from backend database pipeline.");
        }
      } catch (error) {
        console.error("Network infrastructure error:", error);
      }
    };
    loadAirlines();
  }, []);

  const validateForm = (name, code, hq, gst, start, end) => {
    if (!name.trim() || !code.trim() || !hq.trim() || !gst.trim() || !start.trim() || !end.trim()) {
      alert('Error: All company registry and contract lifecycle fields are mandatory.');
      return false;
    }
    if (code.length !== 2) {
      alert('Validation Failed: IATA Carrier Code must be exactly 2 characters.');
      return false;
    }
    if (gst.length !== 15) {
      alert('Validation Failed: Indian Corporate GSTIN must be exactly 15 characters.');
      return false;
    }

    // Hardened format validation rule (Strict numerical DD/MM/YYYY)
    const dateRegex = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/;
    if (!dateRegex.test(start.trim()) || !dateRegex.test(end.trim())) {
      alert('Validation Failed: Contract timelines must follow a strict numerical DD/MM/YYYY framework (e.g., 25/12/2026).');
      return false;
    }
    return true;
  };

  // =====================================================================
  // FORM INTERCEPTOR: COMMIT DIRECTLY TO POSTGRESQL VIA FASTAPI
  // =====================================================================
  const handleAddAirline = async (e) => {
    e.preventDefault();
    if (!validateForm(airlineName, iataCode, hqAddress, gstin, contractStart, contractEnd)) return;

    const payload = {
      name: airlineName.trim(),
      code: iataCode.trim().toUpperCase(),
      hq: hqAddress.trim(),
      gstin: gstin.trim().toUpperCase(),
      contract_start: contractStart.trim(),
      contract_end: contractEnd.trim(),
      renewal_status: "Active"
    };

    try {
      const response = await fetch("http://127.0.0.1:8000/api/v1/airlines", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorDetails = await response.json();
        alert(`Database Integrity Error: ${errorDetails.detail || 'Registration rejected.'}`);
        return;
      }

      const savedAirline = await response.json();

      setAirlinesList([...airlinesList, savedAirline]);
      
      setAirlineName('');
      setIataCode('');
      setHqAddress('');
      setGstin('');
      setContractStart('');
      setContractEnd('');

    } catch (error) {
      console.error("Transmission error:", error);
      alert("Network Connection Interrupted: Uvicorn API gateway unreachable.");
    }
  };

  const startEditing = (airline) => {
    setEditingId(airline.id);
    setEditName(airline.name);
    setEditHq(airline.hq);
    setEditGstin(airline.gstin);
    setEditStart(airline.contract_start || '');
    setEditEnd(airline.contract_end || '');
  };

  // =====================================================================
  // UPDATE HANDLER: STREAM MODIFICATIONS DOWNSTREAM VIA HTTP PUT
  // =====================================================================
  const saveEdit = async (id, originalCode) => {
    if (!validateForm(editName, originalCode, editHq, editGstin, editStart, editEnd)) return;

    const payload = {
      name: editName.trim(),
      code: originalCode, // Code stays locked as immutable unique domain index
      hq: editHq.trim(),
      gstin: editGstin.trim().toUpperCase(),
      contract_start: editStart.trim(),
      contract_end: editEnd.trim(),
      renewal_status: "Active"
    };

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/v1/airlines/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorDetails = await response.json();
        alert(`Modification Rejected: ${errorDetails.detail || 'Database sync failed.'}`);
        return;
      }

      const updatedAirline = await response.json();

      // Sync user interface state table with the updated DB object
      setAirlinesList(airlinesList.map(item => 
        item.id === id ? updatedAirline : item
      ));
      setEditingId(null);

    } catch (error) {
      console.error("PUT operation breakdown:", error);
      alert("Network Error: Could not push modifications to Uvicorn gateway.");
    }
  };

  // =====================================================================
  // DELETE HANDLER: PURGE RECORDS ON DISK VIA HTTP DELETE
  // =====================================================================
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to completely remove this airline profile?")) return;

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/v1/airlines/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        const errorDetails = await response.json();
        alert(`Deletion Denied: ${errorDetails.detail || 'Backend restriction issue.'}`);
        return;
      }

      // Smoothly slice row out of view on successful DB extraction
      setAirlinesList(airlinesList.filter(item => item.id !== id));

    } catch (error) {
      console.error("DELETE operation breakdown:", error);
      alert("Network Error: Deletion channel interrupted.");
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '10px',
    boxSizing: 'border-box',
    borderRadius: '8px',
    border: `1px solid ${currentTheme.border}`,
    backgroundColor: currentTheme.inputBg,
    color: currentTheme.textPrimary,
    outline: 'none'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
      <div>
        <h2 style={{ margin: '0 0 5px 0', color: currentTheme.textPrimary }}>Airline Corporate Registry</h2>
        <p style={{ margin: 0, color: currentTheme.textSecondary, fontSize: '14px' }}>Legal identities, compliance fields, and constraints for carriers across Delhi NCR hubs.</p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '30px' }}>
        
        {/* INPUT FORM BLOCK */}
        <form onSubmit={handleAddAirline} style={{ flex: '1 1 350px', backgroundColor: currentTheme.surface, padding: '20px', border: `1px solid ${currentTheme.border}`, borderRadius: '8px' }}>
          <h3 style={{ marginTop: 0, color: currentTheme.textPrimary }}>Register Legal Carrier</h3>
          
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: currentTheme.textSecondary }}>Airline Corporate Name</label>
            <input type="text" placeholder="e.g. SpiceJet" value={airlineName} onChange={(e) => setAirlineName(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: currentTheme.textSecondary }}>IATA Code (Strictly 2 Letters)</label>
            <input type="text" placeholder="e.g. SG" maxLength="2" value={iataCode} onChange={(e) => setIataCode(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: currentTheme.textSecondary }}>Headquarters Station</label>
            <input type="text" placeholder="e.g. New Delhi" value={hqAddress} onChange={(e) => setHqAddress(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: currentTheme.textSecondary }}>Corporate GSTIN Number (15 Characters)</label>
            <input type="text" placeholder="e.g. 07AAAAA0000A1Z0" maxLength="15" value={gstin} onChange={(e) => setGstin(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: currentTheme.textSecondary }}>Contract From</label>
              <input 
                type="text" 
                placeholder="DD/MM/YYYY" 
                maxLength="10" 
                value={contractStart} 
                onChange={(e) => setContractStart(handleDateInput(e.target.value, contractStart))} 
                style={inputStyle} 
              />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: currentTheme.textSecondary }}>Contract To</label>
              <input 
                type="text" 
                placeholder="DD/MM/YYYY" 
                maxLength="10" 
                value={contractEnd} 
                onChange={(e) => setContractEnd(handleDateInput(e.target.value, contractEnd))} 
                style={inputStyle} 
              />
            </div>
          </div>

          <button type="submit" style={{ width: '100%', padding: '12px', backgroundColor: '#0066cc', color: 'white', border: 'none', fontWeight: 'bold', borderRadius: '8px', cursor: 'pointer' }}>
            Commit Corporate Profile
          </button>
        </form>

        {/* DATA TABLE BLOCK */}
        <div style={{ flex: '1 1 600px', overflowX: 'auto' }}>
          <h3 style={{ marginTop: 0, color: currentTheme.textPrimary }}>Active Registry Records</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
            <thead>
              <tr style={{ borderBottom: `2px solid ${currentTheme.border}`, color: currentTheme.textSecondary }}>
                <th style={{ padding: '12px', fontSize: '13px' }}>IATA</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Corporate Entity</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>HQ Station</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>GSTIN Registry</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Contract Term</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Status</th>
                <th style={{ padding: '12px', fontSize: '13px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {airlinesList.map((airline) => {
                const isEditingThisRow = editingId === airline.id;
                
                return (
                  <tr key={airline.id} style={{ borderBottom: `1px solid ${currentTheme.border}`, color: currentTheme.textPrimary, backgroundColor: isEditingThisRow ? (currentTheme.isDarkMode ? '#1e2235' : '#f0f7ff') : 'transparent' }}>
                    <td style={{ padding: '12px', fontWeight: 'bold', color: '#3b82f6' }}>{airline.code}</td>
                    
                    <td style={{ padding: '12px' }}>
                      {isEditingThisRow ? (
                        <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} style={{ ...inputStyle, padding: '6px' }} />
                      ) : (
                        <span>{airline.name}</span>
                      )}
                    </td>

                    <td style={{ padding: '12px' }}>
                      {isEditingThisRow ? (
                        <input type="text" value={editHq} onChange={(e) => setEditHq(e.target.value)} style={{ ...inputStyle, padding: '6px' }} />
                      ) : (
                        <span style={{ color: currentTheme.textSecondary }}>{airline.hq}</span>
                      )}
                    </td>

                    <td style={{ padding: '12px', fontFamily: 'monospace', fontSize: '13px' }}>
                      {isEditingThisRow ? (
                        <input type="text" value={editGstin} maxLength="15" onChange={(e) => setEditGstin(e.target.value)} style={{ ...inputStyle, padding: '6px', fontFamily: 'monospace' }} />
                      ) : (
                        airline.gstin
                      )}
                    </td>

                    <td style={{ padding: '12px', fontSize: '13px', whiteSpace: 'nowrap' }}>
                      {isEditingThisRow ? (
                        <div style={{ display: 'flex', gap: '5px' }}>
                          <input 
                            type="text" 
                            value={editStart} 
                            maxLength="10" 
                            onChange={(e) => setEditStart(handleDateInput(e.target.value, editStart))} 
                            style={{ ...inputStyle, padding: '6px', fontSize: '11px', width: '85px' }} 
                            placeholder="From" 
                          />
                          <input 
                            type="text" 
                            value={editEnd} 
                            maxLength="10" 
                            onChange={(e) => setEditEnd(handleDateInput(e.target.value, editEnd))} 
                            style={{ ...inputStyle, padding: '6px', fontSize: '11px', width: '85px' }} 
                            placeholder="To" 
                          />
                        </div>
                      ) : (
                        <span style={{ color: currentTheme.textSecondary }}>
                          {airline.contract_start && airline.contract_end ? `${airline.contract_start} - ${airline.contract_end}` : 'N/A'}
                        </span>
                      )}
                    </td>

                    <td style={{ padding: '12px' }}>
                      <span style={{ 
                        backgroundColor: airline.renewal_status === 'Expired' ? '#7f1d1d' : (airline.renewal_status === 'Invalid Date Format' || airline.renewal_status === 'Malformed' ? '#78350f' : '#064e3b'), 
                        color: airline.renewal_status === 'Expired' ? '#fca5a5' : (airline.renewal_status === 'Invalid Date Format' || airline.renewal_status === 'Malformed' ? '#fde68a' : '#a7f3d0'), 
                        padding: '4px 8px', 
                        borderRadius: '12px', 
                        fontSize: '11px', 
                        fontWeight: 'bold' 
                      }}>
                        {airline.renewal_status || 'Active'}
                      </span>
                    </td>

                    <td style={{ padding: '12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {isEditingThisRow ? (
                        <>
                          <button onClick={() => saveEdit(airline.id, airline.code)} style={{ backgroundColor: '#228b22', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', marginRight: '5px' }}>Save</button>
                          <button onClick={() => setEditingId(null)} style={{ backgroundColor: '#777', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px' }}>Cancel</button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => startEditing(airline)} style={{ backgroundColor: '#ffa500', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', marginRight: '5px' }}>Modify</button>
                          <button onClick={() => handleDelete(airline.id)} style={{ backgroundColor: '#ff3333', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px' }}>Delete</button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}