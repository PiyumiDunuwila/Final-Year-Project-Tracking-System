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

const AdminIPA = () => {
  const navigate = useNavigate();
  const [ipaList, setIpaList] = useState([]);
  const [search, setSearch] = useState('');
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchIPA(); }, []);
  useEffect(() => {
    if (search) {
      setFiltered(ipaList.filter(s =>
        (s.name || '').toLowerCase().includes(search.toLowerCase()) ||
        (s.staffId || '').toLowerCase().includes(search.toLowerCase())
      ));
    } else {
      setFiltered(ipaList);
    }
  }, [search, ipaList]);

  const fetchIPA = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'users'));
      const list = [];
      snapshot.forEach((d) => {
        const data = d.data();
        if (data.role === 'hod' || data.role === 'ipa') list.push({ id: d.id, ...data });
      });
      setIpaList(list);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Delete ${name}?`)) {
      await updateDoc(doc(db, 'users', id), { status: 'Deleted', deletedAt: new Date() });
      fetchIPA();
    }
  };

  const selectStyle = {
    padding: '11px 18px', background: 'var(--color-surface)', border: '1px solid var(--color-border-strong)',
    borderRadius: 'var(--radius-md)', fontSize: '14px', fontWeight: 600, color: 'var(--color-text)',
    cursor: 'pointer', fontFamily: 'var(--font-body)', outline: 'none',
  };

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <AdminSidebar activePage="ipa" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar
          title="Management accounts"
          subtitle="KDU Project Management System — Admin"
          right={
            <>
              <Button variant="cta" size="sm" icon={Plus} onClick={() => navigate('/admin/ipa/add-account')}>
                Add account
              </Button>
              <Avatar name="Admin" size={38} translucent />
            </>
          }
        />
        <div style={{ padding: '28px 32px', flex: 1 }}>
          <div style={{ marginBottom: '20px' }}>
            <div style={{ position: 'relative', width: '300px' }}>
              <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-faint)' }} />
              <input
                type="text" placeholder="Search IPA accounts..." value={search} onChange={(e) => setSearch(e.target.value)}
                style={{ ...selectStyle, width: '100%', paddingLeft: '38px', boxSizing: 'border-box' }}
              />
            </div>
          </div>
          <Card padding="20px">
            <div style={{ background: 'var(--color-secondary-gradient)', borderRadius: 'var(--radius-md)', padding: '12px 16px', display: 'flex', marginBottom: '6px' }}>
              {[['Name', 2], ['Staff ID', 1], ['Department', 1.5], ['IPA Role', 1.5], ['Approvals', 1.5], ['Actions', 1]].map(([h, flex]) => (
                <div key={h} style={{ flex, fontSize: '12px', fontWeight: 700, color: 'rgba(255,255,255,0.9)', textAlign: 'center', letterSpacing: '0.04em' }}>{h}</div>
              ))}
            </div>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>Loading…</div>
            ) : filtered.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>No IPA accounts found</div>
            ) : (
              filtered.map((ipa, i) => (
                <div key={ipa.id}>
                  <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px' }}>
                    <div style={{ flex: 2, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 600, color: 'var(--color-text)' }}>
                      <Avatar name={ipa.name} size={26} />{ipa.name || '-'}
                    </div>
                    <div style={{ flex: 1, textAlign: 'center', fontSize: '13px', color: 'var(--color-text-muted)' }}>{ipa.staffId || '-'}</div>
                    <div style={{ flex: 1.5, textAlign: 'center', fontSize: '13px', color: 'var(--color-text-muted)' }}>{ipa.department || '-'}</div>
                    <div style={{ flex: 1.5, textAlign: 'center' }}>
                      <Badge tone="primary" solid>{ipa.ipaRole || 'IPA'}</Badge>
                    </div>
                    <div style={{ flex: 1.5, textAlign: 'center' }}>
                      <Badge tone="info" solid>{ipa.approvalCount || '0'} pending</Badge>
                    </div>
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      <button
                        onClick={() => navigate(`/admin/edit-account/${ipa.id}`)}
                        className="at-focusable"
                        style={{ background: 'var(--color-surface-muted)', border: 'none', cursor: 'pointer', padding: '7px', borderRadius: 'var(--radius-sm)', color: 'var(--color-text-muted)', display: 'flex' }}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(ipa.id, ipa.name)}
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

export default AdminIPA;
