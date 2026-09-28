import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { updatePassword } from 'firebase/auth';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { Info, AlertCircle, Check } from 'lucide-react';
import Button from '../components/ui/Button';

const ChangePassword = () => {
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!/[A-Z]/.test(newPassword)) {
      setError('Password must contain at least one uppercase letter.');
      return;
    }
    if (!/[0-9]/.test(newPassword)) {
      setError('Password must contain at least one number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const user = auth.currentUser;

      await updatePassword(user, newPassword);

      await updateDoc(doc(db, 'users', user.uid), {
        passwordChanged: true,
        tempPassword: null,
      });

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.data();

      if (userData.role === 'student') {
        navigate('/student/dashboard');
      } else {
        navigate('/staff/dashboard');
      }

    } catch (err) {
      if (err.code === 'auth/requires-recent-login') {
        setError('Session expired. Please login again.');
      } else {
        setError('Failed to change password. Please try again.');
      }
    }
    setLoading(false);
  };

  const handleCancel = async () => {
    await auth.signOut();
    navigate('/login');
  };

  const inputStyle = {
    width: '100%', height: '42px', background: 'var(--color-surface-muted)',
    border: '1.5px solid transparent', borderRadius: 'var(--radius-md)', padding: '0 12px',
    fontSize: '14px', fontFamily: 'var(--font-body)', color: 'var(--color-text)',
    boxSizing: 'border-box', outline: 'none'
  };

  const rule = (met, text) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: met ? 'var(--color-success)' : 'var(--color-text-faint)', marginTop: '4px' }}>
      <Check size={13} strokeWidth={3} />{text}
    </div>
  );

  return (
    <div style={{
      width: '100%', minHeight: '100vh',
      background: 'radial-gradient(1100px 520px at 15% -10%, #124a70 0%, transparent 60%), linear-gradient(165deg, #0B3B5C 0%, #082B44 60%, #061F32 100%)',
      display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '20px',
      boxSizing: 'border-box'
    }}>
      <div style={{
        background: 'var(--color-surface)', borderRadius: 'var(--radius-xl)',
        boxShadow: '0 30px 60px -15px rgba(0,0,0,0.45)',
        width: '100%', maxWidth: '450px',
        padding: '36px 34px', boxSizing: 'border-box',
        border: '1px solid rgba(255,255,255,0.06)',
      }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '22px' }}>
          <div style={{
            width: 42, height: 42, borderRadius: '11px', background: 'var(--color-secondary-gradient)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '18px', flexShrink: 0
          }}>A</div>
          <div>
            <div style={{ fontSize: '21px', fontWeight: 700, color: 'var(--color-text)', fontFamily: 'var(--font-heading)' }}>
              Change Password
            </div>
            <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
              Please set a new password to continue.
            </div>
          </div>
        </div>

        {/* Info box */}
        <div style={{ display: 'flex', gap: '8px', background: 'var(--color-info-soft)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '10px 14px', marginBottom: '20px', fontSize: '13px', color: 'var(--color-text)' }}>
          <Info size={16} color="var(--color-info)" style={{ flexShrink: 0, marginTop: '1px' }} />
          Your account was created by the admin. Please set a new password to secure your account.
        </div>

        <form onSubmit={handleSubmit}>

          {/* New Password */}
          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--color-text)', marginBottom: '6px' }}>
              New Password
            </label>
            <input
              type="password"
              placeholder="Min 8 chars, 1 uppercase, 1 number"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              style={inputStyle}
            />
          </div>

          {/* Confirm Password */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--color-text)', marginBottom: '6px' }}>
              Confirm Password
            </label>
            <input
              type="password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              style={inputStyle}
            />
          </div>

          {/* Password rules */}
          <div style={{ background: 'var(--color-surface-muted)', borderRadius: 'var(--radius-md)', padding: '12px 14px', marginBottom: '16px', fontSize: '12.5px', color: 'var(--color-text-muted)' }}>
            Password must:
            {rule(newPassword.length >= 8, 'Be at least 8 characters')}
            {rule(/[A-Z]/.test(newPassword), 'Contain uppercase letter')}
            {rule(/[0-9]/.test(newPassword), 'Contain a number')}
            {rule(!!newPassword && newPassword === confirmPassword, 'Passwords match')}
          </div>

          {/* Error */}
          {error && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', color: 'var(--color-danger)', fontSize: '13px', background: 'var(--color-danger-soft)', border: '1px solid rgba(220,38,38,0.2)', borderRadius: 'var(--radius-md)', padding: '10px 12px', marginBottom: '14px' }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />{error}
            </div>
          )}

          {/* Buttons */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <Button type="button" variant="secondary" style={{ flex: 1, borderRadius: '999px' }} onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="submit" variant="cta" style={{ flex: 1, borderRadius: '999px' }} loading={loading}>
              {loading ? 'Saving…' : 'Set New Password'}
            </Button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default ChangePassword;
