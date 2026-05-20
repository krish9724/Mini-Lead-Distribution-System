'use client';

import { useState } from 'react';

export default function RequestService() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    city: '',
    service: 'Service 1',
    description: '',
  });

  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: 'success' | 'error' | null;
    message: string;
    assignedProviders?: number[];
  }>({ type: null, message: '' });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: null, message: '' });

    // Client-side phone verification (ensure it is not empty)
    if (!formData.phone.trim()) {
      setStatus({ type: 'error', message: 'Phone number is required.' });
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        setStatus({
          type: 'error',
          message: data.error || 'Failed to submit service request.',
        });
      } else {
        setStatus({
          type: 'success',
          message: 'Enquiry submitted successfully! Lead was processed and assigned.',
          assignedProviders: data.lead.assignedProviders,
        });
        // Reset form
        setFormData({
          name: '',
          phone: '',
          city: '',
          service: 'Service 1',
          description: '',
        });
      }
    } catch (err: any) {
      setStatus({
        type: 'error',
        message: err.message || 'A network error occurred. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <h1 style={{ fontSize: '2.25rem', marginBottom: '0.5rem' }}>Submit Service Enquiry</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Fill in the details below to request a service. The engine will assign your request to exactly 3 service providers.
        </p>
      </div>

      <div className="form-container">
        {status.type === 'success' && (
          <div className="alert alert-success">
            <div>
              <strong>✓ Success:</strong> {status.message}
              {status.assignedProviders && status.assignedProviders.length > 0 && (
                <div style={{ marginTop: '0.5rem', fontWeight: 600 }}>
                  Assigned Provider IDs: {status.assignedProviders.join(', ')}
                </div>
              )}
            </div>
          </div>
        )}

        {status.type === 'error' && (
          <div className="alert alert-error">
            <div>
              <strong>✗ Error:</strong> {status.message}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="name">
              Full Name
            </label>
            <input
              type="text"
              id="name"
              name="name"
              className="form-input"
              value={formData.name}
              onChange={handleChange}
              placeholder="John Doe"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="phone">
              Phone Number
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              className="form-input"
              value={formData.phone}
              onChange={handleChange}
              placeholder="e.g. +1234567890"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="city">
              City
            </label>
            <input
              type="text"
              id="city"
              name="city"
              className="form-input"
              value={formData.city}
              onChange={handleChange}
              placeholder="New York"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="service">
              Service Type
            </label>
            <select
              id="service"
              name="service"
              className="form-select"
              value={formData.service}
              onChange={handleChange}
              disabled={loading}
            >
              <option value="Service 1">Service 1</option>
              <option value="Service 2">Service 2</option>
              <option value="Service 3">Service 3</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="description">
              Requirement Description
            </label>
            <textarea
              id="description"
              name="description"
              className="form-textarea"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe your requirements here..."
              required
              disabled={loading}
            />
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
            {loading ? 'Processing Lead...' : 'Submit Request'}
          </button>
        </form>
      </div>
    </div>
  );
}
