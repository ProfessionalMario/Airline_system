import { useState } from 'react';
import AirlinePortal from './components/AirlinePortal';
import FuelerPortal from './components/FuelerPortal';
import TarmacBilling from './components/TarmacBilling';
import ReportLedger from './components/ReportLedger';

export default function App() {
  const [activeTab, setActiveTab] = useState('airlines');
  const [isDarkMode, setIsDarkMode] = useState(true);

  // MASTER SHARED STATE POOLS (Lifting state up)
  const [airlinesList, setAirlinesList] = useState([
    { id: 1, name: 'Air India', code: 'AI', hq: 'New Delhi', gstin: '07AAAAC1234A1Z1' },
    { id: 2, name: 'IndiGo', code: '6E', hq: 'Gurugram', gstin: '06AAAAA5678B2Z2' }
  ]);

  const [providersList, setProvidersList] = useState([
    { id: 101, name: 'Indian Oil (IOCL)', price: 112.50, gst: 18 },
    { id: 102, name: 'Bharat Petroleum (BPCL)', price: 114.20, gst: 18 }
  ]);

  // Master historical billing transaction state
  const [billingLedger, setBillingLedger] = useState([]);

  const theme = {
    isDarkMode,
    background: isDarkMode ? '#0f111a' : '#f0f2f5',
    surface: isDarkMode ? '#161925' : '#ffffff',
    textPrimary: isDarkMode ? '#f8f9fa' : '#1a202c',
    textSecondary: isDarkMode ? '#a0aec0' : '#4a5568',
    accentActive: isDarkMode ? '#1e3a8a' : '#0066cc',
    border: isDarkMode ? '#2d3142' : '#e2e8f0',
    inputBg: isDarkMode ? '#1f2335' : '#ffffff'
  };

  const buttonStyle = (tabName) => ({
    padding: '12px 20px',
    backgroundColor: activeTab === tabName ? theme.accentActive : theme.surface,
    color: activeTab === tabName ? '#ffffff' : theme.textSecondary,
    border: `1px solid ${activeTab === tabName ? '#3b82f6' : theme.border}`,
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '13px',
    transition: 'all 0.2s ease'
  });

  return (
    <div style={{ 
      backgroundColor: theme.background, 
      minHeight: '100vh', 
      padding: '40px 30px', 
      fontFamily: 'system-ui, sans-serif', 
      boxSizing: 'border-box',
      position: 'relative',
      transition: 'background-color 0.3s ease'
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        
        {/* Toggle Switch */}
        <button 
          onClick={() => setIsDarkMode(!isDarkMode)} 
          title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          style={{
            position: 'absolute', top: '25px', right: '30px', width: '40px', height: '40px',
            cursor: 'pointer', backgroundColor: theme.surface, border: `1px solid ${theme.border}`,
            borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px'
          }}
        >
          {isDarkMode ? '☀️' : '🌙'}
        </button>

        <header style={{ marginBottom: '25px' }}>
          <h1 style={{ margin: 0, fontSize: '28px', color: theme.textPrimary, fontWeight: '700' }}>
            Noida & Delhi NCR - Fuel Turnaround Control
          </h1>
          <p style={{ margin: '6px 0 0 0', color: theme.textSecondary, fontSize: '14px' }}>
            Aviation Logistics & Financial Billing Nodes
          </p>
        </header>

        <nav style={{ display: 'flex', gap: '12px', marginBottom: '25px', borderBottom: `2px solid ${theme.border}`, paddingBottom: '15px' }}>
          <button style={buttonStyle('airlines')} onClick={() => setActiveTab('airlines')}>Airlines Registry</button>
          <button style={buttonStyle('fuelers')} onClick={() => setActiveTab('fuelers')}>Fuel Providers</button>
          <button style={buttonStyle('tarmac')} onClick={() => setActiveTab('tarmac')}>Tarmac Billing</button>
          <button style={buttonStyle('reports')} onClick={() => setActiveTab('reports')}>Analytics Ledger</button>
        </nav>

        <main style={{ 
          padding: '25px', border: `1px solid ${theme.border}`, borderRadius: '8px', 
          backgroundColor: theme.surface, boxShadow: isDarkMode ? '0 4px 6px -1px rgba(0,0,0,0.5)' : '0 4px 6px -1px rgba(0,0,0,0.05)'
        }}>
          {/* WE INJECT THE DATA AND HOOKS DOWNSTREAM AS PROPS */}
          {activeTab === 'airlines' && <AirlinePortal theme={theme} airlinesList={airlinesList} setAirlinesList={setAirlinesList} />}
          {activeTab === 'fuelers'  && <FuelerPortal theme={theme} providersList={providersList} setProvidersList={setProvidersList} />}
          {activeTab === 'tarmac'   && <TarmacBilling theme={theme} airlinesList={airlinesList} providersList={providersList} billingLedger={billingLedger} setBillingLedger={setBillingLedger} />}
          {activeTab === 'reports'  && <ReportLedger theme={theme} billingLedger={billingLedger} />}
        </main>
      </div>
    </div>
  );
}