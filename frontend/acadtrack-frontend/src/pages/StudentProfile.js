import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { LayoutDashboard, User, Bell, ClipboardCheck, Pencil } from 'lucide-react';
import Sidebar from '../components/ui/Sidebar';
import TopBar from '../components/ui/TopBar';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/student/dashboard' },
  { key: 'profile', label: 'Profile', icon: User, path: '/student/profile' },
  { key: 'notifications', label: 'Notifications', icon: Bell, path: '/student/notifications' },
  { key: 'evaluation', label: 'Evaluation', icon: ClipboardCheck, path: '/student/evaluation' },
];

const StudentProfile = () => {
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editGithub, setEditGithub] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchProfile = async () => {
    try {
      const user = auth.currentUser;
      if (!user) { navigate('/login'); return; }
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        setStudent(data);
        setEditName(data.name || '');
        setEditPhone(data.phone?.replace('+94', '') || '');
        setEditGithub(data.githubRepoUrl || '');
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const user = auth.currentUser;
      await updateDoc(doc(db, 'users', user.uid), {
        name: editName,
        phone: `+94${editPhone}`,
        githubRepoUrl: editGithub.trim(),
      });
      setStudent({ ...student, name: editName, phone: `+94${editPhone}`, githubRepoUrl: editGithub.trim() });
      setEditing(false);
    } catch (err) { console.error(err); }
    setSaving(false);
  };

  const fieldInputStyle = {
    border: '1.5px solid var(--color-primary)', borderRadius: 'var(--radius-sm)',
    padding: '4px 8px', fontSize: '14px', fontFamily: 'var(--font-body)',
    background: 'var(--color-surface)', color: 'var(--color-text)', outline: 'none',
  };

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <Sidebar user={student} items={NAV_ITEMS} activeKey="profile" />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar
          title="Student Profile"
          subtitle="KDU Project Management System — Student"
          right={<Avatar name={student?.name} size={38} translucent />}
        />

        <div style={{ padding: '28px 32px', flex: 1 }}>
          <div style={{ fontSize: '19px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', marginBottom: '20px' }}>My profile</div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>Loading…</div>
          ) : (
            <Card padding="24px" style={{ maxWidth: '700px' }}>

              {/* Profile Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', background: 'var(--color-surface-muted)', borderRadius: 'var(--radius-md)', padding: '16px 20px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--color-text)' }}>
                      {editing ? (
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          style={{ ...fieldInputStyle, fontSize: '17px', fontWeight: 700 }}
                        />
                      ) : student?.name}
                    </div>
                    {!editing && (
                      <button onClick={() => setEditing(true)} aria-label="Edit profile" className="at-focusable" style={{ cursor: 'pointer', color: 'var(--color-text-muted)', background: 'none', border: 'none', display: 'flex', padding: '2px' }}>
                        <Pencil size={15} />
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: '4px' }}>{student?.email}</div>
                  <div style={{ fontSize: '12px', color: 'var(--color-primary)', marginTop: '2px', fontWeight: 700 }}>Student</div>
                </div>
                <Avatar name={student?.name} size={56} />
              </div>

              {/* Profile Details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                {[
                  { label: 'Full Name', value: student?.name },
                  { label: 'KDU email', value: student?.email },
                  { label: 'Faculty', value: student?.faculty },
                  { label: 'Department', value: student?.department },
                ].map((field) => (
                  <div key={field.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '12px' }}>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-muted)' }}>{field.label}</div>
                    <div style={{ fontSize: '14px', color: 'var(--color-text)' }}>{field.value || '-'}</div>
                  </div>
                ))}

                {/* Phone — editable */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '12px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Phone No.</div>
                  <div style={{ fontSize: '14px', color: 'var(--color-text)' }}>
                    {editing ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ color: 'var(--color-text-muted)' }}>+94</span>
                        <input
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          style={{ ...fieldInputStyle, width: '120px' }}
                        />
                      </div>
                    ) : (student?.phone || '-')}
                  </div>
                </div>

                {/* GitHub repo — editable, used for AI progress summaries */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '12px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-muted)' }}>GitHub Repo URL</div>
                  <div style={{ fontSize: '14px', color: 'var(--color-text)' }}>
                    {editing ? (
                      <input
                        value={editGithub}
                        onChange={(e) => setEditGithub(e.target.value)}
                        placeholder="https://github.com/username/project"
                        style={{ ...fieldInputStyle, width: '260px' }}
                      />
                    ) : (student?.githubRepoUrl || '-')}
                  </div>
                </div>
              </div>

              {/* Edit Buttons */}
              {editing && (
                <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                  <Button variant="secondary" style={{ flex: 1 }} onClick={() => setEditing(false)}>CANCEL</Button>
                  <Button variant="cta" style={{ flex: 1 }} loading={saving} onClick={handleSave}>{saving ? 'Saving…' : 'SAVE'}</Button>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentProfile;
