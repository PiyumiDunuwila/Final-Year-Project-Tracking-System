import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { db } from '../firebase';
import Button from '../components/ui/Button';

const EditAccount = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    faculty: '',
    department: '',
    phone: '',
    batch: '',
  });

 useEffect(() => {
  fetchStudent();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);

  const fetchStudent = async () => {
    try {
      const docRef = doc(db, 'users', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setForm({
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          email: data.email || '',
          faculty: data.faculty || '',
          department: data.department || '',
          phone: data.phone?.replace('+94', '') || '',
          batch: data.batch || '',
        });
      }
    } catch (err) {
      setError('Failed to load account data.');
    }
    setLoading(false);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!agreed) {
      setError('Please confirm that you agree to our terms & conditions');
      return;
    }

    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', id), {
        firstName: form.firstName,
        lastName: form.lastName,
        name: `${form.firstName} ${form.lastName}`,
        faculty: form.faculty,
        department: form.department,
        phone: `+94${form.phone}`,
        batch: form.batch,
        lastAction: 'Account updated',
      });
      setSuccess('Account updated successfully!');
      setTimeout(() => navigate('/admin/students'), 1500);
    } catch (err) {
      setError('Failed to update account. Please try again.');
    }
    setSaving(false);
  };

  const inputStyle = {
    width: '100%', height: '42px', background: 'var(--color-surface-muted)',
    border: '1.5px solid transparent', borderRadius: 'var(--radius-md)',
    padding: '0 12px', fontSize: '14px',
    fontFamily: 'var(--font-body)', color: 'var(--color-text)',
    boxSizing: 'border-box', outline: 'none'
  };

  const labelStyle = {
    display: 'block', fontSize: '13px', fontWeight: 600,
    color: 'var(--color-text)', marginBottom: '6px',
    fontFamily: 'var(--font-body)'
  };

  const pageBg = {
    width: '100%', minHeight: '100vh',
    background: 'radial-gradient(1100px 520px at 15% -10%, #124a70 0%, transparent 60%), linear-gradient(165deg, #0B3B5C 0%, #082B44 60%, #061F32 100%)',
    display: 'flex', alignItems: 'center',
    justifyContent: 'center', padding: '40px 20px',
    boxSizing: 'border-box'
  };

  if (loading) return (
    <div style={pageBg}>
      <div style={{ color: 'white', fontSize: '18px' }}>Loading…</div>
    </div>
  );

  return (
    <div style={pageBg}>
      <div style={{
        background: 'var(--color-surface)', borderRadius: 'var(--radius-xl)',
        boxShadow: '0 30px 60px -15px rgba(0,0,0,0.45)',
        width: '100%', maxWidth: '500px',
        padding: '32px 34px 28px',
        boxSizing: 'border-box',
        border: '1px solid rgba(255,255,255,0.06)',
      }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <div style={{
            width: 40, height: 40, borderRadius: '11px', background: 'var(--color-secondary-gradient)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '17px', flexShrink: 0
          }}>A</div>
          <div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-text)', fontFamily: 'var(--font-heading)' }}>Edit account</div>
            <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Join the KDU Community</div>
          </div>
        </div>

        {/* Account type label */}
        <div style={{
          background: 'var(--color-primary-soft)', borderRadius: 'var(--radius-md)',
          padding: '8px 14px', marginBottom: '20px',
          fontSize: '13px', color: 'var(--color-text-muted)',
          display: 'inline-block'
        }}>
          Account type: <strong style={{ color: 'var(--color-primary)' }}>Student</strong>
        </div>

        <form onSubmit={handleSubmit}>

          {/* First Name + Last Name */}
          <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>First Name</label>
              <input
                name="firstName"
                value={form.firstName}
                onChange={handleChange}
                required
                style={inputStyle}
                placeholder="First name"
              />
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Last Name</label>
              <input
                name="lastName"
                value={form.lastName}
                onChange={handleChange}
                required
                style={inputStyle}
                placeholder="Last name"
              />
            </div>
          </div>

          {/* Email — read only */}
          <div style={{ marginBottom: '14px' }}>
            <label style={labelStyle}>University email</label>
            <input
              name="email"
              value={form.email}
              readOnly
              style={{ ...inputStyle, background: 'var(--color-surface-muted)', border: '1.5px solid var(--color-border-strong)', cursor: 'not-allowed', color: 'var(--color-text-muted)' }}
            />
          </div>

          {/* Faculty + Department */}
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

          {/* Batch */}
          <div style={{ marginBottom: '14px' }}>
            <label style={labelStyle}>Batch / Intake Year</label>
            <input name="batch" value={form.batch} onChange={handleChange} style={inputStyle} placeholder="e.g. 2025" />
          </div>

          {/* Phone */}
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Phone Number</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <div style={{ background: 'var(--color-surface-muted)', borderRadius: 'var(--radius-md)', padding: '0 12px', display: 'flex', alignItems: 'center', fontSize: '14px', fontWeight: 600, color: 'var(--color-text)', whiteSpace: 'nowrap' }}>+94</div>
              <input name="phone" value={form.phone} onChange={handleChange} style={inputStyle} placeholder="7X XXX XXXX" />
            </div>
          </div>

          {/* Terms */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
            <input type="checkbox" id="agree" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} style={{ width: '16px', height: '16px', cursor: 'pointer' }} />
            <label htmlFor="agree" style={{ fontSize: '13px', color: 'var(--color-text-muted)', cursor: 'pointer' }}>
              Please confirm that you agree to our terms & conditions
            </label>
          </div>

          {/* Error */}
          {error && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', color: 'var(--color-danger)', fontSize: '13px', background: 'var(--color-danger-soft)', border: '1px solid rgba(220,38,38,0.2)', borderRadius: 'var(--radius-md)', padding: '10px 12px', marginBottom: '14px' }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />{error}
            </div>
          )}

          {/* Success */}
          {success && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', color: 'var(--color-success)', fontSize: '13px', background: 'var(--color-success-soft)', border: '1px solid rgba(22,163,74,0.2)', borderRadius: 'var(--radius-md)', padding: '10px 12px', marginBottom: '14px' }}>
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: '1px' }} />{success}
            </div>
          )}

          {/* Buttons */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <Button type="button" variant="secondary" style={{ flex: 1 }} onClick={() => navigate('/admin/students')}>CANCEL</Button>
            <Button type="submit" variant="cta" style={{ flex: 1 }} loading={saving}>{saving ? 'Saving…' : 'CONFIRM'}</Button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default EditAccount;
