import { useState } from 'react';

export default function TarmacBilling({ theme, airlinesList, providersList, billingLedger, setBillingLedger }) {
  const currentTheme = theme || {
    isDarkMode: true,
    surface: '#161925',
    textPrimary: '#f8f9fa',
    textSecondary: '#a0aec0',
    border: '#2d3142',
    inputBg: '#1f2335'
  };

  const [selectedAirlineId, setSelectedAirlineId] = useState('');
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [fuelVolume, setFuelVolume] = useState('');

  const activeAirline = airlinesList.find(a => a.id === Number(selectedAirlineId));
  const activeProvider = providersList.find(p => p.id === Number(selectedProviderId));

  const baseRate = activeProvider ? activeProvider.price : 0;
  const gstRate = activeProvider ? activeProvider.gst : 0;
  
  // HARDENED LIVE PREVIEW MATH
  // This completely neutralizing negative or corrupted keyboard inputs on render
  const parsedVolume = parseFloat(fuelVolume);
  const safeVolume = isNaN(parsedVolume) || parsedVolume < 0 ? 0 : parsedVolume;

  const totalBaseCost = baseRate * safeVolume;
  const totalTaxAmount = totalBaseCost * (gstRate / 100);
  const grossInvoiceTotal = totalBaseCost + totalTaxAmount;

  const handleCreateInvoice = (e) => {
    e.preventDefault();

    if (!selectedAirlineId || !selectedProviderId || !fuelVolume) {
      alert('Operational Error: You must specify the Carrier, Fuel Supplier, and Liters Pumped.');
      return;
    }

    const liters = parseFloat(fuelVolume);
    if (isNaN(liters) || liters <= 0) {
      alert('Validation Error: Fuel volume must be a valid number greater than 0 Liters.');
      return;
    }
    if (liters > 500000) {
      alert('Safety Limit Warning: Single aircraft fuel load cannot exceed 500,000 Liters.');
      return;
    }

    const uniqueSerialId = `TXN-${activeAirline.code}-${billingLedger.length + 1}`;
    const currentSnapshot = new Date();
    const cleanTimeString = currentSnapshot.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const newInvoice = {
      id: uniqueSerialId,
      timestamp: cleanTimeString,
      airlineName: activeAirline.name,
      airlineIata: activeAirline.code,
      providerName: activeProvider.name,
      volume: liters,
      ratePerLiter: baseRate,
      gstApplied: gstRate,
      grossTotal: grossInvoiceTotal
    };

    setBillingLedger([newInvoice, ...billingLedger]);
    setFuelVolume('');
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
        <h2 style={{ margin: '0 0 5px 0', color: currentTheme.textPrimary }}>Tarmac Refueling & Billing Node</h2>
        <p style={{ margin: 0, color: currentTheme.textSecondary, fontSize: '14px' }}>Real-time flight-line fueling tracking, multi-party tax compliance, and immediate invoicing outputs.</p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '30px' }}>
        
        {/* INVOICE ENTRY PANEL */}
        <form onSubmit={handleCreateInvoice} style={{ flex: '1 1 380px', backgroundColor: currentTheme.surface, padding: '20px', border: `1px solid ${currentTheme.border}`, borderRadius: '8px' }}>
          <h3 style={{ marginTop: 0, color: currentTheme.textPrimary }}>Log Tarmac Dispatch</h3>
          
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: currentTheme.textSecondary }}>Target Airline Carrier</label>
            <select value={selectedAirlineId} onChange={(e) => setSelectedAirlineId(e.target.value)} style={inputStyle}>
              <option value="">-- Select Registered Carrier --</option>
              {airlinesList.map(airline => (
                <option key={airline.id} value={airline.id}>{airline.name} ({airline.code})</option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: currentTheme.textSecondary }}>Fuel Provider Node</label>
            <select value={selectedProviderId} onChange={(e) => setSelectedProviderId(e.target.value)} style={inputStyle}>
              <option value="">-- Select Active Supplier --</option>
              {providersList.map(p => (
                <option key={p.id} value={p.id}>{p.name} (₹{p.price.toFixed(2)}/L)</option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: currentTheme.textSecondary }}>Total Volume Dispatched (Liters)</label>
            <input 
              type="number" 
              placeholder="e.g. 15000" 
              value={fuelVolume} 
              min="0"
              onChange={(e) => setFuelVolume(e.target.value)} 
              style={inputStyle} 
            />
          </div>

          {/* SECURED LIVE BILLING BREAKDOWN BOX */}
          <div style={{ backgroundColor: currentTheme.isDarkMode ? '#1f2335' : '#f7fafc', padding: '15px', borderRadius: '8px', marginBottom: '20px', border: `1px solid ${currentTheme.border}` }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: currentTheme.textSecondary }}>Live Invoice Calculation Preview</h4>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px', color: currentTheme.textPrimary }}>
              <span>Base Rate:</span>
              <span style={{ fontFamily: 'monospace' }}>₹{baseRate.toFixed(2)} / Liter</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px', color: currentTheme.textPrimary }}>
              <span>Tax Rate Profile:</span>
              <span style={{ fontFamily: 'monospace' }}>{gstRate}% GST</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', paddingTop: '10px', borderTop: `1px dashed ${currentTheme.border}`, fontWeight: 'bold', color: '#10b981' }}>
              <span>Gross Invoice Due:</span>
              <span style={{ fontFamily: 'monospace', fontSize: '15px' }}>₹{grossInvoiceTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>

          <button type="submit" style={{ width: '100%', padding: '12px', backgroundColor: '#10b981', color: 'white', border: 'none', fontWeight: 'bold', borderRadius: '8px', cursor: 'pointer', fontSize: '14px' }}>
            Authorize & Print Invoice
          </button>
        </form>

        {/* IMMEDIATE DISPATCH ACTIVITY TRACKER */}
        <div style={{ flex: '1 1 600px', overflowX: 'auto' }}>
          <h3 style={{ marginTop: 0, color: currentTheme.textPrimary }}>Shift Turnaround Invoices</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '650px' }}>
            <thead>
              <tr style={{ borderBottom: `2px solid ${currentTheme.border}`, color: currentTheme.textSecondary }}>
                <th style={{ padding: '12px', fontSize: '13px' }}>ID Token</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Timestamp</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Carrier</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Volume (L)</th>
                <th style={{ padding: '12px', fontSize: '13px', textAlign: 'right' }}>Invoice Gross</th>
              </tr>
            </thead>
            <tbody>
              {billingLedger.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ padding: '30px', textAlign: 'center', color: currentTheme.textSecondary, fontSize: '14px' }}>No fueling events authorized during this station shift.</td>
                </tr>
              ) : (
                billingLedger.map((txn) => (
                  <tr key={txn.id} style={{ borderBottom: `1px solid ${currentTheme.border}`, color: currentTheme.textPrimary }}>
                    <td style={{ padding: '12px', fontFamily: 'monospace', fontSize: '12px', color: currentTheme.textSecondary }}>{txn.id}</td>
                    <td style={{ padding: '12px', fontSize: '12px', color: currentTheme.textSecondary }}>{txn.timestamp}</td>
                    <td style={{ padding: '12px', fontWeight: '600' }}><span style={{ color: '#3b82f6', marginRight: '6px' }}>{txn.airlineIata}</span> {txn.airlineName}</td>
                    <td style={{ padding: '12px', fontFamily: 'monospace' }}>{txn.volume.toLocaleString('en-IN')}</td>
                    <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: 'bold', textAlign: 'right', color: '#10b981' }}>₹{txn.grossTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}