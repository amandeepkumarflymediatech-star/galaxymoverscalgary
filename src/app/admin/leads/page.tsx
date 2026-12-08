'use client';

import { useCallback, useEffect, useState } from 'react';
import Pagination from '@/components/admin/Pagination';
import { useAdminContext } from '@/components/admin/AdminShell';

interface SubmissionItem {
  id: number;
  source_route: string | null;
  form_type: string;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string | null;
  move_type: string | null;
  home_size: string | null;
  pickup_location: string | null;
  delivery_location: string | null;
  move_date: string | null;
  message: string | null;
  status: string;
  created_at: string;
}

export default function AdminLeadsPage() {
  const { session } = useAdminContext();
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const loadLeads = useCallback(async () => {
    const res = await fetch('/api/admin/submissions/');
    if (res.ok) {
      const data = (await res.json()) as { submissions: SubmissionItem[] };
      setSubmissions(data.submissions || []);
    }
  }, []);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const updateStatus = async (id: number, status: string) => {
    const res = await fetch('/api/admin/submissions/', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
    }
  };

  const deleteLead = async (id: number) => {
    if (!confirm('Delete this submission?')) return;
    const res = await fetch(`/api/admin/submissions/?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      setSubmissions((prev) => prev.filter((s) => s.id !== id));
    }
  };

  const filtered = submissions.filter((s) => {
    if (statusFilter !== 'all' && s.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.pickup_location || '').toLowerCase().includes(q) ||
        (s.delivery_location || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="adm-card" style={{ marginBottom: 0 }}>
      <div className="adm-card__header">
        <h2>Quote &amp; Contact Leads ({filtered.length})</h2>
        <div className="adm-actions">
          <select
            className="adm-select"
            style={{ width: 150 }}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="quoted">Quoted</option>
            <option value="archived">Archived</option>
          </select>
          <input
            className="adm-input"
            style={{ width: 210 }}
            placeholder="Search leads..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <button className="adm-btn adm-btn--ghost adm-btn--sm" onClick={loadLeads}>
            Refresh
          </button>
        </div>
      </div>

      {!session.mysqlConfigured ? (
        <div className="adm-alert adm-alert--warn">
          MySQL is not configured yet. Add MySQL settings in <code>.env.local</code> and run{' '}
          <code>npm run db:seed</code> to store and manage leads in MySQL.
        </div>
      ) : filtered.length === 0 ? (
        <p style={{ color: '#64748b' }}>No submissions found.</p>
      ) : (
        <>
          <div className="adm-table-wrap">
            <table className="adm-table adm-table--responsive">
              <thead>
                <tr>
                  <th style={{ width: '16%' }}>Date</th>
                  <th style={{ width: '22%' }}>Contact</th>
                  <th style={{ width: '22%' }}>Move / Route</th>
                  <th style={{ width: '20%' }}>Details</th>
                  <th style={{ width: '12%' }}>Status</th>
                  <th style={{ width: '8%' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((sub) => (
                  <tr key={sub.id}>
                    <td data-label="Date">{new Date(sub.created_at).toLocaleString()}</td>
                    <td data-label="Contact">
                      <strong>{sub.name}</strong>
                      {sub.email && <div className="adm-truncate">{sub.email}</div>}
                      {sub.phone && <div>{sub.phone}</div>}
                    </td>
                    <td data-label="Move / Route">
                      <code className="adm-truncate">{sub.source_route || '/'}</code>
                      {sub.pickup_location && (
                        <div>
                          {sub.pickup_location} → {sub.delivery_location}
                        </div>
                      )}
                      {sub.move_date && <small>Date: {sub.move_date}</small>}
                    </td>
                    <td data-label="Details">
                      <span className="adm-truncate" title={sub.message || sub.subject || ''}>
                        {sub.message || sub.subject || '—'}
                      </span>
                    </td>
                    <td data-label="Status">
                      <select
                        className="adm-select adm-select--compact"
                        value={sub.status}
                        onChange={(e) => updateStatus(sub.id, e.target.value)}
                      >
                        <option value="new">new</option>
                        <option value="contacted">contacted</option>
                        <option value="quoted">quoted</option>
                        <option value="archived">archived</option>
                      </select>
                    </td>
                    <td data-label="Action">
                      <button
                        className="adm-btn adm-btn--danger adm-btn--sm"
                        onClick={() => deleteLead(sub.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={page}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            pageSizeOptions={[5, 8, 12, 20]}
          />
        </>
      )}
    </div>
  );
}
