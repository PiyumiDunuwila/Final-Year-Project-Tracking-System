import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { doc, getDoc, collection, getDocs, updateDoc, addDoc } from 'firebase/firestore';
import API from '../api';
import VersionHistoryModal from '../components/VersionHistoryModal';
import SignatureModal from '../components/SignatureModal';
import Sidebar from '../components/ui/Sidebar';
import TopBar from '../components/ui/TopBar';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import {
  LayoutDashboard, Paperclip, History, AlertTriangle, Sparkles,
  RefreshCw, CheckCircle2, XCircle, PenTool, Pencil, MessageSquare,
} from 'lucide-react';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/staff/dashboard' },
];

const REJECTION_REASONS = [
  'Missing Section',
  'Weak Problem Statement',
  'Formatting',
  'Plagiarism Concern',
  'Other'
];

const StaffDashboard = () => {
  const navigate = useNavigate();
  const [staff, setStaff] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState({});
  const [reason, setReason] = useState({});
  const [mark, setMark] = useState({});
  const [success, setSuccess] = useState('');
  const [historyModal, setHistoryModal] = useState({ show: false, submissionId: null });
  const [signModal, setSignModal] = useState({ show: false, sub: null, status: null });
  const [expandedIntegrity, setExpandedIntegrity] = useState({});
  const [editingReview, setEditingReview] = useState({});
  const [digestStudentId, setDigestStudentId] = useState('');
  const [digestMonth, setDigestMonth] = useState(new Date().toISOString().slice(0, 7));
  const [digestResult, setDigestResult] = useState(null);
  const [digestLoading, setDigestLoading] = useState(false);
  const [digestError, setDigestError] = useState('');

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        fetchData(user);
      } else {
        navigate('/login');
      }
    });
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async (user) => {
    try {
      // Fetch staff profile
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) setStaff(userDoc.data());

      // Fetch all submissions
      const snap = await getDocs(collection(db, 'submissions'));
      const data = [];
      for (const docSnap of snap.docs) {
        const sub = { id: docSnap.id, ...docSnap.data() };
        // Get student name
        if (sub.studentId) {
          const studentDoc = await getDoc(doc(db, 'users', sub.studentId));
          if (studentDoc.exists()) {
            sub.studentName = studentDoc.data().name;
            sub.studentEmail = studentDoc.data().email;
          }
        }

        // Integrity checks (similarity / AI-text) live on the version subdoc
        // and are reviewer-gated server-side, so fetch via the backend API
        // rather than reading the subcollection directly — a student calling
        // this same endpoint would get these fields stripped from the response.
        if (sub.latestVersionId) {
          try {
            const versionsRes = await API.get(`/projects/${sub.id}/versions`);
            const latest = versionsRes.data.find(v => v.id === sub.latestVersionId);
            if (latest) {
              sub.similarityScore = latest.similarityScore;
              sub.similarityMatches = latest.similarityMatches;
              sub.aiTextScore = latest.aiTextScore;
              sub.aiTextJustification = latest.aiTextJustification;
            }
          } catch (err) {
            console.error('Failed to fetch integrity check for', sub.id, err.message);
          }
        }

        data.push(sub);
      }
      setSubmissions(data);
    } catch (err) {
      console.error('Error fetching data:', err);
    }
    setLoading(false);
  };

  const isReviewed = (sub) => sub.status === 'Approved' || sub.status === 'Rejected';

  const openEdit = (sub) => {
    setComment({ ...comment, [sub.id]: sub.comment || '' });
    setMark({ ...mark, [sub.id]: sub.mark ?? '' });
    setEditingReview({ ...editingReview, [sub.id]: true });
  };

  const handleReview = async (sub, status, typedSignature) => {
    const subId = sub.id;
    const studentId = sub.studentId;
    const reviewedAt = new Date();

    const signature = typedSignature ? {
      approverName: staff?.name || typedSignature,
      approverRole: staff?.role || staff?.activeRole || 'staff',
      typedSignature,
      documentHash: sub.fileHash || null,
      status,
      signedAt: reviewedAt
    } : null;

    const markValue = mark[subId] !== undefined && mark[subId] !== '' ? Number(mark[subId]) : null;

    try {
      await updateDoc(doc(db, 'submissions', subId), {
        status: status,
        comment: comment[subId] || '',
        coordinatorComment: comment[subId] || '',
        reviewedAt,
        ...(markValue !== null ? { mark: markValue } : {}),
        ...(signature ? { signature } : {})
      });

      // Mirror the review onto this submission's current version so the
      // version history keeps a per-version record of what was decided.
      if (sub.latestVersionId) {
        await updateDoc(doc(db, 'submissions', subId, 'versions', sub.latestVersionId), {
          status: status,
          comment: comment[subId] || '',
          rejectionReason: status === 'Rejected' ? (reason[subId] || '') : '',
          reviewedAt,
          ...(markValue !== null ? { mark: markValue } : {}),
          ...(signature ? { signature } : {})
        });
      }

      await addDoc(collection(db, 'Notifications'), {
        studentId: studentId,
        title: `Submission ${status}`,
        message: `Your submission has been ${status}.${comment[subId] ? ' Comment: ' + comment[subId] : ''}`,
        type: status === 'Approved' ? 'success' : 'error',
        read: false,
        createdAt: new Date(),
        time: 'Now'
      });

      setSuccess(`Submission ${status.toLowerCase()} successfully!`);
      setEditingReview((prev) => ({ ...prev, [subId]: false }));
      fetchData(auth.currentUser);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const requestReview = (sub, status) => {
    setSignModal({ show: true, sub, status });
  };

  const handleSignConfirm = (typedSignature) => {
    const { sub, status } = signModal;
    setSignModal({ show: false, sub: null, status: null });
    handleReview(sub, status, typedSignature);
  };

  const fetchDigest = async (force = false) => {
    if (!digestStudentId || !digestMonth) return;
    setDigestLoading(true);
    setDigestError('');
    if (force) setDigestResult(null);
    try {
      const res = await API.get(`/staff/students/${digestStudentId}/progress-summary`, {
        params: { month: digestMonth, ...(force ? { force: true } : {}) }
      });
      setDigestResult(res.data);
    } catch (err) {
      setDigestError(err.response?.data?.error || 'Failed to generate progress digest.');
    }
    setDigestLoading(false);
  };

  const inputBase = {
    borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border-strong)',
    fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--color-text)',
    background: 'var(--color-surface)', outline: 'none',
  };

  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <Sidebar user={staff} items={NAV_ITEMS} activeKey="dashboard" loginPath="/login" />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar
          title="Staff Dashboard"
          subtitle="KDU Project Management System — Academic Staff"
          right={<Avatar name={staff?.name} size={38} translucent />}
        />

        <div style={{ padding: '28px 32px', flex: 1 }}>

          <div style={{ fontSize: '19px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', marginBottom: '20px' }}>
            Student Submissions
          </div>

          {success && (
            <div style={{
              background: 'var(--color-success-soft)', border: '1px solid rgba(22,163,74,0.25)',
              borderRadius: 'var(--radius-md)', padding: '12px 16px',
              color: 'var(--color-success)', marginBottom: '16px', fontSize: '14px', fontWeight: 600
            }}>{success}</div>
          )}

          {/* AI-Generated Progress Summary */}
          {!loading && submissions.length > 0 && (
            <Card style={{ background: 'var(--color-accent-soft)', border: '1px solid rgba(37,99,235,0.25)', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '15px', fontWeight: 700, color: 'var(--color-text)', marginBottom: '12px' }}>
                <Sparkles size={17} color="var(--color-accent)" /> AI Progress Digest
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <select
                  value={digestStudentId}
                  onChange={(e) => { setDigestStudentId(e.target.value); setDigestResult(null); }}
                  style={{ ...inputBase, padding: '8px 12px' }}
                >
                  <option value="">Select student...</option>
                  {Array.from(new Map(submissions.filter(s => s.studentId).map(s => [s.studentId, s.studentName])).entries())
                    .map(([id, name]) => <option key={id} value={id}>{name || id}</option>)}
                </select>
                <input
                  type="month"
                  value={digestMonth}
                  onChange={(e) => { setDigestMonth(e.target.value); setDigestResult(null); }}
                  style={{ ...inputBase, padding: '8px 12px' }}
                />
                <Button
                  variant="cta" size="sm"
                  onClick={() => fetchDigest(false)}
                  disabled={!digestStudentId}
                  loading={digestLoading}
                >
                  Generate
                </Button>
                {digestResult && (
                  <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => fetchDigest(true)} disabled={digestLoading}>
                    Regenerate
                  </Button>
                )}
              </div>

              {digestError && <div style={{ color: 'var(--color-danger)', fontSize: '13px', marginTop: '10px' }}>{digestError}</div>}

              {digestResult && (
                <Card padding="14px 16px" style={{ marginTop: '14px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
                    {digestResult.commitCount} GitHub commit{digestResult.commitCount === 1 ? '' : 's'} found
                    {digestResult.note && ` — ${digestResult.note}`}
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--color-text)', whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                    {digestResult.summary}
                  </div>
                </Card>
              )}
            </Card>
          )}

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>Loading…</div>
          ) : submissions.length === 0 ? (
            <Card style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '40px' }}>No submissions yet.</Card>
          ) : (
            submissions.map((sub) => {
              const toneMap = {
                Approved: { bg: 'var(--color-success-soft)', border: 'rgba(22,163,74,0.3)' },
                Rejected: { bg: 'var(--color-danger-soft)', border: 'rgba(220,38,38,0.3)' },
                Submitted: { bg: 'var(--color-info-soft)', border: 'rgba(37,99,235,0.3)' },
                Pending: { bg: 'var(--color-warning-soft)', border: 'rgba(217,119,6,0.3)' },
              };
              const tone = toneMap[sub.status] || toneMap.Pending;

              return (
                <Card key={sub.id} style={{ background: tone.bg, border: `1px solid ${tone.border}`, marginBottom: '14px' }}>
                  {/* Submission Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '50%',
                        background: sub.status === 'Approved' ? 'var(--color-success)' : 'var(--color-secondary-gradient)',
                        color: 'white', display: 'flex', alignItems: 'center',
                        justifyContent: 'center', fontSize: '14px', fontWeight: 700, flexShrink: 0
                      }}>
                        {sub.status === 'Approved' ? <CheckCircle2 size={17} /> : sub.step}
                      </div>
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text)' }}>
                          {sub.studentName || 'Student'}
                        </div>
                        <div style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                          {sub.studentEmail || ''} — Step {sub.step}
                        </div>
                        {sub.submittedAt && (
                          <div style={{ fontSize: '11.5px', color: 'var(--color-text-faint)', marginTop: '2px' }}>
                            Submitted: {sub.submittedAt?.toDate ? new Date(sub.submittedAt.toDate()).toLocaleDateString() : ''}
                          </div>
                        )}
                      </div>
                    </div>

                    <Badge status={sub.status || 'Pending'} solid />
                  </div>

                  {/* PDF Link */}
                  {sub.fileUrl && (
                    <div style={{ marginLeft: '44px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span
                        onClick={() => window.open(sub.fileUrl, '_blank')}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--color-primary)', fontWeight: 600, cursor: 'pointer', fontSize: '13px' }}>
                        <Paperclip size={13} /> {sub.fileName || 'View uploaded file'}
                      </span>
                      <button
                        onClick={() => setHistoryModal({ show: true, submissionId: sub.id })}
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
                    </div>
                  )}

                  {/* Integrity checks — reviewer-only, never shown to students */}
                  {(sub.similarityScore > 0 || sub.aiTextScore != null) && (
                    <div style={{ marginLeft: '44px', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {sub.similarityScore > 0 && (
                          <button
                            onClick={() => setExpandedIntegrity({ ...expandedIntegrity, [sub.id]: !expandedIntegrity[sub.id] })}
                            className="at-focusable"
                            style={{ border: 'none', cursor: 'pointer', padding: 0, background: 'none' }}
                          >
                            <Badge tone={sub.similarityScore >= 0.35 ? 'danger' : 'warning'} icon={AlertTriangle}>
                              Similarity: {Math.round(sub.similarityScore * 100)}%
                            </Badge>
                          </button>
                        )}
                        {sub.aiTextScore != null && (
                          <button
                            onClick={() => setExpandedIntegrity({ ...expandedIntegrity, [sub.id]: !expandedIntegrity[sub.id] })}
                            className="at-focusable"
                            style={{ border: 'none', cursor: 'pointer', padding: 0, background: 'none' }}
                          >
                            <Badge tone="info" icon={Sparkles}>
                              AI-likelihood: {sub.aiTextScore}%
                            </Badge>
                          </button>
                        )}
                      </div>

                      {expandedIntegrity[sub.id] && (
                        <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                          {sub.similarityMatches?.length > 0 && (
                            <div style={{ marginBottom: '8px' }}>
                              <strong>Top matches:</strong>
                              {sub.similarityMatches.map((m, i) => (
                                <div key={i} style={{ marginTop: '4px', paddingLeft: '10px', borderLeft: '2px solid var(--color-border)' }}>
                                  {Math.round(m.score * 100)}% overlap with <strong>{m.matchedStudentName}</strong>'s {m.matchedFileName || 'submission'}
                                  {m.excerpt && <div style={{ fontStyle: 'italic', marginTop: '2px' }}>"…{m.excerpt}…"</div>}
                                </div>
                              ))}
                            </div>
                          )}
                          {sub.aiTextJustification && (
                            <div>
                              <strong>AI-likelihood note:</strong> {sub.aiTextJustification}
                            </div>
                          )}
                          <div style={{ marginTop: '6px', fontStyle: 'italic' }}>
                            Indicators only — not proof of misconduct. Use judgement.
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {(!isReviewed(sub) || editingReview[sub.id]) ? (
                    <>
                      {/* Comment Box */}
                      <div style={{ marginLeft: '44px', marginBottom: '12px' }}>
                        <textarea
                          placeholder="Add feedback comment..."
                          value={comment[sub.id] || ''}
                          onChange={(e) => setComment({ ...comment, [sub.id]: e.target.value })}
                          style={{
                            width: '100%', padding: '10px', ...inputBase,
                            resize: 'vertical', minHeight: '70px', boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      {/* Rejection Reason (only used if you reject) + optional mark */}
                      <div style={{ marginLeft: '44px', marginBottom: '12px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <select
                          value={reason[sub.id] || ''}
                          onChange={(e) => setReason({ ...reason, [sub.id]: e.target.value })}
                          style={{ ...inputBase, padding: '8px 12px', color: 'var(--color-text-muted)' }}
                        >
                          <option value="">Rejection reason (if rejecting)...</option>
                          {REJECTION_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          placeholder="Mark (optional)"
                          value={mark[sub.id] ?? ''}
                          onChange={(e) => setMark({ ...mark, [sub.id]: e.target.value })}
                          style={{ ...inputBase, width: '140px', padding: '8px 12px' }}
                        />
                      </div>

                      {/* Approve / Reject */}
                      <div style={{ marginLeft: '44px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <Button variant="success" size="sm" icon={CheckCircle2} onClick={() => requestReview(sub, 'Approved')}>
                          Approve
                        </Button>
                        <Button variant="danger" size="sm" icon={XCircle} onClick={() => requestReview(sub, 'Rejected')}>
                          Reject
                        </Button>
                        {isReviewed(sub) && (
                          <Button variant="ghost" size="sm" onClick={() => setEditingReview({ ...editingReview, [sub.id]: false })}>
                            Cancel
                          </Button>
                        )}
                      </div>
                    </>
                  ) : (
                    /* Already reviewed — read-only summary with an explicit Edit action */
                    <div style={{ marginLeft: '44px', marginBottom: '4px' }}>
                      {sub.comment && (
                        <div style={{
                          display: 'flex', gap: '8px',
                          background: 'var(--color-surface)', border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-md)', padding: '10px 14px',
                          marginBottom: '10px', fontSize: '13px', color: 'var(--color-text)'
                        }}>
                          <MessageSquare size={15} style={{ flexShrink: 0, marginTop: '1px', color: 'var(--color-text-muted)' }} />
                          <span><strong>Your feedback:</strong> {sub.comment}</span>
                        </div>
                      )}
                      {sub.mark != null && sub.mark !== '' && (
                        <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '10px' }}>
                          <strong style={{ color: 'var(--color-text)' }}>Mark:</strong> {sub.mark}
                        </div>
                      )}
                      <Button variant="secondary" size="sm" icon={Pencil} onClick={() => openEdit(sub)}>
                        Edit review
                      </Button>
                    </div>
                  )}

                  {/* Existing signature record for this submission's current version */}
                  {sub.signature && (
                    <div style={{
                      display: 'flex', gap: '8px', alignItems: 'flex-start',
                      marginLeft: '44px', marginTop: '10px', fontSize: '12px', color: 'var(--color-text-muted)',
                      background: 'var(--color-surface-muted)', border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)', padding: '8px 12px'
                    }}>
                      <PenTool size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>
                        Signed by <strong style={{ color: 'var(--color-text)' }}>{sub.signature.approverName}</strong> ({sub.signature.approverRole}) —{' '}
                        {sub.signature.signedAt?.toDate ? new Date(sub.signature.signedAt.toDate()).toLocaleString() : ''}
                        {sub.signature.documentHash && (
                          <div style={{ marginTop: '2px', fontFamily: 'monospace', fontSize: '11px' }}>
                            Hash: {sub.signature.documentHash.slice(0, 16)}…
                          </div>
                        )}
                      </span>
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

      <SignatureModal
        show={signModal.show}
        actionLabel={signModal.status === 'Rejected' ? 'Reject' : 'Approve'}
        expectedName={staff?.name || ''}
        onConfirm={handleSignConfirm}
        onCancel={() => setSignModal({ show: false, sub: null, status: null })}
      />
    </div>
  );
};

export default StaffDashboard;
