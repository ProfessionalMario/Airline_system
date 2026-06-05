import { useState } from 'react';

export default function ReportLedger({ theme, billingLedger }) {
  const currentTheme = theme || {
    isDarkMode: true,
    surface: '#161925',
    textPrimary: '#f8f9fa',
    textSecondary: '#a0aec0',
    border: '#2d3142',
    inputBg: '#1f2335'
  };

  // 1. TIME HORIZON FILTER STATE
  const [timeFilter, setTimeFilter] = useState('SHIFT'); // Options: SHIFT (Live), DAILY, MONTHLY

  // 2. CLIENT-SIDE INVOICE DOWNLOAD GENERATOR
  const downloadInvoiceClientSide = (txn) => {
    // Construct a beautiful corporate layout string directly in browser memory
    const invoiceContent = `
============================================================
           NOIDA & DELHI NCR FUEL TURNAROUND CONTROL        
                  OFFICIAL COMMERCIAL INVOICE               
============================================================
Transaction Token : ${txn.id}
Timestamp Generated: ${txn.timestamp}
Station Location  : Indira Gandhi International Airport (DEL)
------------------------------------------------------------
CLIENT CARRIER INFORMATION:
  Airline Entity  : ${txn.airlineName}
  IATA Designator : ${txn.airlineIata}

LOGISTICS LOG CONTROL:
  Fuel Provider   : ${txn.providerName}
  Uplift Volume   : ${txn.volume.toLocaleString('en-IN')} Liters
  Base Rate / Ltr : INR ${txn.ratePerLiter.toFixed(2)}
  Applied GST Slabs: ${txn.gstApplied}%
------------------------------------------------------------
FINANCIAL AUDIT SUMMARY:
  Pre-Tax Cost   : INR ${(txn.volume * txn.ratePerLiter).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
  Tax Component   : INR ${(txn.volume * txn.ratePerLiter * (txn.gstApplied / 100)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
  
  GROSS DUE TOTAL : INR ${txn.grossTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
------------------------------------------------------------
Status: TRANSACTION SETTLED & VERIFIED IN SYSTEM LOGS
============================================================
    `;

    // Convert string data into an downloadable file blob element
    const fileBlob = new Blob([invoiceContent], { type: 'text/plain' });
    const downloadLink = document.createElement('a');
    downloadLink.href = URL.createObjectURL(fileBlob);
    downloadLink.download = `Invoice_${txn.id}.txt`;
    
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

  // Mock calculation variants depending on filter adjustments for preview purposes
  const getFilteredData = () => {
    if (timeFilter === 'SHIFT') return billingLedger;
    // For prototyping display: daily/monthly would match database aggregate records
    return billingLedger; 
  };

  const activeRecords = getFilteredData();
  const totalRefuelings = activeRecords.length;
  const totalVolumePumped = activeRecords.reduce((sum, item) => sum + item.volume, 0);
  const totalRevenueGenerated = activeRecords.reduce((sum, item) => sum + item.grossTotal, 0);
  
  const totalTaxCollected = activeRecords.reduce((sum, item) => {
    const baseCost = item.volume * item.ratePerLiter;
    return sum + (baseCost * (item.gstApplied / 100));
  }, 0);

  const filterButtonStyle = (mode) => ({
    padding: '8px 16px',
    backgroundColor: timeFilter === mode ? currentTheme.accentActive || '#0066cc' : currentTheme.inputBg,
    color: timeFilter === mode ? '#ffffff' : currentTheme.textSecondary,
    border: `1px solid ${currentTheme.border}`,
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '12px',
    transition: 'all 0.2s ease'
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* HEADER WITH INTEGRATED FILTER SYSTEM */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h2 style={{ margin: '0 0 5px 0', color: currentTheme.textPrimary }}>Station Analytics Dashboard</h2>
          <p style={{ margin: 0, color: currentTheme.textSecondary, fontSize: '14px' }}>Aggregated audit outputs and tax compliance verification ledgers.</p>
        </div>
        
        {/* FILTERS TOOLBAR ROW */}
        <div style={{ display: 'flex', gap: '8px', backgroundColor: currentTheme.surface, padding: '4px', borderRadius: '8px', border: `1px solid ${currentTheme.border}` }}>
          <button style={filterButtonStyle('SHIFT')} onClick={() => setTimeFilter('SHIFT')}>Current Shift</button>
          <button style={filterButtonStyle('DAILY')} onClick={() => setTimeFilter('DAILY')}>Daily Statement</button>
          <button style={filterButtonStyle('MONTHLY')} onClick={() => setTimeFilter('MONTHLY')}>Monthly Report</button>
        </div>
      </div>

      {/* METRICS METRIC GRID */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
        <div style={{ flex: '1 1 220px', backgroundColor: currentTheme.inputBg, border: `1px solid ${currentTheme.border}`, borderRadius: '8px', padding: '20px' }}>
          <p style={{ margin: '0 0 8px 0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: currentTheme.textSecondary, fontWeight: '600' }}>Dispatches Logged ({timeFilter})</p>
          <h4 style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: currentTheme.textPrimary }}>{totalRefuelings} Flights</h4>
        </div>
        
        <div style={{ flex: '1 1 220px', backgroundColor: currentTheme.inputBg, border: `1px solid ${currentTheme.border}`, borderRadius: '8px', padding: '20px' }}>
          <p style={{ margin: '0 0 8px 0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: currentTheme.textSecondary, fontWeight: '600' }}>Volume Uplifted</p>
          <h4 style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: currentTheme.textPrimary }}>{totalVolumePumped.toLocaleString('en-IN')} Ltrs</h4>
        </div>

        <div style={{ flex: '1 1 220px', backgroundColor: currentTheme.inputBg, border: `1px solid ${currentTheme.border}`, borderRadius: '8px', padding: '20px' }}>
          <p style={{ margin: '0 0 8px 0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: currentTheme.textSecondary, fontWeight: '600' }}>Statutory Tax Pool</p>
          <h4 style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: '#3b82f6' }}>₹{totalTaxCollected.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h4>
        </div>

        <div style={{ flex: '1 1 220px', backgroundColor: currentTheme.inputBg, border: `1px solid ${currentTheme.border}`, borderRadius: '8px', padding: '20px' }}>
          <p style={{ margin: '0 0 8px 0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: currentTheme.textSecondary, fontWeight: '600' }}>Gross Turnover</p>
          <h4 style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: '#10b981' }}>₹{totalRevenueGenerated.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h4>
        </div>
      </div>

      {/* HISTORICAL LOG TABLE WITH DOWNLOAD BUTTON */}
      <div>
        <h3 style={{ marginTop: 0, color: currentTheme.textPrimary, fontSize: '18px', marginBottom: '15px' }}>Historical Audit Trail</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '750px' }}>
            <thead>
              <tr style={{ borderBottom: `2px solid ${currentTheme.border}`, color: currentTheme.textSecondary }}>
                <th style={{ padding: '12px', fontSize: '13px' }}>Transaction ID</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Carrier Element</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Logistics Provider</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Uplift Quantity</th>
                <th style={{ padding: '12px', fontSize: '13px' }}>Settled Gross</th>
                <th style={{ padding: '12px', fontSize: '13px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {activeRecords.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '40px', textAlign: 'center', color: currentTheme.textSecondary, fontSize: '14px' }}>
                    No audit trails generated under the selected temporal range.
                  </td>
                </tr>
              ) : (
                activeRecords.map((txn) => (
                  <tr key={txn.id} style={{ borderBottom: `1px solid ${currentTheme.border}`, color: currentTheme.textPrimary }}>
                    <td style={{ padding: '12px', fontFamily: 'monospace', fontSize: '13px' }}>{txn.id}</td>
                    <td style={{ padding: '12px' }}><span style={{ color: '#3b82f6', fontWeight: 'bold' }}>{txn.airlineIata}</span> — {txn.airlineName}</td>
                    <td style={{ padding: '12px' }}>{txn.providerName}</td>
                    <td style={{ padding: '12px', fontFamily: 'monospace' }}>{txn.volume.toLocaleString('en-IN')} Ltrs</td>
                    <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: 'bold', color: '#10b981' }}>
                      ₹{txn.grossTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <button 
                        onClick={() => downloadInvoiceClientSide(txn)}
                        style={{ 
                          backgroundColor: '#1f2335', color: '#f8f9fa', border: `1px solid ${currentTheme.border}`, 
                          padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold'
                        }}
                      >
                        📥 Download Invoice
                      </button>
                    </td>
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