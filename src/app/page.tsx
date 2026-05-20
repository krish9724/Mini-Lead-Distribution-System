import Link from 'next/link';

export default function Home() {
  return (
    <div>
      <section className="welcome-section">
        <h1 className="welcome-title">Lead Distribution Engine</h1>
        <p className="welcome-desc">
          A high-reliability Full Stack assignment simulating a real-time service enquiry and provider allocation platform like Prowider.
        </p>
      </section>

      <div className="hub-grid">
        {/* Card 1: Request Service Form */}
        <div className="hub-card">
          <div className="hub-card-icon">📝</div>
          <h2 className="hub-card-title">Customer Request Form</h2>
          <p className="hub-card-desc">
            Submit a service request as a customer. The system automatically processes duplicate checks (phone + service type unique constraint) and distributes leads to exactly 3 eligible providers based on business allocation rules.
          </p>
          <Link href="/request-service" className="btn-primary">
            Open Form →
          </Link>
        </div>

        {/* Card 2: Provider Dashboard */}
        <div className="hub-card">
          <div className="hub-card-icon">📊</div>
          <h2 className="hub-card-title">Provider Dashboard</h2>
          <p className="hub-card-desc">
            Monitor all 8 service providers in real-time. View remaining monthly quotas, total received lead counters, and detailed lists of assigned leads. Dashboard features auto-updates without requiring page refreshes.
          </p>
          <Link href="/dashboard" className="btn-primary">
            Open Dashboard →
          </Link>
        </div>

        {/* Card 3: Test Tools & Webhook Panel */}
        <div className="hub-card">
          <div className="hub-card-icon">⚡</div>
          <h2 className="hub-card-title">Testing & Webhooks</h2>
          <p className="hub-card-desc">
            Simulate a payment gateway webhook with transaction IDs to verify idempotency. Generate 10 concurrent lead submissions instantly to stress-test locking mechanism and ensure database consistency.
          </p>
          <Link href="/test-tools" className="btn-primary">
            Open Test Panel →
          </Link>
        </div>
      </div>
    </div>
  );
}
