import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { RotateCcw, Trash2, Search } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import TopBar from '../components/ui/TopBar';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';

const AdminTrash = () => {
  const [deleted, setDeleted] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchDeleted(); }, []);

  useEffect(() => {
    if (search) {
      setFiltered(deleted.filter(s =>
        (s.name || '').toLowerCase().includes(search.toLowerCase()) ||
        (s.email || '').toLowerCase().includes(search.toLowerCase())
      ));
    } else {
      setFiltered(deleted);
    }
  }, [search, deleted]);

  const fetchDeleted = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'users'));
      const list = [];
      snapshot.forEach((d) => {
        const data = d.data();
        if (data.status === 'Deleted') list.push({ id: d.id, ...data });
      });
      setDeleted(list);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const handleRestore = async (id, name) => {
    if (window.confirm(`Restore ${name}?`)) {
      await updateDoc(doc(db, 'users', id), {
        status: 'Active', deletedAt: null, lastAction: 'Account restored'
      });
      fetchDeleted();
    }
  };

  const handlePermanentDelete = async (id, name) => {
    const confirmed = window.confirm(`Permanently delete ${name}? This cannot be undone.`);
    if (!confirmed) return;

    try {
      const response = await fetch(`http://localhost:5000/api/students/${id}/permanent`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });

      const data = await response.json();

      if (response.ok) {
        alert('Account permanently deleted!');
        fetchDeleted();
      } else {
        alert('Error: ' + data.error);
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const selectStyle = {
    padding: '11px 18px', background: 'var(--color-surface)', border: '1px solid var(--color-border-strong)',
    borderRadius: 'var(--radius-md)', fontSize: '14px', fontWeight: 600, color: 'var(--color-text)',
    cursor: 'pointer', fontFamily: 'var(--font-body)', outline: 'none',
  };

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <AdminSidebar activePage="trash" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar title="Trash bin" subtitle="KDU Project Management System — Admin" right={<Avatar name="Admin" size={38} translucent />} />
        <div style={{ padding: '28px 32px', flex: 1 }}>
          <div style={{ marginBottom: '20px' }}>
            <div style={{ position: 'relative', width: '260px' }}>
              <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-faint)' }} />
              <input
                type="text" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)}
                style={{ ...selectStyle, width: '100%', paddingLeft: '38px', boxSizing: 'border-box' }}
              />
            </div>
          </div>
          <Card padding="20px">
            <div style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', marginBottom: '14px' }}>Deleted accounts</div>
            <div style={{ background: 'var(--color-secondary-gradient)', borderRadius: 'var(--radius-md)', padding: '12px 16px', display: 'flex', marginBottom: '6px' }}>
              {[['Name', 2], ['Role', 1], ['Email', 1.5], ['Status', 1], ['Joined', 1], ['Actions', 1]].map(([h, flex]) => (
                <div key={h} style={{ flex, fontSize: '12px', fontWeight: 700, color: 'rgba(255,255,255,0.9)', textAlign: 'center', letterSpacing: '0.04em' }}>{h}</div>
              ))}
            </div>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>Loading…</div>
            ) : filtered.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>Trash bin is empty</div>
            ) : (
              filtered.map((a, i) => (
                <div key={a.id}>
                  <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px' }}>
                    <div style={{ flex: 2, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 600, color: 'var(--color-text)' }}>
                      <Avatar name={a.name} size={26} />{a.name || '-'}
                    </div>
                    <div style={{ flex: 1, textAlign: 'center', fontSize: '13px', color: 'var(--color-text-muted)' }}>{a.role || '-'}</div>
                    <div style={{ flex: 1.5, textAlign: 'center', fontSize: '13px', color: 'var(--color-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.email || '-'}</div>
                    <div style={{ flex: 1, textAlign: 'center' }}>
                      <Badge status="Deleted" solid />
                    </div>
                    <div style={{ flex: 1, textAlign: 'center', fontSize: '13px', color: 'var(--color-text-muted)' }}>
                      {a.createdAt ? new Date(a.createdAt.toDate()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '-'}
                    </div>
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      <button
                        onClick={() => handleRestore(a.id, a.name)}
                        className="at-focusable"
                        style={{ background: 'var(--color-success-soft)', border: 'none', cursor: 'pointer', padding: '7px', borderRadius: 'var(--radius-sm)', color: 'var(--color-success)', display: 'flex' }}
                      >
                        <RotateCcw size={15} />
                      </button>
                      <button
                        onClick={() => handlePermanentDelete(a.id, a.name)}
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
    </div>
  );
};

export default AdminTrash;
