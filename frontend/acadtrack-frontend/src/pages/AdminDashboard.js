import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { collection, getDocs } from 'firebase/firestore';
import { Plus, GraduationCap, Users, Crown, Sparkles } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import TopBar from '../components/ui/TopBar';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ students: 0, staff: 0, hod: 0 });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'users'));
      let students = 0, staff = 0, hod = 0;
      let activities = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.role === 'student') students++;
        else if (data.role === 'staff' || data.role === 'lecturer') staff++;
        else if (data.role === 'hod') hod++;
        if (data.status !== 'Deleted') {
          activities.push({
            name: data.name || data.email,
            role: data.role === 'student' ? 'Student' : data.role === 'hod' ? 'HOD' : 'Lecturer',
            action: data.lastAction || 'Account created',
            time: data.createdAt ? new Date(data.createdAt.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
            status: data.status || 'Active',
          });
        }
      });
      setStats({ students, staff, hod });
      setRecentActivity(activities.slice(0, 5));
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const statCards = [
    { count: stats.students, label: 'Total Students', caption: 'Enrolled accounts', icon: GraduationCap, tone: 'teal' },
    { count: stats.staff, label: 'Academic Staff', caption: 'Reviewers & coordinators', icon: Users, tone: 'violet' },
    { count: stats.hod, label: 'HOD Accounts', caption: 'Department heads', icon: Crown, tone: 'warning' },
    { count: '0', label: 'Coming soon', caption: 'More metrics on the way', icon: Sparkles, muted: true },
  ];

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <AdminSidebar activePage="dashboard" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar
          title="Dashboard Overview"
          subtitle="KDU Project Management System — Admin"
          right={
            <>
              <Button variant="cta" size="sm" icon={Plus} onClick={() => navigate('/admin/add-account')}>
                Add account
              </Button>
              <Avatar name="Admin" size={38} translucent />
            </>
          }
        />
        <div style={{ padding: '28px 32px', flex: 1 }}>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
            {statCards.map((s, i) => {
              const Icon = s.icon;
              const toneColor = `var(--color-${s.tone})`;
              const toneSoft = `var(--color-${s.tone}-soft)`;
              return (
                <Card
                  key={i}
                  style={{
                    flex: '1 1 220px', textAlign: 'left', position: 'relative', overflow: 'hidden',
                    border: s.muted ? '1.5px dashed var(--color-border-strong)' : `1px solid ${s.muted ? 'var(--color-border)' : toneSoft}`,
                    background: s.muted ? 'var(--color-surface)' : toneSoft,
                  }}
                >
                  <div style={{
                    position: 'absolute', top: 16, right: 16,
                    width: 34, height: 34, borderRadius: 'var(--radius-sm)',
                    background: s.muted ? 'var(--color-surface-muted)' : toneColor,
                    color: s.muted ? 'var(--color-text-faint)' : '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    <Icon size={17} strokeWidth={2} />
                  </div>
                  <div style={{
                    fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
                    color: s.muted ? 'var(--color-text-faint)' : toneColor, marginBottom: '10px', paddingRight: '40px',
                  }}>{s.label}</div>
                  <div style={{ fontSize: '30px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: s.muted ? 'var(--color-text-faint)' : 'var(--color-text)' }}>{s.count}</div>
                  <div style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', marginTop: '4px' }}>{s.caption}</div>
                </Card>
              );
            })}
          </div>

          <Card style={{ marginBottom: '20px' }} padding="20px">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)' }}>Recent Account Activity</div>
              <Badge tone="info">{today}</Badge>
            </div>
            <div style={{ background: 'var(--color-secondary-gradient)', borderRadius: 'var(--radius-md)', padding: '12px 16px', display: 'flex', marginBottom: '6px' }}>
              {['Name', 'Role', 'Action', 'Time', 'Status'].map((h, i) => (
                <div key={i} style={{ flex: i === 0 ? 2 : 1, fontSize: '12px', fontWeight: 700, color: 'rgba(255,255,255,0.9)', textAlign: 'center', letterSpacing: '0.04em' }}>{h}</div>
              ))}
            </div>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '20px', color: 'var(--color-text-muted)' }}>Loading…</div>
            ) : recentActivity.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px', color: 'var(--color-text-muted)' }}>No activity yet</div>
            ) : (
              recentActivity.map((item, i) => (
                <div key={i}>
                  <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px' }}>
                    <div style={{ flex: 2, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 600, color: 'var(--color-text)' }}>
                      <Avatar name={item.name} size={26} />{item.name}
                    </div>
                    <div style={{ flex: 1, textAlign: 'center' }}>
                      <Badge tone="neutral">{item.role}</Badge>
                    </div>
                    <div style={{ flex: 1, fontSize: '13px', color: 'var(--color-text-muted)', textAlign: 'center' }}>{item.action}</div>
                    <div style={{ flex: 1, fontSize: '13px', color: 'var(--color-text-muted)', textAlign: 'center' }}>{item.time}</div>
                    <div style={{ flex: 1, textAlign: 'center' }}>
                      <Badge status={item.status} solid />
                    </div>
                  </div>
                  {i < recentActivity.length - 1 && <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: '0 16px' }} />}
                </div>
              ))
            )}
          </Card>

          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <Card style={{ flex: '1 1 280px' }}>
              <div style={{ fontSize: '15px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', marginBottom: '16px' }}>Account Breakdown</div>
              {[['Students', stats.students], ['Academic Staff', stats.staff], ['HOD', stats.hod]].map(([l, c]) => (
                <div key={l} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 500, color: 'var(--color-text)', marginBottom: '12px' }}>
                  <span style={{ color: 'var(--color-text-muted)' }}>{l}</span><span style={{ fontWeight: 700 }}>{c}</span>
                </div>
              ))}
            </Card>
            <Card style={{ flex: '1 1 280px' }}>
              <div style={{ fontSize: '15px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', marginBottom: '16px' }}>Pending Actions</div>
              {[['Unverified student emails', 0], ['Suspended accounts', 0], ['Staff awaiting onboarding', 0], ['Password reset requests', 0]].map(([l, c]) => (
                <div key={l} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 500, color: 'var(--color-text)', marginBottom: '12px' }}>
                  <span style={{ color: 'var(--color-text-muted)' }}>{l}</span><span style={{ fontWeight: 700 }}>{c}</span>
                </div>
              ))}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
