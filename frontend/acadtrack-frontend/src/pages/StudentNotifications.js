import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { collection, getDocs, query, where, updateDoc, doc, getDoc } from 'firebase/firestore';
import { LayoutDashboard, User, Bell, ClipboardCheck, Info, AlertTriangle, CheckCircle2, Circle } from 'lucide-react';
import Sidebar from '../components/ui/Sidebar';
import TopBar from '../components/ui/TopBar';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';

const NOTIF_META = {
  info: { tone: 'info', icon: Info },
  warning: { tone: 'warning', icon: AlertTriangle },
  success: { tone: 'success', icon: CheckCircle2 },
};

const StudentNotifications = () => {
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        fetchData(user);
      } else {
        navigate('/login');
      }
    });
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async (user) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) setStudent(userDoc.data());

      const notifRef = collection(db, 'Notifications');
      const q = query(notifRef, where('studentId', '==', user.uid));
      const snap = await getDocs(q);
      const list = [];
      snap.forEach((d) => {
        const data = d.data();
        list.push({
          id: d.id,
          ...data,
          time: data.createdAt
            ? new Date(data.createdAt.toDate
              ? data.createdAt.toDate()
              : data.createdAt
            ).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            : 'Now'
        });
      });
      setNotifications(list);
    } catch (err) {
      console.error(err);
      setNotifications([]);
    }
    setLoading(false);
  };

  const handleMarkRead = async (id) => {
    setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
    try {
      await updateDoc(doc(db, 'Notifications', id), { read: true });
    } catch (err) { console.error(err); }
  };

  const handleMarkAllRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const navItems = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/student/dashboard' },
    { key: 'profile', label: 'Profile', icon: User, path: '/student/profile' },
    { key: 'notifications', label: 'Notifications', icon: Bell, path: '/student/notifications', badge: unreadCount },
    { key: 'evaluation', label: 'Evaluation', icon: ClipboardCheck, path: '/student/evaluation' },
  ];

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <Sidebar user={student} items={navItems} activeKey="notifications" />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar
          title="Student Notifications"
          subtitle="KDU Project Management System — Student"
          right={<Avatar name={student?.name} size={38} translucent />}
        />

        <div style={{ padding: '28px 32px', flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div style={{ fontSize: '19px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)' }}>Notifications</div>
            {unreadCount > 0 && (
              <Button variant="secondary" size="sm" onClick={handleMarkAllRead}>Mark all as read</Button>
            )}
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>Loading…</div>
          ) : notifications.length === 0 ? (
            <Card style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>No notifications yet</Card>
          ) : (
            notifications.map((notif) => {
              const meta = NOTIF_META[notif.type] || { tone: 'neutral', icon: Circle };
              const Icon = meta.icon;
              return (
                <Card
                  key={notif.id}
                  onClick={() => handleMarkRead(notif.id)}
                  padding="16px 20px"
                  style={{
                    background: `var(--color-${meta.tone}-soft)`,
                    border: `1px solid var(--color-border)`,
                    marginBottom: '12px',
                    cursor: 'pointer',
                    opacity: notif.read ? 0.7 : 1,
                    transition: 'opacity 200ms var(--ease)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    <div style={{
                      width: 30, height: 30, borderRadius: 'var(--radius-sm)', flexShrink: 0,
                      background: `var(--color-${meta.tone})`, color: '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Icon size={15} strokeWidth={2} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '14px', fontWeight: notif.read ? 500 : 700, color: 'var(--color-text)', marginBottom: '4px' }}>
                        {notif.title}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', lineHeight: '1.5' }}>
                        {notif.message}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-faint)', marginTop: '6px' }}>
                        {notif.read ? 'Read' : 'Unread'} • {notif.time}
                      </div>
                    </div>
                    {!notif.read && (
                      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-danger)', flexShrink: 0, marginTop: '6px' }} />
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentNotifications;
