import React, { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, AlertCircle, ShieldCheck } from 'lucide-react';
import Button from './ui/Button';

const GroupComponent = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.endsWith('@kdu.ac.lk')) {
      setError('Please use your KDU email (example@kdu.ac.lk)');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          setError('Access denied. Admin only.');
          await auth.signOut();
        }
      } else {
        setError('Account not found.');
        await auth.signOut();
      }
   } catch (err) {
      console.error('Error code:', err.code);
      console.error('Error message:', err.message);
      setError('Login failed. Check email and password.');
    }
    setLoading(false);
  };

  const fieldWrapStyle = { position: 'relative' };
  const iconStyle = { position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-faint)', pointerEvents: 'none' };
  const inputStyle = {
    width: '100%', height: '46px',
    background: 'var(--color-surface-muted)',
    border: '1.5px solid transparent',
    borderRadius: 'var(--radius-md)',
    padding: '0 14px 0 42px',
    fontSize: '14px', fontFamily: 'var(--font-body)', color: 'var(--color-text)',
    boxSizing: 'border-box', outline: 'none',
    transition: 'border-color 150ms var(--ease), background-color 150ms var(--ease)',
  };

  return (
    <form onSubmit={handleLogin} className="at-animate-in" style={{
      background: 'var(--color-surface)',
      borderRadius: 'var(--radius-xl)',
      boxShadow: '0 30px 60px -15px rgba(0,0,0,0.45)',
      width: '100%',
      maxWidth: '440px',
      padding: '40px 36px',
      boxSizing: 'border-box',
      border: '1px solid rgba(255,255,255,0.06)',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
        <div style={{
          width: 46, height: 46, borderRadius: '12px', background: 'var(--color-secondary-gradient)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '20px', flexShrink: 0
        }}>A</div>
        <div>
          <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', letterSpacing: '-0.01em' }}>Welcome back</h1>
          <p style={{ margin: '2px 0 0', fontSize: '13px', color: 'var(--color-text-muted)' }}>Sign in to your AcadTrack administration</p>
        </div>
      </div>

      {/* Administration badge */}
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: '6px',
        background: 'var(--color-primary-soft)', color: 'var(--color-primary)',
        borderRadius: '999px', padding: '6px 14px', marginBottom: '22px',
        fontSize: '12px', fontWeight: 700, letterSpacing: '0.03em',
      }}>
        <ShieldCheck size={14} strokeWidth={2.5} /> ADMINISTRATION
      </div>

      {/* Email */}
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--color-text)', marginBottom: '6px' }}>Username</label>
        <div style={fieldWrapStyle}>
          <Mail size={17} style={iconStyle} />
          <input
            type="email"
            placeholder="example@kdu.ac.lk"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            style={inputStyle}
            onFocus={(e) => { e.target.style.borderColor = 'var(--color-primary)'; e.target.style.background = 'var(--color-surface)'; }}
            onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'var(--color-surface-muted)'; }}
          />
        </div>
      </div>

      {/* Password */}
      <div style={{ marginBottom: '18px' }}>
        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--color-text)', marginBottom: '6px' }}>Password</label>
        <div style={fieldWrapStyle}>
          <Lock size={17} style={iconStyle} />
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            style={{ ...inputStyle, paddingRight: '42px' }}
            onFocus={(e) => { e.target.style.borderColor = 'var(--color-primary)'; e.target.style.background = 'var(--color-surface)'; }}
            onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'var(--color-surface-muted)'; }}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="at-focusable"
            style={{
              position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)',
              background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-faint)',
              padding: '6px', display: 'flex', borderRadius: 'var(--radius-sm)'
            }}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: '8px',
          color: 'var(--color-danger)', fontSize: '13px', background: 'var(--color-danger-soft)',
          border: '1px solid rgba(220,38,38,0.2)', borderRadius: 'var(--radius-md)',
          padding: '10px 12px', marginBottom: '16px', lineHeight: 1.4
        }}>
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
          {error}
        </div>
      )}

      {/* Sign in */}
      <Button type="submit" variant="cta" fullWidth loading={loading} style={{ borderRadius: '999px', height: '46px' }}>
        {loading ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
};

export default GroupComponent;
