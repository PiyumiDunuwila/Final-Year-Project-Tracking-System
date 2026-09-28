import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, updateDoc, getDocs, collection, query, where, addDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Mail, Lock, Eye, EyeOff, AlertCircle, GraduationCap, Briefcase } from 'lucide-react';
import Button from '../components/ui/Button';

const StudentLogin = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const addWelcomeNotification = async (uid) => {
    try {
      const notifSnap = await getDocs(
        query(collection(db, 'Notifications'), where('studentId', '==', uid))
      );
      if (notifSnap.empty) {
        await addDoc(collection(db, 'Notifications'), {
          studentId: uid,
          title: 'Welcome to AcadTrack',
          message: 'Your account is active. Submit your Appendix 1 to begin your project.',
          type: 'info',
          read: false,
          createdAt: new Date(),
          time: 'Now'
        });
      }
    } catch (err) {
      console.error('Notification error:', err);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.includes('@kdu.ac.lk')) {
      setError('Please use your KDU email (e.g. 40-bit-0007@kdu.ac.lk)');
      return;
    }

    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      const userDoc = await getDoc(doc(db, 'users', user.uid));

      if (userDoc.exists()) {
        const userData = userDoc.data();

        // Admin login — no email verification check needed
        if (userData.role === 'admin') {
          navigate('/admin/dashboard');
          return;
        }

        // Check email verified for non-admin users
        if (!user.emailVerified) {
          setError('Please verify your email first. Check your inbox!');
          await auth.signOut();
          setLoading(false);
          return;
        }

        // Update status to Active if Unverified
        if (userData.status === 'Unverified') {
          await updateDoc(doc(db, 'users', user.uid), { status: 'Active' });
          userData.status = 'Active';
        }

        // Check if deleted
        if (userData.status === 'Deleted') {
          setError('This account has been deleted.');
          await auth.signOut();
          setLoading(false);
          return;
        }

        // Student login
        if (activeTab === 'student') {
          if (userData.role === 'student') {
            await addWelcomeNotification(user.uid);
            if (!userData.passwordChanged) {
              navigate('/student/change-password');
            } else {
              navigate('/student/dashboard');
            }
          } else {
            setError('This account is not a student account.');
            await auth.signOut();
          }
        }

        // Staff login
        else {
          if (userData.role === 'staff' || userData.role === 'lecturer' || userData.role === 'hod' || userData.role === 'ipa') {
            if (!userData.passwordChanged) {
              navigate('/student/change-password');
            } else {
              navigate('/staff/dashboard');
            }
          } else {
            setError('This account is not a staff account.');
            await auth.signOut();
          }
        }

      } else {
        setError('Account not found. Please contact admin.');
        await auth.signOut();
      }
    } catch (err) {
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Incorrect email or password.');
      } else if (err.code === 'auth/user-not-found') {
        setError('Account not found.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many attempts. Please try again later.');
      } else {
        setError('Login failed. Please try again.');
      }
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
    <div style={{
      width: '100%', minHeight: '100vh',
      background: 'radial-gradient(1100px 520px at 15% -10%, #124a70 0%, transparent 60%), linear-gradient(165deg, #0B3B5C 0%, #082B44 60%, #061F32 100%)',
      display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '20px',
      boxSizing: 'border-box',
    }}>
      <div className="at-animate-in" style={{
        background: 'var(--color-surface)', borderRadius: 'var(--radius-xl)',
        boxShadow: '0 30px 60px -15px rgba(0,0,0,0.45)',
        width: '100%', maxWidth: '440px',
        padding: '40px 36px',
        boxSizing: 'border-box',
        border: '1px solid rgba(255,255,255,0.06)',
      }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '26px' }}>
          <div style={{
            width: 46, height: 46, borderRadius: '12px', background: 'var(--color-secondary-gradient)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '20px', flexShrink: 0
          }}>
            A
          </div>
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', letterSpacing: '-0.01em' }}>
              Welcome back
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: '13px', color: 'var(--color-text-muted)' }}>
              Sign in to your AcadTrack account
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex', borderRadius: 'var(--radius-md)', padding: '4px',
          background: 'var(--color-surface-muted)', marginBottom: '22px', gap: '4px'
        }}>
          {[
            { key: 'student', label: 'Student', icon: GraduationCap },
            { key: 'staff', label: 'Academic Staff', icon: Briefcase },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => { setActiveTab(tab.key); setError(''); }}
                className="at-focusable"
                style={{
                  flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
                  padding: '9px 10px', fontSize: '13px', fontWeight: 700,
                  borderRadius: 'var(--radius-sm)', border: 'none', cursor: 'pointer',
                  background: active ? 'var(--color-surface)' : 'transparent',
                  color: active ? 'var(--color-primary)' : 'var(--color-text-muted)',
                  boxShadow: active ? 'var(--shadow-sm)' : 'none',
                  transition: 'all 150ms var(--ease)',
                }}
              >
                <Icon size={15} strokeWidth={2.2} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Form */}
        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--color-text)', marginBottom: '6px' }}>
              University email
            </label>
            <div style={fieldWrapStyle}>
              <Mail size={17} style={iconStyle} />
              <input
                type="email" placeholder="example@kdu.ac.lk" value={email}
                onChange={(e) => setEmail(e.target.value)} required
                autoComplete="email"
                style={inputStyle}
                onFocus={(e) => { e.target.style.borderColor = 'var(--color-primary)'; e.target.style.background = 'var(--color-surface)'; }}
                onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'var(--color-surface-muted)'; }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--color-text)', marginBottom: '6px' }}>
              Password
            </label>
            <div style={fieldWrapStyle}>
              <Lock size={17} style={iconStyle} />
              <input
                type={showPassword ? 'text' : 'password'} placeholder="Enter your password" value={password}
                onChange={(e) => setPassword(e.target.value)} required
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

          <Button type="submit" variant="cta" size="md" fullWidth loading={loading} style={{ borderRadius: '999px', height: '46px' }}>
            {loading ? 'Signing in…' : 'Sign In'}
          </Button>

          <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--color-text-muted)', marginTop: '18px' }}>
            Don't have an account?{' '}
            <span style={{ color: 'var(--color-primary)', fontWeight: 700, cursor: 'pointer' }}>Set up</span>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentLogin;
