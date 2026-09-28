import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import {
  LayoutDashboard, GraduationCap, Users, ShieldCheck, BarChart3,
  AlertCircle, Settings, Trash2, LogOut,
} from 'lucide-react';
import ConfirmModal from './ConfirmModal';
import Avatar from './ui/Avatar';

const MAIN_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/admin/dashboard' },
  { key: 'students', label: 'Students', icon: GraduationCap, path: '/admin/students' },
  { key: 'staff', label: 'Academic Staff', icon: Users, path: '/admin/staff' },
  { key: 'ipa', label: 'IPA', icon: ShieldCheck, path: '/admin/ipa' },
  { key: 'analytics', label: 'Analytics', icon: BarChart3, path: '/admin/analytics' },
];

const SYSTEM_ITEMS = [
  { key: 'error-logs', label: 'Error logs', icon: AlertCircle, path: '/admin/error-logs', flagged: true },
  { key: 'settings', label: 'Settings', icon: Settings, path: '/admin/settings' },
  { key: 'trash', label: 'Trash bin', icon: Trash2, path: '/admin/trash' },
];

const AdminSidebar = ({ activePage }) => {
  const navigate = useNavigate();
  const [modal, setModal] = useState({ show: false });

  const handleLogout = () => {
    setModal({
      show: true, type: 'logout', title: 'Log out',
      message: 'Are you sure you want to sign out?',
      confirmText: 'Yes, log out',
      onConfirm: async () => {
        setModal({ show: false });
        await signOut(auth);
        navigate('/admin/login');
      }
    });
  };

  const renderItem = (item) => {
    const Icon = item.icon;
    const active = activePage === item.key;
    return (
      <button
        key={item.key}
        onClick={() => navigate(item.path)}
        className="at-focusable"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: '11px', padding: '10px 12px', borderRadius: 'var(--radius-md)',
          background: active ? 'var(--color-nav-active-bg)' : 'transparent',
          color: active ? 'var(--color-nav-active-fg)' : 'var(--color-text-muted)',
          boxShadow: active ? 'var(--shadow-sm)' : 'none',
          fontSize: '14px', fontWeight: 600, fontFamily: 'var(--font-body)',
          border: 'none', cursor: 'pointer', textAlign: 'left', width: '100%',
          transition: 'background-color 150ms var(--ease), color 150ms var(--ease)',
        }}
        onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = 'var(--color-surface-muted)'; }}
        onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent'; }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
          {Icon && <Icon size={18} strokeWidth={2} />}
          {item.label}
        </span>
        {item.flagged && (
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--color-danger)', flexShrink: 0 }} />
        )}
      </button>
    );
  };

  return (
    <>
      <div style={{
        width: '272px', minHeight: '100vh',
        background: 'var(--color-bg)',
        borderRight: '1px solid var(--color-border)',
        padding: '24px 18px', display: 'flex', flexDirection: 'column',
        flexShrink: 0, position: 'relative', zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0 6px', marginBottom: '20px' }}>
          <div style={{
            width: 34, height: 34, borderRadius: '9px', background: 'var(--color-secondary-gradient)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '15px'
          }}>
            A
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, color: 'var(--color-text)' }}>Admin Panel</div>
            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>KDU Project System</div>
          </div>
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          background: 'var(--color-surface-muted)', borderRadius: 'var(--radius-md)',
          padding: '10px 12px', marginBottom: '18px'
        }}>
          <Avatar name="Admin" size={32} />
          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text)' }}>Administrator</div>
        </div>

        <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', color: 'var(--color-text-faint)', padding: '0 8px', marginBottom: '6px' }}>MAIN</div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginBottom: '18px' }}>
          {MAIN_ITEMS.map(renderItem)}
        </nav>

        <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', color: 'var(--color-text-faint)', padding: '0 8px', marginBottom: '6px' }}>SYSTEM</div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {SYSTEM_ITEMS.map(renderItem)}
        </nav>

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

      <ConfirmModal show={modal.show} type={modal.type} title={modal.title} message={modal.message} confirmText={modal.confirmText} cancelText="Cancel" onConfirm={modal.onConfirm} onCancel={() => setModal({ show: false })} />
    </>
  );
};

export default AdminSidebar;
