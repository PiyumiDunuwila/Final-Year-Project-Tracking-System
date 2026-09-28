import React, { useState, useEffect } from 'react';
import { X, GitCompare } from 'lucide-react';
import API from '../api';
import DiffViewer from './DiffViewer';
import Badge from './ui/Badge';
import Button from './ui/Button';

const formatDate = (ts) => {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString();
};

const VersionHistoryModal = ({ show, submissionId, onClose }) => {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState([]);
  const [diffChunks, setDiffChunks] = useState(null);
  const [diffLoading, setDiffLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!show || !submissionId) return;
    setLoading(true);
    setDiffChunks(null);
    setSelected([]);
    setError('');
    API.get(`/projects/${submissionId}/versions`)
      .then(res => setVersions(res.data))
      .catch(err => setError(err.response?.data?.error || 'Failed to load version history.'))
      .finally(() => setLoading(false));
  }, [show, submissionId]);

  if (!show) return null;

  const toggleSelect = (id) => {
    setSelected(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleCompare = async () => {
    if (selected.length !== 2) return;
    setDiffLoading(true);
    setError('');
    try {
      const [v1, v2] = versions.find(v => v.id === selected[0]).versionNumber <
        versions.find(v => v.id === selected[1]).versionNumber
        ? selected : [selected[1], selected[0]];
      const res = await API.get(`/projects/${submissionId}/versions/${v1}/diff/${v2}`);
      setDiffChunks(res.data.chunks);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to compute diff.');
    }
    setDiffLoading(false);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
        background: 'rgba(8, 15, 28, 0.55)', backdropFilter: 'blur(2px)', display: 'flex', alignItems: 'center',
        justifyContent: 'center', zIndex: 1000, padding: '20px', boxSizing: 'border-box'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="at-animate-in"
        style={{
          background: 'var(--color-surface)', borderRadius: 'var(--radius-xl)', padding: '26px 28px',
          width: '100%', maxWidth: '580px', maxHeight: '85vh', overflowY: 'auto',
          boxShadow: 'var(--shadow-lg)', border: '1px solid var(--color-border)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)' }}>Version History</div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="at-focusable"
            style={{ cursor: 'pointer', color: 'var(--color-text-muted)', background: 'none', border: 'none', padding: '4px', display: 'flex', borderRadius: 'var(--radius-sm)' }}
          >
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>Loading…</div>
        ) : versions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>No versions yet.</div>
        ) : (
          <>
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '10px' }}>
              Select two versions to compare their text.
            </div>
            {versions.map(v => (
              <div key={v.id} style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '10px 12px', borderRadius: 'var(--radius-md)',
                background: selected.includes(v.id) ? 'var(--color-accent-soft)' : 'var(--color-surface-muted)',
                border: `1px solid ${selected.includes(v.id) ? 'var(--color-accent)' : 'var(--color-border)'}`,
                marginBottom: '8px', cursor: 'pointer'
              }} onClick={() => toggleSelect(v.id)}>
                <input type="checkbox" checked={selected.includes(v.id)} readOnly />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text)' }}>
                    Version {v.versionNumber} — {v.fileName}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                    Submitted {formatDate(v.submittedAt)}
                    {v.reviewedAt && ` • Reviewed ${formatDate(v.reviewedAt)}`}
                  </div>
                  {v.comment && (
                    <div style={{ fontSize: '12px', color: 'var(--color-text)', marginTop: '4px' }}>
                      <strong>Comment:</strong> {v.comment}
                    </div>
                  )}
                  {v.rejectionReason && (
                    <div style={{ fontSize: '12px', color: 'var(--color-danger)', marginTop: '2px' }}>
                      Reason: {v.rejectionReason}
                    </div>
                  )}
                </div>
                <Badge status={v.status} solid />
              </div>
            ))}

            <Button
              variant="cta" size="sm" icon={GitCompare}
              onClick={handleCompare}
              disabled={selected.length !== 2}
              loading={diffLoading}
              style={{ marginTop: '10px' }}
            >
              Compare selected versions
            </Button>

            {error && <div style={{ color: 'var(--color-danger)', fontSize: '13px', marginTop: '10px' }}>{error}</div>}

            {diffChunks && (
              <div style={{ marginTop: '16px' }}>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text)', marginBottom: '8px' }}>Diff</div>
                <DiffViewer chunks={diffChunks} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default VersionHistoryModal;
