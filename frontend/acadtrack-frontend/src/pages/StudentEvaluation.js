import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { doc, getDoc, collection, onSnapshot, query, where } from 'firebase/firestore';
import Sidebar from '../components/ui/Sidebar';
import TopBar from '../components/ui/TopBar';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import {
  LayoutDashboard, User, Bell, ClipboardCheck, Award, MessageSquare, PenTool, Circle,
} from 'lucide-react';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/student/dashboard' },
  { key: 'profile', label: 'Profile', icon: User, path: '/student/profile' },
  { key: 'notifications', label: 'Notifications', icon: Bell, path: '/student/notifications' },
  { key: 'evaluation', label: 'Evaluation', icon: ClipboardCheck, path: '/student/evaluation' },
];

const STEP_TITLES = [
  { id: 1, title: 'Step 1 - Project Norm Submission' },
  { id: 2, title: 'Step 2 - Project Proposal' },
  { id: 3, title: 'Step 3 - Proposal Presentation' },
  { id: 4, title: 'Step 4 - PR1 Report Submission' },
  { id: 5, title: 'Step 5 - Monthly Progress Report (Jan - Mar)' },
  { id: 6, title: 'Step 6 - Progress Review 1' },
  { id: 7, title: 'Step 7 - Interim Report Submission' },
  { id: 8, title: 'Step 8 - Progress Review 2' },
  { id: 9, title: 'Step 9 - Monthly Report Submission (Apr - Jul)' },
];

const StudentEvaluation = () => {
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [steps, setSteps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let submissionUnsub = null;

    const authUnsub = auth.onAuthStateChanged((user) => {
      if (user) {
        getDoc(doc(db, 'users', user.uid)).then((snap) => {
          if (snap.exists()) setStudent(snap.data());
        });

        const q = query(collection(db, 'submissions'), where('studentId', '==', user.uid));
        submissionUnsub = onSnapshot(q, (snap) => {
          const submissions = {};
          snap.forEach((d) => {
            const data = d.data();
            submissions[data.step] = data;
          });

          setSteps(STEP_TITLES.map((s) => {
            const sub = submissions[s.id];
            return {
              id: s.id,
              title: s.title,
              submitted: !!sub,
              status: sub?.status || null,
              mark: sub && sub.mark != null && sub.mark !== '' ? sub.mark : null,
              coordinatorComment: sub?.coordinatorComment || '',
              signature: sub?.signature || null,
            };
          }));
          setLoading(false);
        });
      } else {
        navigate('/login');
      }
    });

    return () => {
      authUnsub();
      if (submissionUnsub) submissionUnsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const gradedSteps = steps.filter((s) => s.mark != null);
  const averageMark = gradedSteps.length
    ? Math.round(gradedSteps.reduce((sum, s) => sum + Number(s.mark), 0) / gradedSteps.length)
    : null;

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <Sidebar user={student} items={NAV_ITEMS} activeKey="evaluation" />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar
          title="Evaluation"
          subtitle="KDU Project Management System — Student"
          right={<Avatar name={student?.name} size={38} translucent />}
        />

        <div style={{ padding: '28px 32px', flex: 1 }}>
          <div style={{ fontSize: '19px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', marginBottom: '20px' }}>
            My marks &amp; feedback
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>Loading…</div>
          ) : (
            <>
              <Card style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
                <div style={{
                  width: 64, height: 64, borderRadius: 'var(--radius-lg)', flexShrink: 0,
                  background: 'var(--color-secondary-gradient)', color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Award size={28} strokeWidth={2} />
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                    Overall average
                  </div>
                  <div style={{ fontSize: '30px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--color-text)' }}>
                    {averageMark != null ? `${averageMark} / 100` : 'Not graded yet'}
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                    {gradedSteps.length} of 9 steps graded so far
                  </div>
                </div>
              </Card>

              {steps.map((step) => (
                <Card key={step.id} style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '50%', flexShrink: 0,
                        background: step.submitted ? 'var(--color-secondary-gradient)' : 'var(--color-surface-muted)',
                        color: step.submitted ? '#fff' : 'var(--color-text-faint)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 700,
                      }}>
                        {step.id}
                      </div>
                      <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text)' }}>{step.title}</div>
                    </div>
                    {step.status ? <Badge status={step.status} solid /> : <Badge tone="neutral" icon={Circle}>Not submitted</Badge>}
                  </div>

                  {step.submitted && (
                    <div style={{ marginLeft: '44px', marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{
                          width: 26, height: 26, borderRadius: 'var(--radius-sm)',
                          background: step.mark != null ? 'var(--color-warning-soft)' : 'var(--color-surface-muted)',
                          color: step.mark != null ? 'var(--color-warning)' : 'var(--color-text-faint)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                        }}>
                          <Award size={14} />
                        </div>
                        <span style={{ fontSize: '13px', color: 'var(--color-text)' }}>
                          {step.mark != null ? <><strong>Mark:</strong> {step.mark} / 100</> : <span style={{ color: 'var(--color-text-muted)' }}>Not yet graded</span>}
                        </span>
                      </div>

                      {step.coordinatorComment && (
                        <div style={{
                          display: 'flex', gap: '8px',
                          background: step.status === 'Approved' ? 'var(--color-success-soft)' : 'var(--color-danger-soft)',
                          border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)',
                          padding: '10px 14px', fontSize: '13px', color: 'var(--color-text)'
                        }}>
                          <MessageSquare size={15} style={{ flexShrink: 0, marginTop: '1px', color: 'var(--color-text-muted)' }} />
                          <span><strong>Feedback:</strong> {step.coordinatorComment}</span>
                        </div>
                      )}

                      {step.signature && (
                        <div style={{
                          display: 'flex', gap: '8px', alignItems: 'flex-start',
                          background: 'var(--color-surface-muted)', border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-md)', padding: '10px 14px', fontSize: '12px', color: 'var(--color-text-muted)'
                        }}>
                          <PenTool size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                          <span>
                            Signed by <strong style={{ color: 'var(--color-text)' }}>{step.signature.approverName}</strong> ({step.signature.approverRole}) on{' '}
                            {step.signature.signedAt?.toDate ? new Date(step.signature.signedAt.toDate()).toLocaleString() : ''}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentEvaluation;
