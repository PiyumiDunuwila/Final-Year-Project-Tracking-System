import React, { useState } from 'react';
import { Moon, Mail, Bell, Globe, Lock } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import TopBar from '../components/ui/TopBar';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import { useTheme } from '../context/ThemeContext';

const Toggle = ({ value, onChange }) => (
  <div
    onClick={() => onChange(!value)}
    role="switch"
    aria-checked={value}
    className="at-focusable"
    style={{
      width: '46px', height: '26px', borderRadius: '13px',
      background: value ? 'var(--color-primary)' : 'var(--color-border-strong)',
      position: 'relative', cursor: 'pointer', transition: 'background-color 150ms var(--ease)', flexShrink: 0,
    }}
  >
    <div style={{
      width: '20px', height: '20px', borderRadius: '50%',
      background: '#fff', position: 'absolute',
      top: '3px', left: value ? '23px' : '3px',
      transition: 'left 150ms var(--ease)', boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
    }} />
  </div>
);

const AdminSettings = () => {
  const { darkMode, toggleDarkMode } = useTheme();
  const [emailNotif, setEmailNotif] = useState(true);
  const [inAppNotif, setInAppNotif] = useState(true);

  const settingRow = (Icon, label, desc, control, last = false) => (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px',
      marginBottom: last ? '0' : '18px',
      paddingBottom: last ? '0' : '18px',
      borderBottom: last ? 'none' : '1px solid var(--color-border)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{
          width: 36, height: 36, borderRadius: 'var(--radius-md)', background: 'var(--color-surface-muted)',
          color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <Icon size={17} strokeWidth={2} />
        </div>
        <div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text)' }}>{label}</div>
          <div style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', marginTop: '2px' }}>{desc}</div>
        </div>
      </div>
      {control}
    </div>
  );

  const selectStyle = {
    padding: '8px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border-strong)',
    fontSize: '13px', background: 'var(--color-surface)', color: 'var(--color-text)', fontFamily: 'var(--font-body)',
  };

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <AdminSidebar activePage="settings" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar title="Settings" subtitle="KDU Project Management System — Admin" right={<Avatar name="Admin" size={38} translucent />} />
        <div style={{ padding: '28px 32px', flex: 1 }}>
          <Card style={{ maxWidth: '620px' }}>
            <div style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', marginBottom: '18px' }}>System settings</div>
            {settingRow(Moon, 'Dark Mode', 'Switch to a dark, high-contrast theme',
              <Toggle value={darkMode} onChange={toggleDarkMode} />
            )}
            {settingRow(Mail, 'Email Notifications', 'Receive email alerts',
              <Toggle value={emailNotif} onChange={setEmailNotif} />
            )}
            {settingRow(Bell, 'In-app Notifications', 'Receive in-app alerts',
              <Toggle value={inAppNotif} onChange={setInAppNotif} />
            )}
            {settingRow(Globe, 'Language', 'Select display language',
              <select style={selectStyle}>
                <option>English</option>
                <option>Sinhala</option>
              </select>
            )}
            {settingRow(Lock, 'Change Password', 'Update your admin password',
              <Button variant="cta" size="sm">Change</Button>,
              true
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
