import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { collection, doc, updateDoc, onSnapshot, query, where } from 'firebase/firestore';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import AdminSidebar from '../components/AdminSidebar';
import TopBar from '../components/ui/TopBar';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';

const AdminStudents = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All status');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ show: false, type: '', title: '', message: '', confirmText: '', onConfirm: null });
  const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  useEffect(() => {
    const q = query(collection(db, 'users'), where('role', '==', 'student'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = [];
      snapshot.forEach((d) => {
        const data = d.data();
        if (data.status !== 'Deleted') list.push({ id: d.id, ...data });
      });
      setStudents(list);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    filterStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter, students]);

  const filterStudents = () => {
    let result = [...students];
    if (search) result = result.filter(s =>
      (s.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.faculty || '').toLowerCase().includes(search.toLowerCase())
    );
    if (statusFilter !== 'All status') result = result.filter(s => s.status === statusFilter);
    setFiltered(result);
  };

  const handleDelete = (id, name) => {
    setModal({
      show: true, type: 'delete', title: 'Delete Account',
      message: 'Are you sure? This account will be moved to trash.',
      confirmText: 'OK',
      onConfirm: async () => {
        setModal({ show: false });
        await updateDoc(doc(db, 'users', id), { status: 'Deleted', deletedAt: new Date() });
      }
    });
  };

  const selectStyle = {
    padding: '11px 18px', background: 'var(--color-surface)', border: '1px solid var(--color-border-strong)',
    borderRadius: 'var(--radius-md)', fontSize: '14px', fontWeight: 600, color: 'var(--color-text)',
    cursor: 'pointer', fontFamily: 'var(--font-body)', outline: 'none',
  };

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <AdminSidebar activePage="students" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar
          title="Student accounts"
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
          <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ ...selectStyle, width: '180px' }}>
              <option>All status</option>
              <option>Active</option>
              <option>Suspended</option>
              <option>Unverified</option>
            </select>
            <div style={{ position: 'relative', width: '260px' }}>
              <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-faint)' }} />
              <input
                type="text" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)}
                style={{ ...selectStyle, width: '100%', paddingLeft: '38px', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <Card padding="20px">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)' }}>Student Accounts</div>
              <Badge tone="info">{today}</Badge>
            </div>
            <div style={{ background: 'var(--color-secondary-gradient)', borderRadius: 'var(--radius-md)', padding: '12px 16px', display: 'flex', marginBottom: '6px' }}>
              {[['Name', 2], ['Faculty', 1.5], ['Email', 1.5], ['Status', 1], ['Joined', 1], ['Actions', 1]].map(([h, flex]) => (
                <div key={h} style={{ flex, fontSize: '12px', fontWeight: 700, color: 'rgba(255,255,255,0.9)', textAlign: 'center', letterSpacing: '0.04em' }}>{h}</div>
              ))}
            </div>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>Loading students…</div>
            ) : filtered.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>No students found</div>
            ) : (
              filtered.map((student, i) => (
                <div key={student.id}>
                  <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px' }}>
                    <div style={{ flex: 2, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 600, color: 'var(--color-text)' }}>
                      <Avatar name={student.name} size={26} />{student.name || '-'}
                    </div>
                    <div style={{ flex: 1.5, fontSize: '13px', color: 'var(--color-text-muted)', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis' }}>{student.faculty || '-'}</div>
                    <div style={{ flex: 1.5, fontSize: '13px', color: 'var(--color-text-muted)', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis' }}>{student.email || '-'}</div>
                    <div style={{ flex: 1, textAlign: 'center' }}>
                      <Badge status={student.status || 'Unverified'} solid />
                    </div>
                    <div style={{ flex: 1, fontSize: '13px', color: 'var(--color-text-muted)', textAlign: 'center' }}>
                      {student.createdAt ? new Date(student.createdAt.toDate()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '-'}
                    </div>
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      <button
                        onClick={() => navigate(`/admin/edit-account/${student.id}`)}
                        className="at-focusable"
                        style={{ background: 'var(--color-surface-muted)', border: 'none', cursor: 'pointer', padding: '7px', borderRadius: 'var(--radius-sm)', color: 'var(--color-text-muted)', display: 'flex' }}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(student.id, student.name)}
                        className="at-focusable"
                        style={{ background: 'var(--color-danger-soft)', border: 'none', cursor: 'pointer', padding: '7px', borderRadius: 'var(--radius-sm)', color: 'var(--color-danger)', display: 'flex' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  {i < filtered.length - 1 && <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: '0 16px' }} />}
                </div>
              ))
            )}
          </Card>
        </div>
      </div>
      <ConfirmModal show={modal.show} type={modal.type} title={modal.title} message={modal.message} confirmText={modal.confirmText} cancelText="Cancel" onConfirm={modal.onConfirm} onCancel={() => setModal({ show: false })} />
    </div>
  );
};

export default AdminStudents;
