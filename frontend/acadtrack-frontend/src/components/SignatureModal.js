import React, { useState } from 'react';
import { PenTool } from 'lucide-react';
import Button from './ui/Button';

// Lightweight in-app "digital signature": the reviewer must type their full
// legal name (matching their account) to confirm an approve/reject action.
// Not a legal e-signature — it's an identity-confirmation + audit trail step.
const SignatureModal = ({ show, actionLabel, expectedName, onConfirm, onCancel }) => {
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');

  if (!show) return null;

  const normalize = (s) => (s || '').trim().toLowerCase();

  const handleConfirm = () => {
    if (normalize(typed) !== normalize(expectedName)) {
      setError(`Please type your full name exactly as "${expectedName}" to confirm.`);
      return;
    }
    onConfirm(typed.trim());
    setTyped('');
    setError('');
  };

  const handleCancel = () => {
    setTyped('');
    setError('');
    onCancel();
  };

  return (
    <div
      onClick={handleCancel}
      style={{
        position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
        background: 'rgba(8, 15, 28, 0.55)', backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center',
        justifyContent: 'center', zIndex: 1100, padding: '20px', boxSizing: 'border-box'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="at-animate-in"
        style={{
          background: 'var(--color-surface)', borderRadius: 'var(--radius-xl)', padding: '28px 30px',
          width: '100%', maxWidth: '400px', boxShadow: 'var(--shadow-lg)',
          border: '1px solid var(--color-border)',
        }}
      >
        <div style={{
          width: 44, height: 44, borderRadius: '50%', marginBottom: '14px',
          background: 'var(--color-primary-soft)', color: 'var(--color-primary)',
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <PenTool size={20} strokeWidth={2} />
        </div>

        <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', marginBottom: '8px' }}>
          Sign &amp; {actionLabel}
        </div>
        <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '16px', lineHeight: '1.5' }}>
          Type your full name below to digitally sign this {actionLabel.toLowerCase()} action.
          This creates a permanent, tamper-evident record of your decision.
        </div>

        <input
          type="text"
          autoFocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={expectedName || 'Your full name'}
          className="at-focusable"
          style={{
            width: '100%', padding: '11px 14px', borderRadius: 'var(--radius-md)',
            border: '1px solid var(--color-border-strong)', fontSize: '14px',
            fontFamily: 'var(--font-body)', boxSizing: 'border-box',
            outline: 'none', marginBottom: '8px', background: 'var(--color-surface-muted)',
            color: 'var(--color-text)',
          }}
        />

        {error && (
          <div style={{ color: 'var(--color-danger)', fontSize: '12px', marginBottom: '10px' }}>{error}</div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <Button variant="cta" fullWidth onClick={handleConfirm}>
            Confirm Signature &amp; {actionLabel}
          </Button>
          <Button variant="ghost" fullWidth onClick={handleCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SignatureModal;
