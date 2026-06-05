import { useState, useEffect } from 'react';

export default function FuelerPortal({ theme, providersList, setProvidersList }) {
  const currentTheme = theme || { 
    isDarkMode: true, 
    surface: '#161925', 
    textPrimary: '#f8f9fa', 
    textSecondary: '#a0aec0', 
    border: '#2d3142', 
    inputBg: '#1f2335' 
  };

  const [providerName, setProviderName] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [gstRate, setGstRate] = useState('18');
  
  // New operational contract tracking parameters
  const [contractStart, setContractStart] = useState('');
  const [contractEnd, setContractEnd] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editGst, setEditGst] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');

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
  // LIFECYCLE HOOK: FETCH LIVE SUPPLIERS FROM POSTGRES ON LOAD
  // =====================================================================
  useEffect(() => {
    const loadProviders = async () => {
      try {
        const response = await fetch("http://127.0.0.1:8000/api/v1/providers");
        if (response.ok) {
          const data = await response.json();
          setProvidersList(data);
        } else {
          console.error("Failed to read fuel providers from database pipeline.");
        }
      } catch (error) {
        console.error("Network communication error:", error);
      }
    };
    loadProviders();
  }, [setProvidersList]);

  const validateFuelerForm = (name, price, gst, start, end) => {
    const cleanName = name.trim(); 
    const numPrice = parseFloat(price); 
    const numGst = parseFloat(gst);
    
    if (!cleanName || isNaN(numPrice) || isNaN(numGst) || !start.trim() || !end.trim()) { 
      alert('Error: All parameters including contract timelines must be complete.'); 
      return false; 
    }
    if (numPrice < 50 || numPrice > 300) { alert('Operational Alert: Base Price must be between ₹50 and ₹300/Ltr.'); return false; }
    if (numGst < 0 || numGst > 100) { alert('Taxation Error: GST Rate cannot exceed 100%.'); return false; }
    
    // Hardened timeline verification framework (Strict numerical DD/MM/YYYY)
    const dateRegex = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/;
    if (!dateRegex.test(start.trim()) || !dateRegex.test(end.trim())) {
      alert('Validation Failed: Contract timelines must follow a strict numerical DD/MM/YYYY framework (e.g., 25/12/2026).');
      return false;
    }
    return true;
  };

  // =====================================================================
  // FORM INTERCEPTOR: COMMIT LIVE SUPPLIER RECORD TO THE BACKEND
  // =====================================================================
  const handleAddProvider = async (e) => {
    e.preventDefault();
    if (!validateFuelerForm(providerName, basePrice, gstRate, contractStart, contractEnd)) return;

    const payload = {
      name: providerName.trim(),
      price: parseFloat(basePrice),
      gst: parseFloat(gstRate),
      contract_start: contractStart.trim(),
      contract_end: contractEnd.trim(),
      renewal_status: "Active"
    };

    try {
      const response = await fetch("http://127.0.0.1:8000/api/v1/providers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorDetails = await response.json();
        alert(`Validation Error from API: ${errorDetails.detail || 'Failed to save.'}`);
        return;
      }

      const savedProvider = await response.json();
      setProvidersList([...providersList, savedProvider]);
      
      setProviderName(''); 
      setBasePrice(''); 
      setGstRate('18');
      setContractStart('');
      setContractEnd('');

    } catch (error) {
      console.error("Transmission breakdown:", error);
      alert("Network Error: Could not reach the Uvicorn pipeline gateway.");
    }
  };

  const startEditing = (provider) => {
    setEditingId(provider.id); 
    setEditName(provider.name); 
    setEditPrice(provider.price); 
    setEditGst(provider.gst);
    setEditStart(provider.contract_start || '');
    setEditEnd(provider.contract_end || '');
  };

  // =====================================================================
  // UPDATE HANDLER: STREAM MODIFICATIONS DOWNSTREAM VIA HTTP PUT
  // =====================================================================
  const saveEdit = async (id) => {
    if (!validateFuelerForm(editName, editPrice, editGst, editStart, editEnd)) return;

    const payload = {
      name: editName.trim(),
      price: parseFloat(editPrice),
      gst: parseFloat(editGst),
      contract_start: editStart.trim(),
      contract_end: editEnd.trim(),
      renewal_status: "Active"
    };

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/v1/providers/${id}`, {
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

      const updatedProvider = await response.json();

      // Sync local array state with PostgreSQL database updates
      setProvidersList(providersList.map(item => item.id === id ? updatedProvider : item));
      setEditingId(null);

    } catch (error) {
      console.error("PUT operation breakdown:", error);
      alert("Network Error: Failed to commit provider updates.");
    }
  };

  // =====================================================================
  // DELETE HANDLER: PURGE RECORDS ON DISK VIA HTTP DELETE
  // =====================================================================
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to completely remove this fuel provider?")) return;

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/v1/providers/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        const errorDetails = await response.json();
        alert(`Deletion Denied: ${errorDetails.detail || 'Backend validation issue.'}`);
        return;
      }

      // Drop smoothly from the React UI layout row
      setProvidersList(providersList.filter(p => p.id !== id));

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
        <h2 style={{ margin: '0 0 5px 0', color: currentTheme.textPrimary }}>Fuel Providers Workspace</h2>
        <p style={{ margin: 0, color: currentTheme.textSecondary, fontSize: '14px' }}>Manage master infrastructure, pricing tiers, and tax configurations.</p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '30px' }}>
        
        {/* INPUT FORM BLOCK */}
        <form onSubmit={handleAddProvider} style={{ flex: '1 1 350px', backgroundColor: currentTheme.surface, padding: '20px', border: `1px solid ${currentTheme.border}`, borderRadius: '8px' }}>
          <h3 style={{ marginTop: 0, color: currentTheme.textPrimary }}>Register Fuel Supplier</h3>
          
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: currentTheme.textSecondary }}>Supplier Corporate Name</label>
            <input type="text" placeholder="e.g. Reliance Aviation" value={providerName} onChange={(e) => setProviderName(e.target.value)} style={inputStyle} />
          </div>
          
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: currentTheme.textSecondary }}>Base Price per Liter (₹50 - ₹300)</label>
            <input type="number" step="0.01" placeholder="e.g. 115.50" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} style={inputStyle} />
          </div>
          
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: currentTheme.textSecondary }}>Dynamic GST Levy Rate (%)</label>
            <input type="number" step="0.1" placeholder="e.g. 18" value={gstRate} onChange={(e) => setGstRate(e.target.value)} style={inputStyle} />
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

          <button type="submit" style={{ width: '100%', padding: '12px', backgroundColor: '#0066cc', color: 'white', border: 'none', fontWeight: 'bold', borderRadius: '8px', cursor: 'pointer' }}>Commit Provider Profile</button>
        </form>

        {/* DATA TABLE BLOCK */}
        <div style={{ flex: '1 1 600px', overflowX: 'auto' }}>
          <h3 style={{ marginTop: 0, color: currentTheme.textPrimary }}>Active Shared Supplier Matrix</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '650px' }}>
            <thead>
              <tr style={{ borderBottom: `2px solid ${currentTheme.border}`, color: currentTheme.textSecondary }}>
                <th style={{ padding: '12px', fontSize: '13px' }}>Supplier Entity</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Base Rate / Ltr</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>GST Rate</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Gross Cost / Ltr</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Contract Term</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Status</th>
                <th style={{ padding: '12px', fontSize: '13px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {providersList.map((provider) => {
                const isEditingThisRow = editingId === provider.id;
                const displayPrice = isEditingThisRow ? editPrice : provider.price;
                const displayGst = isEditingThisRow ? editGst : provider.gst;
                const grossCalculation = (Number(displayPrice) * (1 + Number(displayGst) / 100)).toFixed(2);

                return (
                  <tr key={provider.id} style={{ borderBottom: `1px solid ${currentTheme.border}`, color: currentTheme.textPrimary, backgroundColor: isEditingThisRow ? (currentTheme.isDarkMode ? '#1e2235' : '#f0f7ff') : 'transparent' }}>
                    <td style={{ padding: '12px' }}>
                      {isEditingThisRow ? (
                        <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} style={{ ...inputStyle, padding: '6px' }} />
                      ) : (
                        <span style={{ fontWeight: '500' }}>{provider.name}</span>
                      )}
                    </td>
                    
                    <td style={{ padding: '12px', fontFamily: 'monospace' }}>
                      {isEditingThisRow ? (
                        <input type="number" step="0.01" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} style={{ ...inputStyle, padding: '6px', fontFamily: 'monospace' }} />
                      ) : (
                        <span>₹{provider.price ? provider.price.toFixed(2) : '0.00'}</span>
                      )}
                    </td>
                    
                    <td style={{ padding: '12px', fontFamily: 'monospace' }}>
                      {isEditingThisRow ? (
                        <input type="number" step="0.1" value={editGst} onChange={(e) => setEditGst(e.target.value)} style={{ ...inputStyle, padding: '6px', fontFamily: 'monospace' }} />
                      ) : (
                        <span>{provider.gst}%</span>
                      )}
                    </td>
                    
                    <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: 'bold', color: '#10b981' }}>₹{grossCalculation}</td>
                    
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
                          {provider.contract_start && provider.contract_end ? `${provider.contract_start} - ${provider.contract_end}` : 'N/A'}
                        </span>
                      )}
                    </td>

                    <td style={{ padding: '12px' }}>
                      <span style={{ 
                        backgroundColor: provider.renewal_status === 'Expired' ? '#7f1d1d' : (provider.renewal_status === 'Invalid Date Format' || provider.renewal_status === 'Malformed' ? '#78350f' : '#064e3b'), 
                        color: provider.renewal_status === 'Expired' ? '#fca5a5' : (provider.renewal_status === 'Invalid Date Format' || provider.renewal_status === 'Malformed' ? '#fde68a' : '#a7f3d0'), 
                        padding: '4px 8px', 
                        borderRadius: '12px', 
                        fontSize: '11px', 
                        fontWeight: 'bold' 
                      }}>
                        {provider.renewal_status || 'Active'}
                      </span>
                    </td>

                    <td style={{ padding: '12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {isEditingThisRow ? (
                        <>
                          <button onClick={() => saveEdit(provider.id)} style={{ backgroundColor: '#228b22', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', marginRight: '5px' }}>Save</button>
                          <button onClick={() => setEditingId(null)} style={{ backgroundColor: '#777', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px' }}>Cancel</button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => startEditing(provider)} style={{ backgroundColor: '#ffa500', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', marginRight: '5px' }}>Modify</button>
                          <button onClick={() => handleDelete(provider.id)} style={{ backgroundColor: '#ff3333', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px' }}>Delete</button>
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