import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { doc, getDoc, collection, onSnapshot, query, where, getDocs } from 'firebase/firestore';
import API from '../api';
import VersionHistoryModal from '../components/VersionHistoryModal';
import Sidebar from '../components/ui/Sidebar';
import TopBar from '../components/ui/TopBar';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import {
  LayoutDashboard, User, Bell, ClipboardCheck, TrendingUp,
  Paperclip, History, Trash2, UploadCloud, Lock, MessageSquare,
  PenTool, AlarmClock, CircleAlert, CheckCircle2,
} from 'lucide-react';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/student/dashboard' },
  { key: 'profile', label: 'Profile', icon: User, path: '/student/profile' },
  { key: 'notifications', label: 'Notifications', icon: Bell, path: '/student/notifications' },
  { key: 'evaluation', label: 'Evaluation', icon: ClipboardCheck, path: '/student/evaluation' },
];

const StudentDashboard = () => {
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [steps, setSteps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [deadlines, setDeadlines] = useState([]);
  const [historyModal, setHistoryModal] = useState({ show: false, submissionId: null });

  useEffect(() => {
    let submissionUnsub = null;

    const authUnsub = auth.onAuthStateChanged((user) => {
      if (user) {
        fetchStudentProfile(user);
        fetchDeadlines();

        const q = query(
          collection(db, 'submissions'),
          where('studentId', '==', user.uid)
        );

        submissionUnsub = onSnapshot(q, (snap) => {
          const submissions = {};
          snap.forEach((d) => {
            const data = d.data();
            submissions[data.step] = { id: d.id, ...data };
          });

          setSteps([
            {
              id: 1,
              title: 'Step 1 - Project Norm Submission',
              description: 'Submit your project norm form (Appendix 1)',
              status: submissions[1]?.status || 'Pending',
              fileUrl: submissions[1]?.fileUrl || '',
              fileName: submissions[1]?.fileName || '',
              submissionId: submissions[1]?.id || '',
              coordinatorComment: submissions[1]?.coordinatorComment || '',
              signature: submissions[1]?.signature || null,
              submittedAt: submissions[1]?.submittedAt || null,
              locked: false,
            },
            {
              id: 2,
              title: 'Step 2 - Project Proposal',
              description: 'Upload and define your project proposal document.',
              status: submissions[2]?.status || 'Pending',
              fileUrl: submissions[2]?.fileUrl || '',
              fileName: submissions[2]?.fileName || '',
              submissionId: submissions[2]?.id || '',
              coordinatorComment: submissions[2]?.coordinatorComment || '',
              signature: submissions[2]?.signature || null,
              submittedAt: submissions[2]?.submittedAt || null,
              locked: submissions[1]?.status !== 'Approved',
            },
            {
              id: 3,
              title: 'Step 3 - Proposal Presentation',
              description: 'Present your project proposal to the panel.',
              status: submissions[3]?.status || 'Pending',
              fileUrl: submissions[3]?.fileUrl || '',
              fileName: submissions[3]?.fileName || '',
              submissionId: submissions[3]?.id || '',
              coordinatorComment: submissions[3]?.coordinatorComment || '',
              signature: submissions[3]?.signature || null,
              submittedAt: submissions[3]?.submittedAt || null,
              locked: submissions[2]?.status !== 'Approved',
            },
            {
              id: 4,
              title: 'Step 4 - PR1 Report Submission',
              description: 'Submit your Progress Review 1 report.',
              status: submissions[4]?.status || 'Pending',
              fileUrl: submissions[4]?.fileUrl || '',
              fileName: submissions[4]?.fileName || '',
              submissionId: submissions[4]?.id || '',
              coordinatorComment: submissions[4]?.coordinatorComment || '',
              signature: submissions[4]?.signature || null,
              submittedAt: submissions[4]?.submittedAt || null,
              locked: submissions[3]?.status !== 'Approved',
            },
            {
              id: 5,
              title: 'Step 5 - Monthly Progress Report (Jan - Mar)',
              description: 'Submit monthly progress reports for January to March.',
              status: submissions[5]?.status || 'Pending',
              fileUrl: submissions[5]?.fileUrl || '',
              fileName: submissions[5]?.fileName || '',
              submissionId: submissions[5]?.id || '',
              coordinatorComment: submissions[5]?.coordinatorComment || '',
              signature: submissions[5]?.signature || null,
              submittedAt: submissions[5]?.submittedAt || null,
              locked: submissions[4]?.status !== 'Approved',
            },
            {
              id: 6,
              title: 'Step 6 - Progress Review 1',
              description: 'Attend and complete Progress Review 1 viva.',
              status: submissions[6]?.status || 'Pending',
              fileUrl: submissions[6]?.fileUrl || '',
              fileName: submissions[6]?.fileName || '',
              submissionId: submissions[6]?.id || '',
              coordinatorComment: submissions[6]?.coordinatorComment || '',
              signature: submissions[6]?.signature || null,
              submittedAt: submissions[6]?.submittedAt || null,
              locked: submissions[5]?.status !== 'Approved',
            },
            {
              id: 7,
              title: 'Step 7 - Interim Report Submission',
              description: 'Submit your interim project report.',
              status: submissions[7]?.status || 'Pending',
              fileUrl: submissions[7]?.fileUrl || '',
              fileName: submissions[7]?.fileName || '',
              submissionId: submissions[7]?.id || '',
              coordinatorComment: submissions[7]?.coordinatorComment || '',
              signature: submissions[7]?.signature || null,
              submittedAt: submissions[7]?.submittedAt || null,
              locked: submissions[6]?.status !== 'Approved',
            },
            {
              id: 8,
              title: 'Step 8 - Progress Review 2',
              description: 'Attend and complete Progress Review 2 viva.',
              status: submissions[8]?.status || 'Pending',
              fileUrl: submissions[8]?.fileUrl || '',
              fileName: submissions[8]?.fileName || '',
              submissionId: submissions[8]?.id || '',
              coordinatorComment: submissions[8]?.coordinatorComment || '',
              signature: submissions[8]?.signature || null,
              submittedAt: submissions[8]?.submittedAt || null,
              locked: submissions[7]?.status !== 'Approved',
            },
            {
              id: 9,
              title: 'Step 9 - Monthly Report Submission (Apr - Jul)',
              description: 'Submit monthly progress reports for April to July.',
              status: submissions[9]?.status || 'Pending',
              fileUrl: submissions[9]?.fileUrl || '',
              fileName: submissions[9]?.fileName || '',
              submissionId: submissions[9]?.id || '',
              coordinatorComment: submissions[9]?.coordinatorComment || '',
              signature: submissions[9]?.signature || null,
              submittedAt: submissions[9]?.submittedAt || null,
              locked: submissions[8]?.status !== 'Approved',
            },
          ]);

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

  const fetchStudentProfile = async (user) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) setStudent(userDoc.data());
    } catch (err) {
      console.error('Error fetching profile:', err);
    }
  };

  const fetchDeadlines = async () => {
    try {
      const snap = await getDocs(collection(db, 'deadlines'));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setDeadlines(data);
    } catch (err) {
      console.error('Deadline fetch error:', err);
    }
  };

  const getDeadlineCountdown = (stepId) => {
    const dl = deadlines.find(d => d.step === stepId);
    if (!dl) return null;
    const now = new Date();
    const end = dl.deadline?.toDate ? dl.deadline.toDate() : new Date(dl.deadline);
    const diff = end - now;
    if (diff <= 0) return {
      text: `Deadline passed — ${dl.title}`,
      tone: 'danger', icon: CircleAlert
    };
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const urgent = days <= 3;
    return {
      text: `${dl.title} — ${days > 0 ? `${days} days ${hours} hrs` : `${hours} hrs`} remaining`,
      tone: urgent ? 'warning' : 'success', icon: AlarmClock
    };
  };

  const handleDelete = async (submissionId) => {
    if (!window.confirm('Are you sure you want to delete this submission?')) return;
    try {
      await API.delete(`/projects/submission/${submissionId}`);
      alert('✅ Submission deleted successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to delete submission.');
    }
  };

  const handleUpload = async (stepId, file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setUploadError('Please upload a PDF file only.');
      return;
    }
    setUploading(true);
    setUploadError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('step', stepId);
      const response = await API.post('/projects/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      console.log('Upload response:', response.data);
      alert('✅ File uploaded successfully! Waiting for coordinator review.');
    } catch (err) {
      setUploadError('Upload failed. Please try again.');
      console.error(err);
    }
    setUploading(false);
  };

  const getStepTone = (step) => {
    if (step.locked) return { bg: 'var(--color-surface-muted)', border: 'var(--color-border)' };
    if (step.status === 'Approved') return { bg: 'var(--color-success-soft)', border: 'rgba(22,163,74,0.35)' };
    if (step.status === 'Rejected') return { bg: 'var(--color-danger-soft)', border: 'rgba(220,38,38,0.3)' };
    if (step.status === 'Submitted') return { bg: 'var(--color-info-soft)', border: 'rgba(37,99,235,0.3)' };
    return { bg: 'var(--color-surface)', border: 'var(--color-border)' };
  };

  // Progress calculation
  const approvedCount = steps.filter(s => s.status === 'Approved').length;
  const progressPercent = steps.length ? Math.round((approvedCount / 9) * 100) : 0;

  const progressWidget = (
    <div style={{
      marginTop: '18px', background: 'var(--color-primary-soft)', borderRadius: 'var(--radius-md)', padding: '14px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 700, color: 'var(--color-primary)', marginBottom: '8px', letterSpacing: '0.04em' }}>
        <TrendingUp size={13} strokeWidth={2.5} /> MY PROGRESS
      </div>
      <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--color-primary)', marginBottom: '6px', fontFamily: 'var(--font-heading)' }}>
        {progressPercent}%
      </div>
      <div style={{ background: 'rgba(11,59,92,0.12)', borderRadius: '10px', height: '7px', overflow: 'hidden' }}>
        <div style={{ width: `${progressPercent}%`, height: '100%', background: 'var(--color-secondary-gradient)', borderRadius: '10px', transition: 'width 0.5s ease' }} />
      </div>
      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '6px' }}>
        {approvedCount} of 9 steps completed
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <Sidebar user={student} items={NAV_ITEMS} activeKey="dashboard" footer={progressWidget} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar
          title="Student Dashboard"
          subtitle="KDU Project Management System — Student"
          right={<Avatar name={student?.name} size={38} translucent />}
        />

        <div style={{ padding: '28px 32px', flex: 1 }}>
          <div style={{ fontSize: '19px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', marginBottom: '20px' }}>
            My project
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>Loading…</div>
          ) : (
            steps.map((step) => {
              const tone = getStepTone(step);
              const dl = getDeadlineCountdown(step.id);
              return (
                <Card
                  key={step.id}
                  padding="20px 24px"
                  style={{
                    background: tone.bg, border: `1px solid ${tone.border}`,
                    marginBottom: '14px', opacity: step.locked ? 0.65 : 1,
                    boxShadow: step.locked ? 'none' : 'var(--shadow-sm)',
                  }}
                >
                  {dl && (
                    <Badge tone={dl.tone} icon={dl.icon} style={{ marginBottom: '12px' }}>
                      {dl.text}
                    </Badge>
                  )}

                  {/* Step Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '50%',
                        background: step.status === 'Approved' ? 'var(--color-success)' : step.locked ? 'var(--color-border-strong)' : 'var(--color-secondary-gradient)',
                        color: 'white', display: 'flex', alignItems: 'center',
                        justifyContent: 'center', fontSize: '14px', fontWeight: 700, flexShrink: 0
                      }}>
                        {step.status === 'Approved' ? <CheckCircle2 size={17} /> : step.locked ? <Lock size={14} /> : step.id}
                      </div>
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text)' }}>{step.title}</div>
                        <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: '2px' }}>{step.description}</div>
                      </div>
                    </div>

                    {!step.locked && <Badge status={step.status} solid />}
                  </div>

                  {/* Step Details */}
                  {!step.locked && (
                    <div style={{ marginLeft: '44px', marginTop: '14px' }}>

                      {step.submittedAt && (
                        <div style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', marginBottom: '6px' }}>
                          Submitted by you — {step.submittedAt?.toDate ? new Date(step.submittedAt.toDate()).toLocaleDateString() : ''}
                        </div>
                      )}

                      {step.fileUrl && (
                        <div style={{ fontSize: '13px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <span
                            onClick={() => window.open(step.fileUrl, '_blank')}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--color-primary)', fontWeight: 600, cursor: 'pointer' }}
                          >
                            <Paperclip size={13} /> {step.fileName || 'View uploaded file'}
                          </span>
                          <button
                            onClick={() => setHistoryModal({ show: true, submissionId: step.submissionId })}
                            className="at-focusable"
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: '5px',
                              color: 'var(--color-text-muted)', fontSize: '12px', fontWeight: 600,
                              cursor: 'pointer', padding: '4px 10px',
                              border: '1px solid var(--color-border-strong)', borderRadius: 'var(--radius-sm)',
                              background: 'var(--color-surface)',
                            }}>
                            <History size={13} /> Version history
                          </button>
                          {step.status !== 'Approved' && (
                            <button
                              onClick={() => handleDelete(step.submissionId)}
                              className="at-focusable"
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: '5px',
                                color: 'var(--color-danger)', fontSize: '12px', fontWeight: 600,
                                cursor: 'pointer', padding: '4px 10px',
                                border: '1px solid rgba(220,38,38,0.3)', borderRadius: 'var(--radius-sm)',
                                background: 'var(--color-danger-soft)',
                              }}>
                              <Trash2 size={13} /> Delete
                            </button>
                          )}
                        </div>
                      )}

                      {step.coordinatorComment && (
                        <div style={{
                          display: 'flex', gap: '8px',
                          background: step.status === 'Approved' ? 'var(--color-success-soft)' : 'var(--color-danger-soft)',
                          border: `1px solid ${step.status === 'Approved' ? 'rgba(22,163,74,0.25)' : 'rgba(220,38,38,0.25)'}`,
                          borderRadius: 'var(--radius-md)', padding: '10px 14px',
                          marginBottom: '10px', fontSize: '13px', color: 'var(--color-text)'
                        }}>
                          <MessageSquare size={15} style={{ flexShrink: 0, marginTop: '1px', color: 'var(--color-text-muted)' }} />
                          <span><strong>Coordinator:</strong> {step.coordinatorComment}</span>
                        </div>
                      )}

                      {step.signature && (
                        <div style={{
                          display: 'flex', gap: '8px', alignItems: 'flex-start',
                          background: 'var(--color-surface-muted)', border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-md)', padding: '10px 14px',
                          marginBottom: '10px', fontSize: '12px', color: 'var(--color-text-muted)'
                        }}>
                          <PenTool size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                          <span>
                            Signed by <strong style={{ color: 'var(--color-text)' }}>{step.signature.approverName}</strong> ({step.signature.approverRole}) on{' '}
                            {step.signature.signedAt?.toDate ? new Date(step.signature.signedAt.toDate()).toLocaleString() : ''}
                            {step.signature.documentHash && (
                              <div style={{ marginTop: '2px', fontFamily: 'monospace', fontSize: '11px' }}>
                                Document hash: {step.signature.documentHash.slice(0, 16)}…
                              </div>
                            )}
                          </span>
                        </div>
                      )}

                      {step.status !== 'Approved' && (
                        <div style={{ marginTop: '10px' }}>
                          <input
                            type="file"
                            accept=".pdf"
                            id={`upload-step-${step.id}`}
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              if (e.target.files[0]) handleUpload(step.id, e.target.files[0]);
                            }}
                          />
                          <label htmlFor={`upload-step-${step.id}`} style={{
                            display: 'inline-flex', alignItems: 'center', gap: '8px',
                            padding: '9px 18px', background: uploading ? 'var(--color-text-faint)' : 'var(--color-secondary-gradient)',
                            color: 'white', borderRadius: 'var(--radius-md)', fontSize: '13px',
                            fontWeight: 700, cursor: uploading ? 'not-allowed' : 'pointer',
                          }}>
                            <UploadCloud size={15} /> {uploading ? 'Uploading…' : 'Upload PDF'}
                          </label>
                          {uploadError && (
                            <div style={{ color: 'var(--color-danger)', fontSize: '12px', marginTop: '6px' }}>{uploadError}</div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      </div>

      <VersionHistoryModal
        show={historyModal.show}
        submissionId={historyModal.submissionId}
        onClose={() => setHistoryModal({ show: false, submissionId: null })}
      />
    </div>
  );
};

export default StudentDashboard;
