'use client';

import { useState } from 'react';

interface LogEntry {
  id: string;
  time: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

export default function TestTools() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const addLog = (type: LogEntry['type'], message: string) => {
    const time = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }) + '.' + String(Date.now() % 1000).padStart(3, '0');
    
    setLogs((prev) => [
      { id: Math.random().toString(), time, type, message },
      ...prev,
    ]);
  };

  const clearLogs = () => setLogs([]);

  // Reset database helper
  const handleResetDB = async () => {
    setLoading(true);
    addLog('info', 'Initiating complete database reset...');
    try {
      const response = await fetch('/api/test-tools/reset-all', { method: 'POST' });
      const data = await response.json();
      if (response.ok) {
        addLog('success', 'Database cleared & re-seeded. All quotas reset to 10. Rotation indexes set to -1.');
      } else {
        addLog('error', `Reset failed: ${data.error}`);
      }
    } catch (err: any) {
      addLog('error', `Reset network error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // 1. Reset provider quota to 10 (simulate single payment webhook)
  const handleSingleWebhook = async () => {
    setLoading(true);
    const eventId = `evt_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    addLog('info', `Simulating payment. Sending webhook with Event ID: ${eventId}`);
    
    try {
      const response = await fetch('/api/webhooks/payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId }),
      });
      const data = await response.json();
      
      if (response.ok) {
        addLog('success', `Webhook response: ${data.message} [Status: ${response.status}]`);
      } else {
        addLog('error', `Webhook failed: ${data.error} [Status: ${response.status}]`);
      }
    } catch (err: any) {
      addLog('error', `Webhook network error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // 2. Call webhook multiple times concurrently (test idempotency)
  const handleConcurrentWebhooks = async () => {
    setLoading(true);
    const eventId = `evt_idemp_${Date.now()}`;
    addLog('info', `Testing Idempotency: Triggering 5 concurrent requests with identical Event ID: ${eventId}`);

    // Fire 5 identical requests concurrently
    const requests = Array.from({ length: 5 }).map((_, idx) =>
      fetch('/api/webhooks/payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId }),
      }).then(async (res) => ({
        index: idx + 1,
        status: res.status,
        data: await res.json(),
      }))
    );

    try {
      const results = await Promise.all(requests);
      results.forEach((res) => {
        const isDup = res.data.duplicate;
        const msg = res.data.message;
        const logType = isDup ? 'warning' : 'success';
        addLog(
          logType,
          `Request #${res.index} Response: [Status ${res.status}] - Duplicate: ${!!isDup} | Msg: ${msg}`
        );
      });
      addLog('info', 'Idempotency test completed. Verify that only ONE request actually updated provider quotas.');
    } catch (err: any) {
      addLog('error', `Concurrent webhook test crashed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // 3. Generate 10 leads instantly (test concurrency)
  const handleConcurrentLeads = async () => {
    setLoading(true);
    addLog('info', 'Testing Concurrency: Generating 10 simultaneous leads (some unique, some duplicates)...');

    // Create 10 leads.
    // 8 leads will be unique phone numbers.
    // 2 leads will be duplicates of the first lead's phone number and service.
    const leadBasePhone = `+199988877${Math.floor(Math.random() * 90) + 10}`; // randomized prefix to allow successive runs
    
    const leadTemplates = [
      { name: 'User A', phone: `${leadBasePhone}01`, city: 'City A', service: 'Service 1', description: 'Request Service 1 (Unique #1)' },
      { name: 'User B', phone: `${leadBasePhone}02`, city: 'City B', service: 'Service 1', description: 'Request Service 1 (Unique #2)' },
      { name: 'User C', phone: `${leadBasePhone}03`, city: 'City C', service: 'Service 1', description: 'Request Service 1 (Unique #3)' },
      
      { name: 'User D', phone: `${leadBasePhone}04`, city: 'City D', service: 'Service 2', description: 'Request Service 2 (Unique #4)' },
      { name: 'User E', phone: `${leadBasePhone}05`, city: 'City E', service: 'Service 2', description: 'Request Service 2 (Unique #5)' },
      
      { name: 'User F', phone: `${leadBasePhone}06`, city: 'City F', service: 'Service 3', description: 'Request Service 3 (Unique #6)' },
      { name: 'User G', phone: `${leadBasePhone}07`, city: 'City G', service: 'Service 3', description: 'Request Service 3 (Unique #7)' },
      { name: 'User H', phone: `${leadBasePhone}08`, city: 'City H', service: 'Service 3', description: 'Request Service 3 (Unique #8)' },
      
      // Duplicate of User A (same phone and service) -> should fail database unique constraint
      { name: 'User I (Dup of A)', phone: `${leadBasePhone}01`, service: 'Service 1', city: 'City I', description: 'DUPLICATE request - should fail!' },
      // Duplicate of User A (same phone and service) -> should fail database unique constraint
      { name: 'User J (Dup of A)', phone: `${leadBasePhone}01`, service: 'Service 1', city: 'City J', description: 'DUPLICATE request - should fail!' },
    ];

    addLog('info', `Firing 10 POST requests to /api/leads concurrently...`);

    const requests = leadTemplates.map((payload, idx) =>
      fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).then(async (res) => ({
        index: idx + 1,
        name: payload.name,
        service: payload.service,
        status: res.status,
        data: await res.json(),
      }))
    );

    try {
      const results = await Promise.all(requests);
      
      // Sort logs by request index to present them clearly
      results.sort((a, b) => a.index - b.index);
      
      results.forEach((res) => {
        if (res.status === 201) {
          const providersList = res.data.lead.assignedProviders.join(', ');
          addLog(
            'success',
            `Lead #${res.index} (${res.name} - ${res.service}): [Status 201] - Assigned Providers: [${providersList}]`
          );
        } else {
          addLog(
            'error',
            `Lead #${res.index} (${res.name} - ${res.service}): [Status ${res.status}] - Error: ${res.data.error}`
          );
        }
      });
      addLog('info', 'Concurrency test completed. Check the Provider Dashboard to verify that allocations are perfectly distributed and quota balances are correct.');
    } catch (err: any) {
      addLog('error', `Concurrency execution crashed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '2.5rem' }}>
        <h1 style={{ fontSize: '2.25rem', marginBottom: '0.25rem' }}>Developer Testing Panel</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Run concurrency simulations, trigger webhooks, reset the database, and verify system compliance.
        </p>
      </div>

      <div className="tools-layout">
        {/* Actions Column */}
        <div className="tools-panel-card">
          <h2 className="tools-title">Simulation Tools</h2>
          
          <div className="btn-grid">
            <button
              onClick={handleSingleWebhook}
              className="btn-primary"
              disabled={loading}
            >
              💳 Reset Quotas (Single Webhook)
            </button>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '-0.5rem', marginBottom: '0.5rem' }}>
              Simulates a single payment gateway confirmation. Resets all provider quotas to 10.
            </p>

            <button
              onClick={handleConcurrentWebhooks}
              className="btn-secondary"
              disabled={loading}
            >
              🔄 Call Webhook 5x (Idempotency Test)
            </button>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '-0.5rem', marginBottom: '0.5rem' }}>
              Triggers 5 concurrent calls with the same Event ID. Verify that only 1 executes, and 4 return duplicate status.
            </p>

            <button
              onClick={handleConcurrentLeads}
              className="btn-secondary"
              disabled={loading}
            >
              🔥 Generate 10 Leads (Concurrency Test)
            </button>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '-0.5rem', marginBottom: '0.5rem' }}>
              Submits 10 leads concurrently (8 unique, 2 duplicates). Stress-tests database locks, round-robin indices, and duplicate rules.
            </p>

            <button
              onClick={handleResetDB}
              className="btn-danger"
              disabled={loading}
            >
              ⚠️ Reset Database Slate
            </button>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '-0.5rem' }}>
              Wipes all leads, webhook records, and locks. Seeds providers and rotation states back to zero.
            </p>
          </div>
        </div>

        {/* Live Logs Column */}
        <div className="console-log-box">
          <div className="console-header">
            <span>TERMINAL OUTPUT LOGGER</span>
            <button
              onClick={clearLogs}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--accent-pink)',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: 600,
              }}
            >
              CLEAR LOGS
            </button>
          </div>
          <div className="console-body">
            {logs.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                &gt; Awaiting developer execution. Choose an action on the left...
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="log-entry">
                  <span className="log-time">[{log.time}]</span>
                  <span className={`log-type-${log.type}`}>
                    {log.type.toUpperCase()}:
                  </span>{' '}
                  <span style={{ color: 'var(--text-primary)' }}>{log.message}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
