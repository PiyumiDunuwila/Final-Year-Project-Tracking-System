import React from 'react';
import { AlertTriangle } from 'lucide-react';
import Button from './ui/Button';

const ConfirmModal = ({
  show,
  type,
  title,
  message,
  confirmText,
  cancelText,
  onConfirm,
  onCancel
}) => {
  if (!show) return null;

  const destructive = type === 'delete' || type === 'permanent';

  return (
    <div
      onClick={onCancel}
      style={{
        position: 'fixed', top: 0, left: 0,
        width: '100%', height: '100%',
        background: 'rgba(8, 15, 28, 0.55)',
        backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center',
        justifyContent: 'center', zIndex: 1000,
        padding: '20px', boxSizing: 'border-box'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="at-animate-in"
        style={{
          background: 'var(--color-surface)', borderRadius: 'var(--radius-xl)',
          padding: '28px 30px', width: '100%',
          maxWidth: '380px', textAlign: 'center',
          boxShadow: 'var(--shadow-lg)',
          border: '1px solid var(--color-border)',
        }}
      >
        {destructive && (
          <div style={{
            width: 44, height: 44, borderRadius: '50%', margin: '0 auto 14px',
            background: 'var(--color-danger-soft)', color: 'var(--color-danger)',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <AlertTriangle size={22} strokeWidth={2} />
          </div>
        )}

        <div style={{
          fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-heading)',
          color: 'var(--color-text)', marginBottom: '10px'
        }}>{title}</div>

        <div style={{
          fontSize: '14px', color: 'var(--color-text-muted)',
          marginBottom: '22px', lineHeight: '1.55'
        }}>{message}</div>

        {type === 'permanent' && (
          <div style={{
            background: 'var(--color-danger-soft)', border: '1px solid rgba(220,38,38,0.25)',
            borderRadius: 'var(--radius-md)', padding: '10px 14px',
            fontSize: '13px', color: 'var(--color-danger)',
            marginBottom: '20px', textAlign: 'left', lineHeight: 1.5
          }}>
            This account will be permanently deleted and cannot be recovered.
            All data including submissions, marks, and project records will be lost.
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <Button
            variant={destructive ? 'danger' : 'cta'}
            fullWidth
            onClick={onConfirm}
          >
            {confirmText || 'Confirm'}
          </Button>
          <Button variant="ghost" fullWidth onClick={onCancel}>
            {cancelText || 'Cancel'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
