import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { auth, db } from '../firebase';
import AdminSidebar from '../components/AdminSidebar';
import TopBar from '../components/ui/TopBar';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';

const AddIPAAccount = () => {
  const navigate = useNavigate();
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    faculty: '',
    department: '',
    phone: '',
    staffId: '',
    ipaRole: 'HOD',
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$!';
    let pass = '';
    for (let i = 0; i < 10; i++) pass += chars[Math.floor(Math.random() * chars.length)];
    return pass;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.email.endsWith('@kdu.ac.lk')) {
      setError('Email must be a KDU university email (@kdu.ac.lk)');
      return;
    }
    if (!agreed) {
      setError('Please confirm that you agree to our terms & conditions');
      return;
    }

    setLoading(true);
    try {
      const tempPassword = generatePassword();
      const userCredential = await createUserWithEmailAndPassword(auth, form.email, tempPassword);
      const user = userCredential.user;

      await setDoc(doc(db, 'users', user.uid), {
        name: `${form.firstName} ${form.lastName}`,
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        faculty: form.faculty,
        department: form.department,
        phone: `+94${form.phone}`,
        staffId: form.staffId,
        role: 'hod',
        ipaRole: form.ipaRole,
        status: 'Unverified',
        tempPassword: tempPassword,
        createdAt: serverTimestamp(),
        lastAction: 'Account created',
      });

      setSuccess(`Account created! Temp Password: ${tempPassword}`);
      setForm({ firstName: '', lastName: '', email: '', faculty: '', department: '', phone: '', staffId: '', ipaRole: 'HOD' });
      setAgreed(false);

    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setError('This email is already registered.');
      } else {
        setError('Failed to create account. Please try again.');
      }
    }
    setLoading(false);
  };

  const inputStyle = {
    width: '100%', height: '42px', background: 'var(--color-surface-muted)',
    border: '1.5px solid transparent', borderRadius: 'var(--radius-md)', padding: '0 12px',
    fontSize: '14px', fontFamily: 'var(--font-body)', color: 'var(--color-text)',
    boxSizing: 'border-box', outline: 'none'
  };

  const labelStyle = {
    display: 'block', fontSize: '13px', fontWeight: 600,
    color: 'var(--color-text)', marginBottom: '6px',
  };

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <AdminSidebar activePage="ipa" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar title="Add IPA Account" subtitle="KDU Project Management System — Admin" right={<Avatar name="Admin" size={38} translucent />} />

        <div style={{ padding: '28px 32px', flex: 1, display: 'flex', justifyContent: 'center' }}>
          <Card padding="32px 34px" style={{ width: '100%', maxWidth: '500px', height: 'fit-content' }}>

            <div style={{ marginBottom: '18px' }}>
              <div style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)' }}>Add IPA / HOD Account</div>
              <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: '4px' }}>Management account for KDU system</div>
            </div>

            <Badge tone="primary" solid style={{ marginBottom: '20px', padding: '7px 14px' }}>Management Account</Badge>

            <form onSubmit={handleSubmit}>

              <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
                <div style={{ flex: 1 }}>
                  <label style={labelStyle}>First Name</label>
                  <input name="firstName" value={form.firstName} onChange={handleChange} required style={inputStyle} placeholder="First name" />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={labelStyle}>Last Name</label>
                  <input name="lastName" value={form.lastName} onChange={handleChange} required style={inputStyle} placeholder="Last name" />
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={labelStyle}>University email</label>
                <input name="email" type="email" value={form.email} onChange={handleChange} required style={inputStyle} placeholder="example@kdu.ac.lk" />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={labelStyle}>Staff ID</label>
                <input name="staffId" value={form.staffId} onChange={handleChange} required style={inputStyle} placeholder="e.g. KDU-H-001" />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={labelStyle}>IPA Role</label>
                <select name="ipaRole" value={form.ipaRole} onChange={handleChange} style={{ ...inputStyle, cursor: 'pointer' }}>
                  <option value="HOD">HOD</option>
                  <option value="Coordinator">Coordinator</option>
                  <option value="IPA">IPA</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
                <div style={{ flex: 1 }}>
                  <label style={labelStyle}>Faculty</label>
                  <select name="faculty" value={form.faculty} onChange={handleChange} required style={{ ...inputStyle, cursor: 'pointer' }}>
                    <option value="">Select faculty</option>
                    <option>Faculty of Computing</option>
                    <option>Faculty of Engineering</option>
                    <option>Faculty of Management</option>
                    <option>Faculty of Social Sciences</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={labelStyle}>Department</label>
                  <select name="department" value={form.department} onChange={handleChange} required style={{ ...inputStyle, cursor: 'pointer' }}>
                    <option value="">Select department</option>
                    <option>Information Technology</option>
                    <option>Computer Science</option>
                    <option>Software Engineering</option>
                    <option>Cyber Security</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Phone Number</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <div style={{ background: 'var(--color-surface-muted)', borderRadius: 'var(--radius-md)', padding: '0 12px', display: 'flex', alignItems: 'center', fontSize: '14px', fontWeight: 600, color: 'var(--color-text)', whiteSpace: 'nowrap' }}>+94</div>
                  <input name="phone" value={form.phone} onChange={handleChange} style={inputStyle} placeholder="7X XXX XXXX" />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                <input type="checkbox" id="agree" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} style={{ width: '16px', height: '16px', cursor: 'pointer' }} />
                <label htmlFor="agree" style={{ fontSize: '13px', color: 'var(--color-text-muted)', cursor: 'pointer' }}>
                  Please confirm that you agree to our terms & conditions
                </label>
              </div>

              {error && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', color: 'var(--color-danger)', fontSize: '13px', background: 'var(--color-danger-soft)', border: '1px solid rgba(220,38,38,0.2)', borderRadius: 'var(--radius-md)', padding: '10px 12px', marginBottom: '14px' }}>
                  <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />{error}
                </div>
              )}

              {success && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', color: 'var(--color-success)', fontSize: '13px', background: 'var(--color-success-soft)', border: '1px solid rgba(22,163,74,0.2)', borderRadius: 'var(--radius-md)', padding: '10px 12px', marginBottom: '14px' }}>
                  <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: '1px' }} />{success}
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px' }}>
                <Button type="button" variant="secondary" style={{ flex: 1 }} onClick={() => navigate('/admin/ipa')}>CANCEL</Button>
                <Button type="submit" variant="cta" style={{ flex: 1 }} loading={loading}>{loading ? 'Creating…' : 'CREATE ACCOUNT'}</Button>
              </div>

            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AddIPAAccount;
