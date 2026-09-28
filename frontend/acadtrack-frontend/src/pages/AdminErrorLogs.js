import React from 'react';
import { Wrench } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import TopBar from '../components/ui/TopBar';
import Avatar from '../components/ui/Avatar';

const AdminErrorLogs = () => {
  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <AdminSidebar activePage="error-logs" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar title="Error Logs" subtitle="KDU Project Management System — Admin" right={<Avatar name="Admin" size={38} translucent />} />
        <div style={{ padding: '28px 32px', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '20px' }}>System error logs</div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '14px' }}>
            <div style={{
              width: 56, height: 56, borderRadius: 'var(--radius-lg)', background: 'var(--color-surface-muted)',
              color: 'var(--color-text-faint)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Wrench size={26} strokeWidth={1.75} />
            </div>
            <div style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)' }}>Coming soon</div>
            <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Error logging isn't wired up yet.</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminErrorLogs;
