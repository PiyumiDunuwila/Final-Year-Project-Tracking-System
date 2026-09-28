import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  LineChart, Line, ResponsiveContainer
} from 'recharts';
import AdminSidebar from '../components/AdminSidebar';
import TopBar from '../components/ui/TopBar';
import Card from '../components/ui/Card';
import API from '../api';
import { auth } from '../firebase';
import { useTheme } from '../context/ThemeContext';

// Recharts renders these as raw SVG attributes, not inline `style`, so CSS
// custom properties (var(--…)) won't resolve reliably here — the palette is
// mirrored as literal hex, kept in sync with global.css's --color-primary
// and --color-accent.
const CHART_COLOR = '#0B3B5C';
const CHART_COLOR_DARK = '#4E9FD1';
const CHART_COLOR_2 = '#2563EB';
const CHART_COLOR_2_DARK = '#60A5FA';
const CHART_DANGER = '#DC2626';
const CHART_DANGER_DARK = '#F87171';

const AdminAnalytics = () => {
  const { darkMode } = useTheme();
  const dm = (light, dark) => darkMode ? dark : light;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Wait for Firebase to finish restoring the session before calling the
    // API — on a hard page load (refresh, direct URL nav), auth.currentUser
    // can still be null for a moment, which makes the axios interceptor skip
    // attaching the token entirely and the request fails with "No token
    // provided" even though the user really is logged in.
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (!user) {
        setError('Not signed in.');
        setLoading(false);
        return;
      }
      API.get('/staff/analytics')
        .then(res => setData(res.data))
        .catch(err => setError(err.response?.data?.error || 'Failed to load analytics.'))
        .finally(() => setLoading(false));
    });
    return () => unsubscribe();
  }, []);

  const titleStyle = {
    fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', marginBottom: '16px'
  };
  const axisColor = dm('#64748B', '#94A3B8');
  const gridColor = dm('#E2E8F0', '#334155');
  const primary = dm(CHART_COLOR, CHART_COLOR_DARK);
  const accent = dm(CHART_COLOR_2, CHART_COLOR_2_DARK);
  const danger = dm(CHART_DANGER, CHART_DANGER_DARK);

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <AdminSidebar activePage="analytics" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar title="Analytics" subtitle="KDU Project Management System — HOD / Coordinator" />

        <div style={{ padding: '28px 32px', flex: 1 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>Loading…</div>
          ) : error ? (
            <div style={{ color: 'var(--color-danger)', background: 'var(--color-danger-soft)', border: '1px solid rgba(220,38,38,0.25)', borderRadius: 'var(--radius-md)', padding: '12px 16px' }}>{error}</div>
          ) : (
            <>
              <Card style={{ marginBottom: '20px' }}>
                <div style={titleStyle}>Completion Rate by Batch</div>
                {data.completionRateByBatch.length === 0 ? (
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>No student batch data yet.</div>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={data.completionRateByBatch}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                      <XAxis dataKey="batch" stroke={axisColor} />
                      <YAxis stroke={axisColor} unit="%" />
                      <Tooltip formatter={(v) => `${v}%`} />
                      <Legend />
                      <Bar dataKey="completionRate" name="Completion Rate" fill={primary} radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Card>

              <Card style={{ marginBottom: '20px' }}>
                <div style={titleStyle}>Mark Distribution</div>
                {data.markDistribution.every(b => b.count === 0) ? (
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>No marks recorded yet.</div>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={data.markDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                      <XAxis dataKey="range" stroke={axisColor} />
                      <YAxis stroke={axisColor} allowDecimals={false} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="count" name="Submissions" fill={accent} radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Card>

              <Card style={{ marginBottom: '20px' }}>
                <div style={titleStyle}>Most Common Rejection Reasons</div>
                {data.topRejectionReasons.length === 0 ? (
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>No rejections recorded yet.</div>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={data.topRejectionReasons} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                      <XAxis type="number" stroke={axisColor} allowDecimals={false} />
                      <YAxis dataKey="reason" type="category" width={150} stroke={axisColor} />
                      <Tooltip />
                      <Bar dataKey="count" name="Count" fill={danger} radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Card>

              <Card>
                <div style={titleStyle}>GitHub Activity Trend</div>
                <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '10px' }}>{data.githubActivityNote}</div>
                {data.githubActivityTrend.length === 0 ? (
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>No GitHub activity data yet — generate an AI Progress Digest for a student first.</div>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={data.githubActivityTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                      <XAxis dataKey="month" stroke={axisColor} />
                      <YAxis stroke={axisColor} allowDecimals={false} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="commits" name="Commits" stroke={primary} strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminAnalytics;
