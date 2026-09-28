import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebase';
import { LogOut } from 'lucide-react';
import Avatar from './Avatar';
import ConfirmModal from '../ConfirmModal';

/**
 * Shared role-aware sidebar for Student / Staff dashboards.
 *
 * items: [{ key, label, icon: LucideIcon, path }]
 * footer: optional node rendered above the divider + logout row (e.g. a
 *         progress widget) — receives no props, just JSX to drop in.
 */
const Sidebar = ({
  user,
  items,
  activeKey,
  footer,
  loginPath = '/login',
  eyebrow = 'MAIN',
}) => {
  const navigate = useNavigate();
  const [modal, setModal] = useState({ show: false });

  const handleLogout = () => {
    setModal({
      show: true,
      title: 'Log out',
      message: 'Are you sure you want to sign out?',
      confirmText: 'Yes, log out',
      onConfirm: async () => {
        setModal({ show: false });
        await signOut(auth);
        navigate(loginPath);
      },
    });
  };

  return (
    <>
      <div
        style={{
          width: '272px',
          minHeight: '100vh',
          background: 'var(--color-bg)',
          borderRight: '1px solid var(--color-border)',
          padding: '24px 18px',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
          position: 'relative',
          zIndex: 100,
        }}
      >
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0 6px', marginBottom: '22px' }}>
          <div style={{
            width: 34, height: 34, borderRadius: '9px', background: 'var(--color-secondary-gradient)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '15px'
          }}>
            A
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '17px', fontWeight: 700, color: 'var(--color-text)' }}>
            AcadTrack
          </div>
        </div>

        {/* User */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          background: 'var(--color-surface-muted)', borderRadius: 'var(--radius-md)',
          padding: '12px', marginBottom: '20px'
        }}>
          <Avatar name={user?.name} size={38} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user ? user.name : 'Loading…'}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.email || ''}
            </div>
          </div>
        </div>

        <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', color: 'var(--color-text-faint)', padding: '0 8px', marginBottom: '6px' }}>
          {eyebrow}
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.key === activeKey;
            return (
              <button
                key={item.key}
                onClick={() => navigate(item.path)}
                className="at-focusable"
                style={{
                  display: 'flex', alignItems: 'center', gap: '11px',
                  padding: '10px 12px', borderRadius: 'var(--radius-md)',
                  background: active ? 'var(--color-nav-active-bg)' : 'transparent',
                  color: active ? 'var(--color-nav-active-fg)' : 'var(--color-text-muted)',
                  boxShadow: active ? 'var(--shadow-sm)' : 'none',
                  fontSize: '14px', fontWeight: 600, fontFamily: 'var(--font-body)',
                  border: 'none', cursor: 'pointer', textAlign: 'left',
                  transition: 'background-color 150ms var(--ease), color 150ms var(--ease)',
                }}
                onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = 'var(--color-surface-muted)'; }}
                onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent'; }}
              >
                {Icon && <Icon size={18} strokeWidth={2} />}
                <span style={{ flex: 1 }}>{item.label}</span>
                {!!item.badge && (
                  <span style={{
                    background: active ? 'var(--color-danger)' : 'var(--color-danger)', color: '#fff',
                    borderRadius: '999px', minWidth: '18px', height: '18px', padding: '0 5px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '11px', fontWeight: 700, flexShrink: 0,
                  }}>{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        {footer}

        <div style={{ marginTop: 'auto', paddingTop: '16px' }}>
          <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: '0 0 14px 0' }} />
          <button
            onClick={handleLogout}
            className="at-focusable"
            style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              fontSize: '14px', fontWeight: 700, color: 'var(--color-text)',
              cursor: 'pointer', background: 'transparent', border: 'none',
              padding: '10px 12px', borderRadius: 'var(--radius-md)', width: '100%',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-danger-soft)'; e.currentTarget.style.color = 'var(--color-danger)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--color-text)'; }}
          >
            <LogOut size={18} strokeWidth={2} />
            Logout
          </button>
        </div>
      </div>

      <ConfirmModal
        show={modal.show}
        type="logout"
        title={modal.title}
        message={modal.message}
        confirmText={modal.confirmText}
        cancelText="Cancel"
        onConfirm={modal.onConfirm}
        onCancel={() => setModal({ show: false })}
      />
    </>
  );
};

export default Sidebar;
