'use client';

import { useState, useEffect } from 'react';

interface AssignedLead {
  _id: string;
  name: string;
  phone: string;
  city: string;
  service: string;
  description: string;
  createdAt: string;
}

interface ProviderData {
  id: number;
  name: string;
  monthlyQuota: number;
  remainingQuota: number;
  leadsReceivedCount: number;
  leads: AssignedLead[];
}

export default function Dashboard() {
  const [providers, setProviders] = useState<ProviderData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async (isFirstLoad = false) => {
    try {
      const response = await fetch('/api/providers');
      if (!response.ok) {
        throw new Error('Failed to fetch dashboard data.');
      }
      const data = await response.json();
      setProviders(data.providers || []);
      setError(null);
    } catch (err: any) {
      console.error(err);
      if (isFirstLoad) {
        setError(err.message || 'An error occurred.');
      }
    } finally {
      if (isFirstLoad) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchDashboardData(true);

    // Setup polling every 2 seconds for real-time updates
    const interval = setInterval(() => {
      fetchDashboardData(false);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 0' }}>
        <div className="live-dot" style={{ display: 'inline-block', marginBottom: '1rem' }}></div>
        <p style={{ color: 'var(--text-secondary)' }}>Loading provider dashboard data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem 0' }}>
        <div className="alert alert-error">
          <strong>Error:</strong> {error}
        </div>
        <button onClick={() => fetchDashboardData(true)} className="btn-primary" style={{ margin: '1rem auto 0' }}>
          Retry Fetch
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h1 style={{ fontSize: '2.25rem', marginBottom: '0.25rem' }}>Provider Lead Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Real-time monitoring of all 8 providers, their quotas, and allocated service enquiries.
          </p>
        </div>
        <div className="live-indicator">
          <span className="live-dot"></span>
          Live Syncing
        </div>
      </div>

      <div className="providers-grid">
        {providers.map((provider) => {
          const isQuotaFull = provider.remainingQuota <= 0;
          return (
            <div
              key={provider.id}
              className={`provider-card ${isQuotaFull ? 'quota-full' : ''}`}
            >
              <div className="provider-card-header">
                <h3 className="provider-name">{provider.name}</h3>
                <span className={`quota-pill ${isQuotaFull ? 'full' : 'available'}`}>
                  {isQuotaFull ? 'Quota Full' : 'Active'}
                </span>
              </div>

              <div className="metrics-row">
                <div className="metric-box">
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>REMAINING</div>
                  <div className={`metric-val ${isQuotaFull ? 'red' : 'green'}`}>
                    {provider.remainingQuota}
                  </div>
                </div>
                <div className="metric-box">
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>RECEIVED</div>
                  <div className="metric-val blue">
                    {provider.leadsReceivedCount}
                  </div>
                </div>
              </div>

              <div className="leads-section-title">
                Assigned Leads ({provider.leads.length})
              </div>

              <div className="assigned-leads-list">
                {provider.leads.length === 0 ? (
                  <div className="lead-empty-text">No leads assigned yet</div>
                ) : (
                  provider.leads.map((lead) => {
                    const serviceClass =
                      lead.service === 'Service 1'
                        ? 's1'
                        : lead.service === 'Service 2'
                        ? 's2'
                        : 's3';

                    return (
                      <div key={lead._id} className="lead-item">
                        <div className="lead-item-header">
                          <span style={{ fontWeight: 600 }}>{lead.name}</span>
                          <span className={`lead-item-service ${serviceClass}`}>
                            {lead.service}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          📞 {lead.phone} | 📍 {lead.city}
                        </div>
                        <div className="lead-item-desc" title={lead.description}>
                          {lead.description}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem', textAlign: 'right' }}>
                          {new Date(lead.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
