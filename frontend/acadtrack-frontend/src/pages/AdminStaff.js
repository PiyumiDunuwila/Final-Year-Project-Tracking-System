import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import TopBar from '../components/ui/TopBar';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';

const ROLE_TONE = { Supervisor: 'primary', Examiner: 'violet', Coordinator: 'teal' };

const AdminStaff = () => {
  const navigate = useNavigate();
  const [staff, setStaff] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All roles');
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchStaff(); }, []);
  useEffect(() => {
    filterStaff();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, roleFilter, staff]);

  const fetchStaff = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'users'));
      const list = [];
      snapshot.forEach((d) => {
        const data = d.data();
        if ((data.role === 'staff' || data.role === 'lecturer') && data.status !== 'Deleted') list.push({ id: d.id, ...data });
      });
      setStaff(list);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const filterStaff = () => {
    let result = [...staff];
    if (search) result = result.filter(s =>
      (s.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.staffId || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.department || '').toLowerCase().includes(search.toLowerCase())
    );
    if (roleFilter !== 'All roles') result = result.filter(s => s.activeRole === roleFilter);
    setFiltered(result);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Delete ${name}?`)) {
      await updateDoc(doc(db, 'users', id), { status: 'Deleted', deletedAt: new Date() });
      fetchStaff();
    }
  };

  const selectStyle = {
    padding: '11px 18px', background: 'var(--color-surface)', border: '1px solid var(--color-border-strong)',
    borderRadius: 'var(--radius-md)', fontSize: '14px', fontWeight: 600, color: 'var(--color-text)',
    cursor: 'pointer', fontFamily: 'var(--font-body)', outline: 'none',
  };

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <AdminSidebar activePage="staff" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar
          title="Academic staff accounts"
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
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={{ ...selectStyle, width: '200px' }}>
              <option>All roles</option>
              <option>Supervisor</option>
              <option>Examiner</option>
              <option>Coordinator</option>
              <option>None assigned</option>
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
            <div style={{ background: 'var(--color-secondary-gradient)', borderRadius: 'var(--radius-md)', padding: '12px 16px', display: 'flex', marginBottom: '6px' }}>
              {[['Name', 2], ['Staff ID', 1], ['Department', 1.5], ['Active roles', 1.5], ['Status', 1], ['Actions', 1]].map(([h, flex]) => (
                <div key={h} style={{ flex, fontSize: '12px', fontWeight: 700, color: 'rgba(255,255,255,0.9)', textAlign: 'center', letterSpacing: '0.04em' }}>{h}</div>
              ))}
            </div>
            {loading ? <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>Loading…</div>
              : filtered.length === 0 ? <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>No staff found</div>
              : filtered.map((m, i) => (
                <div key={m.id}>
                  <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px' }}>
                    <div style={{ flex: 2, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 600, color: 'var(--color-text)' }}>
                      <Avatar name={m.name} size={26} />{m.name || '-'}
                    </div>
                    <div style={{ flex: 1, textAlign: 'center', fontSize: '13px', color: 'var(--color-text-muted)' }}>{m.staffId || '-'}</div>
                    <div style={{ flex: 1.5, textAlign: 'center', fontSize: '13px', color: 'var(--color-text-muted)' }}>{m.department || '-'}</div>
                    <div style={{ flex: 1.5, textAlign: 'center' }}>
                      <Badge tone={ROLE_TONE[m.activeRole] || 'neutral'} solid>{m.activeRole || 'None assigned'}</Badge>
                    </div>
                    <div style={{ flex: 1, textAlign: 'center' }}>
                      <Badge status={m.status || 'Active'} solid />
                    </div>
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      <button
                        onClick={() => navigate(`/admin/edit-account/${m.id}`)}
                        className="at-focusable"
                        style={{ background: 'var(--color-surface-muted)', border: 'none', cursor: 'pointer', padding: '7px', borderRadius: 'var(--radius-sm)', color: 'var(--color-text-muted)', display: 'flex' }}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(m.id, m.name)}
                        className="at-focusable"
                        style={{ background: 'var(--color-danger-soft)', border: 'none', cursor: 'pointer', padding: '7px', borderRadius: 'var(--radius-sm)', color: 'var(--color-danger)', display: 'flex' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  {i < filtered.length - 1 && <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: '0 16px' }} />}
                </div>
              ))}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminStaff;
