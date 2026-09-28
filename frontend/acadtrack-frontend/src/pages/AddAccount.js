import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { initializeApp, getApps } from 'firebase/app';
import { doc, setDoc, serverTimestamp, addDoc, collection } from 'firebase/firestore';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { db, firebaseConfig } from '../firebase';
import Button from '../components/ui/Button';

const AddAccount = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isIPA = new URLSearchParams(location.search).get('role') === 'ipa';
  const [activeTab, setActiveTab] = useState(isIPA ? 'staff' : 'student');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '',
    faculty: '', department: '', phone: '',
    staffId: '', subjectModule: '', batch: '',
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setError('');
    setSuccess('');
    setForm({ firstName: '', lastName: '', email: '', faculty: '', department: '', phone: '', staffId: '', subjectModule: '', batch: '' });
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

    // Allow both student and staff KDU email formats
    const kduEmailPattern = /^[a-zA-Z0-9._%+-]+@kdu\.ac\.lk$/;
    if (!kduEmailPattern.test(form.email)) {
      setError('Email must be a KDU university email (e.g. 40-bit-0007@kdu.ac.lk or lec.perera@kdu.ac.lk)');
      return;
    }

    if (!agreed) {
      setError('Please confirm that you agree to our terms & conditions');
      return;
    }

    setLoading(true);
    try {
      const tempPassword = generatePassword();

      // Secondary app — admin session protect
      const secondaryApp = getApps().find(a => a.name === 'Secondary')
        || initializeApp(firebaseConfig, 'Secondary');
      const secondaryAuth = getAuth(secondaryApp);

      // Create user with secondary auth
      const userCredential = await createUserWithEmailAndPassword(
        secondaryAuth, form.email, tempPassword
      );
      const user = userCredential.user;

      // Sign out from secondary auth
      await secondaryAuth.signOut();

      // Send welcome email with credentials + verify link
      try {
        console.log('Sending email to:', form.email);
        const emailRes = await fetch('http://localhost:5000/api/students/send-welcome-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: form.email,
            firstName: form.firstName,
            tempPassword: tempPassword,
          })
        });
        const emailData = await emailRes.json();
        console.log('Email response:', JSON.stringify(emailData));
      } catch (emailErr) {
        console.error('Email fetch error:', emailErr);
      }

      // Save to Firestore
      await setDoc(doc(db, 'users', user.uid), {
        name: `${form.firstName} ${form.lastName}`,
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        faculty: form.faculty,
        department: form.department,
        phone: `+94${form.phone}`,
        role: activeTab === 'student' ? 'student' : 'staff',
        staffId: activeTab === 'staff' ? form.staffId : '',
        subjectModule: activeTab === 'staff' ? form.subjectModule : '',
        batch: activeTab === 'student' ? form.batch : '',
        status: 'Unverified',
        tempPassword: tempPassword,
        passwordChanged: false,
        createdAt: serverTimestamp(),
        lastAction: 'Account created',
      });

      // Add welcome notification to Firestore
      await addDoc(collection(db, 'Notifications'), {
        studentId: user.uid,
        title: 'Welcome to AcadTrack',
        message: activeTab === 'student'
          ? 'Your account is active. Submit your Appendix 1 to begin your project.'
          : 'Your staff account is active. You can now review student submissions.',
        type: 'info',
        read: false,
        createdAt: new Date(),
        time: 'Now'
      });

      setSuccess(`✅ Account created! Verification email sent to ${form.email}.`);
      setForm({ firstName: '', lastName: '', email: '', faculty: '', department: '', phone: '', staffId: '', subjectModule: '', batch: '' });
      setAgreed(false);

    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setError('This email is already registered.');
      } else {
        setError('Failed to create account: ' + err.message);
      }
    }
    setLoading(false);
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

  return (
    <div style={{
      width: '100%', minHeight: '100vh',
      background: 'radial-gradient(1100px 520px at 15% -10%, #124a70 0%, transparent 60%), linear-gradient(165deg, #0B3B5C 0%, #082B44 60%, #061F32 100%)',
      display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '40px 20px',
      boxSizing: 'border-box'
    }}>
      <div style={{
        background: 'var(--color-surface)', borderRadius: 'var(--radius-xl)',
        boxShadow: '0 30px 60px -15px rgba(0,0,0,0.45)',
        width: '100%', maxWidth: '500px',
        padding: '32px 34px 28px',
        boxSizing: 'border-box',
        border: '1px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
          <div style={{
            width: 40, height: 40, borderRadius: '11px', background: 'var(--color-secondary-gradient)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '17px', flexShrink: 0
          }}>A</div>
          <div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-text)', fontFamily: 'var(--font-heading)' }}>Add account</div>
            <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Join the KDU Community</div>
          </div>
        </div>

        <div style={{
          display: 'flex', borderRadius: 'var(--radius-md)', padding: '4px',
          background: 'var(--color-surface-muted)', marginBottom: '20px', marginTop: '16px', gap: '4px'
        }}>
          <button onClick={() => handleTabChange('student')} style={{
            flex: 1, padding: '9px', fontSize: '13px', fontWeight: 700,
            border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', borderRadius: 'var(--radius-sm)',
            background: activeTab === 'student' ? 'var(--color-surface)' : 'transparent',
            color: activeTab === 'student' ? 'var(--color-primary)' : 'var(--color-text-muted)',
            boxShadow: activeTab === 'student' ? 'var(--shadow-sm)' : 'none',
          }}>Student</button>
          <button onClick={() => handleTabChange('staff')} style={{
            flex: 1, padding: '9px', fontSize: '13px', fontWeight: 700,
            border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', borderRadius: 'var(--radius-sm)',
            background: activeTab === 'staff' ? 'var(--color-surface)' : 'transparent',
            color: activeTab === 'staff' ? 'var(--color-primary)' : 'var(--color-text-muted)',
            boxShadow: activeTab === 'staff' ? 'var(--shadow-sm)' : 'none',
          }}>Academic Staff</button>
        </div>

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
            <input name="email" type="email" value={form.email} onChange={handleChange} required style={inputStyle} placeholder={activeTab === 'student' ? '40-bit-0007@kdu.ac.lk' : 'lec.perera@kdu.ac.lk'} />
          </div>

          {activeTab === 'student' && (
            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle}>Batch / Intake Year</label>
              <input name="batch" value={form.batch} onChange={handleChange} style={inputStyle} placeholder="e.g. 2025" />
            </div>
          )}

          {activeTab === 'staff' && (
            <>
              <div style={{ marginBottom: '14px' }}>
                <label style={labelStyle}>Staff ID</label>
                <input name="staffId" value={form.staffId} onChange={handleChange} required style={inputStyle} placeholder="e.g. KDU-L-001" />
              </div>
              <div style={{ marginBottom: '14px' }}>
                <label style={labelStyle}>Subject Module</label>
                <select name="subjectModule" value={form.subjectModule} onChange={handleChange} style={{ ...inputStyle, cursor: 'pointer' }}>
                  <option value="">Select Module</option>
                  <option>Software Engineering</option>
                  <option>Database Management</option>
                  <option>Computer Networks</option>
                  <option>Artificial Intelligence</option>
                  <option>Web Development</option>
                  <option>Mobile Development</option>
                  <option>Cyber Security</option>
                  <option>Data Science</option>
                  <option>Final Year Project</option>
                </select>
              </div>
            </>
          )}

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

          <div style={{ marginBottom: '14px' }}>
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

          <Button type="submit" variant="cta" fullWidth loading={loading} style={{ marginBottom: '14px' }}>
            {loading ? 'Creating…' : 'CREATE ACCOUNT'}
          </Button>

          <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--color-text-muted)' }}>
            Already have an account?{' '}
            <span onClick={() => navigate('/login')} style={{ color: 'var(--color-primary)', fontWeight: 700, cursor: 'pointer' }}>Sign in</span>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddAccount;