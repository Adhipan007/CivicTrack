import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  MapPin,
  MessageSquare,
  Send,
  Trash2,
  Clock3,
  User as UserIcon,
  Sparkles,
  Shield,
  UserCog,
  MessageCircle,
  Compass,
  CalendarDays,
  History,
  ListChecks,
  Camera,
  AlertCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ErrorBanner, TableSkeleton } from '../../components/FeedbackStates';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { OverdueFlag, PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import {
  ActivityLogDTO,
  CategoryDTO,
  CommentDTO,
  PRIORITY_LABELS,
  REPORT_PRIORITIES,
  REPORT_STATUSES,
  ReportDTO,
  ReportPriority,
  ReportStatus,
  STATUS_LABELS,
  UserDTO,
  canAssignReport,
  canDeleteReportByResident,
  canEditReportByResident,
} from '../../shared/civicDomain';
import { categoryService, reportService, userService } from '../../services/civicService';
import { extractApiError } from '../../services/api';
import { formatDate, formatDateTime } from '../../utils/format';

export function ReportDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const locationState = useLocation().state as { justCreatedRef?: string } | null;

  const [report, setReport] = useState<ReportDTO | null>(null);
  const [comments, setComments] = useState<CommentDTO[]>([]);
  const [history, setHistory] = useState<ActivityLogDTO[]>([]);
  const [staffList, setStaffList] = useState<UserDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(
    locationState?.justCreatedRef
      ? `Report ${locationState.justCreatedRef} has been submitted and logged for review.`
      : null
  );

  // Staff workflow states
  const [selectedStaff, setSelectedStaff] = useState('');
  const [selectedPriority, setSelectedPriority] = useState<ReportPriority>('MEDIUM');
  const [selectedStatus, setSelectedStatus] = useState<ReportStatus>('OPEN');
  const [statusNote, setStatusNote] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  // Comment state
  const [commentText, setCommentText] = useState('');
  const [requestInfo, setRequestInfo] = useState(false);
  const [commentBusy, setCommentBusy] = useState(false);

  // Resident Edit & Delete state
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);

  const isAdmin = canAssignReport(user?.role);
  const isStaffOrAdmin = user?.role === 'STAFF' || user?.role === 'ADMIN';

  const loadAll = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [rep, cmts, hist] = await Promise.all([
        reportService.getById(id),
        reportService.getComments(id),
        reportService.getHistory(id),
      ]);
      setReport(rep);
      setComments(cmts);
      setHistory(hist);
      setSelectedStaff(rep.assignedStaffId ?? '');
      setSelectedPriority(rep.priority);
      setSelectedStatus(rep.status);
      setEditTitle(rep.title);
      setEditDescription(rep.description);
      setEditLocation(rep.location);
      setEditCategoryId(rep.categoryId);

      if (isAdmin) {
        const usersRes = await userService.list({ role: 'STAFF', status: 'ACTIVE', size: 50 });
        setStaffList(usersRes.content);
      } else {
        setStaffList([]);
      }
      if (user?.role !== 'STAFF') {
        const cats = await categoryService.list(true);
        setCategories(cats);
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to load report details.').message);
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, user?.role]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleAssign = async () => {
    if (!report || !selectedStaff) return;
    setActionBusy(true);
    setError(null);
    try {
      await reportService.assign(report.id, selectedStaff);
      setBannerMsg('Staff ownership updated.');
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Failed to assign staff.').message);
    } finally {
      setActionBusy(false);
    }
  };

  const handlePriority = async () => {
    if (!report) return;
    setActionBusy(true);
    setError(null);
    try {
      await reportService.updatePriority(report.id, selectedPriority);
      setBannerMsg(`Priority updated to ${PRIORITY_LABELS[selectedPriority]}.`);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update priority.').message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!report) return;
    setActionBusy(true);
    setError(null);
    try {
      await reportService.updateStatus(report.id, selectedStatus, statusNote.trim() || undefined);
      setStatusNote('');
      setBannerMsg(`Status updated to ${STATUS_LABELS[selectedStatus]}.`);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update status.').message);
    } finally {
      setActionBusy(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!report || !commentText.trim() || commentBusy) return;
    setCommentBusy(true);
    setError(null);
    try {
      await reportService.addComment(report.id, {
        message: commentText.trim(),
        requestInformation: isStaffOrAdmin ? requestInfo : false,
      });
      setCommentText('');
      setRequestInfo(false);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Failed to post message.').message);
    } finally {
      setCommentBusy(false);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!report) return;
    setActionBusy(true);
    setError(null);
    try {
      await reportService.update(report.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        location: editLocation.trim(),
        categoryId: editCategoryId,
      });
      setEditing(false);
      setBannerMsg('Report details updated.');
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Failed to save edits.').message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!report) return;
    setActionBusy(true);
    try {
      await reportService.remove(report.id);
      navigate(
        user?.role === 'ADMIN' ? '/admin/reports' : '/resident/reports',
        { replace: true }
      );
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete report.').message);
      setDeleteOpen(false);
    } finally {
      setActionBusy(false);
    }
  };

  const backHref =
    user?.role === 'ADMIN'
      ? '/admin/reports'
      : user?.role === 'STAFF'
      ? '/staff/reports'
      : '/resident/reports';

  const canResidentEdit =
    user && report ? user.role === 'ADMIN' || canEditReportByResident(report, user.id) : false;
  const canDelete =
    user && report ? user.role === 'ADMIN' || canDeleteReportByResident(report, user.id) : false;

  // Theme picks based on viewer role
  const theme = isAdmin
    ? { mesh: 'bg-mesh-royal', blobA: 'bg-indigo-400/40', blobB: 'bg-brand-400/40', chip: 'text-indigo-700' }
    : user?.role === 'STAFF'
    ? { mesh: 'bg-mesh-warm', blobA: 'bg-warn-400/40', blobB: 'bg-accent-400/40', chip: 'text-warn-700' }
    : { mesh: 'bg-mesh-cool', blobA: 'bg-brand-400/40', blobB: 'bg-accent-400/40', chip: 'text-brand-700' };

  return (
    <DashboardLayout
      title={report ? `${report.referenceNumber}` : 'Report Details'}
      breadcrumb="Reports / Issue Record"
      primaryAction={
        <Link
          to={backHref}
          className="btn btn-outline min-h-[44px] px-3.5 py-2 text-xs whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to list</span>
        </Link>
      }
    >
      {bannerMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-accent-200/80 bg-accent-50 px-4 py-3 text-sm text-accent-800 animate-fade-up"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-600" aria-hidden="true" />
          <span className="font-medium">{bannerMsg}</span>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}

      {loading && !report ? (
        <TableSkeleton rows={5} />
      ) : report ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* ── Left column ──────────────────────────────── */}
          <div className="space-y-6 lg:col-span-8">
            {/* Report summary card */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="relative overflow-hidden rounded-3xl border border-border bg-surface shadow-card"
            >
              {/* Colored header strip */}
              <div className="relative overflow-hidden p-5 sm:p-6">
                <div aria-hidden="true" className={`absolute inset-0 ${theme.mesh}`} />
                <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full blur-3xl animate-drift-blob ${theme.blobA}`}
                />
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full blur-3xl animate-drift-blob ${theme.blobB}`}
                  style={{ animationDelay: '3s' }}
                />

                <div className="relative flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-md bg-ink-900 px-2 py-0.5 font-mono font-semibold text-white">
                        {report.referenceNumber}
                      </span>
                      <span className="rounded-md bg-white/80 px-2 py-0.5 font-medium text-ink-700 backdrop-blur">
                        {report.categoryName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-ink-500">
                        <CalendarDays className="h-3 w-3" aria-hidden="true" />
                        Reported {formatDate(report.createdAt)}
                      </span>
                    </div>
                    <h2 className="mt-3 font-display text-xl font-bold tracking-tight text-ink-900 sm:text-2xl text-balance">
                      {report.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={report.status} />
                    <PriorityBadge priority={report.priority} />
                    {report.overdue && <OverdueFlag />}
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                {editing ? (
                  <form onSubmit={handleEditSave} className="space-y-4">
                    <div>
                      <label htmlFor="edit-title" className="block text-xs font-semibold text-ink-700">
                        Title
                      </label>
                      <input
                        id="edit-title"
                        type="text"
                        required
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="input mt-1.5"
                      />
                    </div>
                    {categories.length > 0 && (
                      <div>
                        <label htmlFor="edit-cat" className="block text-xs font-semibold text-ink-700">
                          Category
                        </label>
                        <select
                          id="edit-cat"
                          value={editCategoryId}
                          onChange={(e) => setEditCategoryId(e.target.value)}
                          className="input mt-1.5 appearance-none pr-8"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div>
                      <label htmlFor="edit-loc" className="block text-xs font-semibold text-ink-700">
                        Location
                      </label>
                      <input
                        id="edit-loc"
                        type="text"
                        required
                        value={editLocation}
                        onChange={(e) => setEditLocation(e.target.value)}
                        className="input mt-1.5"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-desc" className="block text-xs font-semibold text-ink-700">
                        Description
                      </label>
                      <textarea
                        id="edit-desc"
                        rows={4}
                        required
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="input mt-1.5 resize-y leading-relaxed"
                      />
                    </div>
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                      <button
                        type="button"
                        onClick={() => setEditing(false)}
                        className="btn btn-outline min-h-[44px] px-4 py-2 text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={actionBusy}
                        className="btn btn-primary min-h-[44px] px-4 py-2 text-xs"
                      >
                        Save Edits
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p className="text-sm leading-relaxed text-ink-700 whitespace-pre-line text-pretty">
                      {report.description}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border pt-4 text-xs text-ink-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-ink-400" aria-hidden="true" />
                        <span className="font-medium">{report.location}</span>
                      </span>
                      {report.latitude !== null && report.longitude !== null && (
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-ink-50 px-2 py-1 font-mono text-ink-600">
                          <Compass className="h-3 w-3" aria-hidden="true" />
                          {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}
                        </span>
                      )}
                    </div>

                    {(canResidentEdit || canDelete) && (
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                        {canResidentEdit && (
                          <button
                            type="button"
                            onClick={() => setEditing(true)}
                            className="btn btn-outline min-h-[44px] px-3.5 py-2 text-xs"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit Details</span>
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteOpen(true)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-danger-200 bg-danger-50 px-3.5 py-2 text-xs font-semibold text-danger-700 transition-colors hover:bg-danger-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete Report</span>
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* Photos */}
                {report.imageUrls.length > 0 && (
                  <div className="mt-6 border-t border-border pt-5">
                    <h3 className="flex items-center gap-2 font-display text-sm font-semibold tracking-tight text-ink-900">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-warn-50 text-warn-600">
                        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      Submitted Photographs
                    </h3>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {report.imageUrls.map((url, idx) => (
                        <motion.div
                          key={url}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.35, delay: idx * 0.06 }}
                          className="group relative overflow-hidden rounded-2xl border border-border bg-ink-100 shadow-soft"
                        >
                          <ImageWithFallback
                            src={url}
                            alt={`Issue photo ${idx + 1} for ${report.referenceNumber}`}
                            className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105"
                          />
                          <span className="absolute bottom-2 left-2 rounded-md bg-ink-950/70 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                            Photo {idx + 1}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.section>

            {/* ── Communication Thread ─────────────────────── */}
            <section className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold tracking-tight text-ink-900">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>Communication &amp; Clarifications</span>
                </h3>
                <span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold text-ink-600 tabular-nums">
                  {comments.length} {comments.length === 1 ? 'message' : 'messages'}
                </span>
              </div>

              {comments.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-ink-200 bg-ink-50/60 px-4 py-8 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-ink-400 shadow-soft animate-float-y">
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-medium text-ink-600">
                    No messages yet. Post a comment or respond to staff requests below.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {comments.map((cmt, i) => (
                    <motion.div
                      key={cmt.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.04 }}
                      className={`relative overflow-hidden rounded-2xl border p-4 ${
                        cmt.isClarificationRequest
                          ? 'border-warn-200/80 bg-warn-50/60 rail-left-warn'
                          : 'border-border bg-surface rail-left-brand'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-accent-600 text-[10px] font-bold text-white">
                            {cmt.senderName.slice(0, 1).toUpperCase()}
                          </span>
                          <span className="font-semibold text-ink-900">{cmt.senderName}</span>
                          <span className="rounded-md bg-ink-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-600">
                            {cmt.senderRole}
                          </span>
                          {cmt.isClarificationRequest && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-warn-200/80 bg-warn-100 px-2 py-0.5 text-[11px] font-semibold text-warn-800">
                              <AlertCircle className="h-3 w-3" aria-hidden="true" />
                              Clarification Requested
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-ink-400 tabular-nums">
                          <Clock3 className="h-3 w-3" aria-hidden="true" />
                          {formatDateTime(cmt.createdAt)}
                        </span>
                      </div>
                      <p className="mt-3 text-sm text-ink-700 whitespace-pre-line text-pretty">
                        {cmt.message}
                      </p>
                    </motion.div>
                  ))}
                </div>
              )}

              <form
                onSubmit={handlePostComment}
                className="space-y-3 rounded-2xl border border-border bg-gradient-to-b from-ink-50/60 to-surface p-4"
              >
                <label htmlFor="comment-input" className="block text-xs font-semibold text-ink-700">
                  {user?.role === 'RESIDENT'
                    ? report.status === 'AWAITING_INFORMATION'
                      ? 'Reply to staff clarification request'
                      : 'Add a note for municipal staff'
                    : 'Send message to resident'}
                </label>
                <textarea
                  id="comment-input"
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write your update or response..."
                  className="input resize-y leading-relaxed"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {isStaffOrAdmin ? (
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-warn-200/80 bg-warn-50/60 px-2.5 py-1.5 text-xs font-semibold text-warn-800">
                      <input
                        type="checkbox"
                        checked={requestInfo}
                        onChange={(e) => setRequestInfo(e.target.checked)}
                        className="h-4 w-4 rounded border-warn-300 accent-warn-600"
                      />
                      <span>Mark as clarification request (moves status to Awaiting Info)</span>
                    </label>
                  ) : (
                    <span />
                  )}

                  <button
                    type="submit"
                    disabled={commentBusy || !commentText.trim()}
                    className="btn btn-primary min-h-[44px] w-full px-4 py-2 text-xs sm:w-auto"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{commentBusy ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </div>
              </form>
            </section>

            {/* ── Activity Timeline ────────────────────────── */}
            <section className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold tracking-tight text-ink-900">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                    <History className="h-4 w-4" aria-hidden="true" />
                  </span>
                  Activity History
                </h3>
                <span className="inline-flex items-center gap-1 text-xs text-ink-400 tabular-nums">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {history.length} {history.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>

              <ol className="relative mt-5">
                <span
                  aria-hidden="true"
                  className="absolute left-[11px] top-1 bottom-1 w-px bg-gradient-to-b from-brand-200 via-border to-transparent"
                />
                <div className="space-y-5">
                  {history.map((act, i) => (
                    <motion.li
                      key={act.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.04 }}
                      className="relative flex gap-4 pl-1"
                    >
                      <span className="relative z-10 mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 border-brand-100 bg-surface shadow-soft">
                        <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink-900 text-pretty">
                            {act.description}
                          </p>
                          <p className="mt-0.5 inline-flex flex-wrap items-center gap-1.5 text-xs text-ink-500">
                            <UserIcon className="h-3 w-3" aria-hidden="true" />
                            {act.performedByName || 'System'}
                            {act.oldValue || act.newValue ? (
                              <span className="ml-1 inline-flex items-center gap-1 rounded-md bg-ink-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-700">
                                {act.oldValue ?? '—'} → {act.newValue ?? '—'}
                              </span>
                            ) : null}
                          </p>
                        </div>
                        <span className="shrink-0 whitespace-nowrap text-xs text-ink-400 tabular-nums">
                          {formatDateTime(act.createdAt)}
                        </span>
                      </div>
                    </motion.li>
                  ))}
                </div>
              </ol>
            </section>
          </div>

          {/* ── Right column ─────────────────────────────── */}
          <div className="space-y-6 lg:col-span-4">
            {/* Record summary */}
            <section className="rounded-3xl border border-border bg-surface p-5 shadow-card space-y-4">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold tracking-tight text-ink-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-100 text-ink-600">
                  <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                Record Summary
              </h3>
              <dl className="space-y-3 text-xs">
                {[
                  { label: 'Submitted by', value: report.residentName },
                  { label: 'Assigned Staff', value: report.assignedStaffName || 'Unassigned' },
                  { label: 'Target SLA Due', value: formatDate(report.dueDate), mono: true },
                  { label: 'Last Updated', value: formatDate(report.updatedAt), mono: true },
                  { label: 'Resolved At', value: formatDate(report.resolvedAt), mono: true },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-start justify-between gap-2 rounded-xl bg-gradient-to-b from-ink-50/60 to-surface px-3 py-2"
                  >
                    <dt className="font-medium text-ink-500">{row.label}</dt>
                    <dd
                      className={`text-right font-semibold text-ink-900 ${row.mono ? 'tabular-nums' : ''}`}
                    >
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Staff/Admin controls */}
            {isStaffOrAdmin && (
              <section className="relative overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
                <div className="relative overflow-hidden p-5">
                  <div aria-hidden="true" className={`absolute inset-0 ${theme.mesh}`} />
                  <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-30" />

                  <h3 className="relative flex items-center gap-2 font-display text-sm font-semibold tracking-tight text-ink-900">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-royal text-white shadow-glow">
                      {isAdmin ? (
                        <Shield className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <UserCog className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    {isAdmin ? 'Admin & Triage Controls' : 'Staff Triage Controls'}
                  </h3>
                </div>

                <div className="space-y-5 p-5">
                  {/* Assign (Admin only) */}
                  {isAdmin && (
                    <div className="space-y-2 border-b border-border pb-4">
                      <label
                        htmlFor="staff-assign-select"
                        className="block text-xs font-semibold text-ink-700"
                      >
                        Assign Staff Owner
                      </label>
                      <div className="flex gap-2">
                        <select
                          id="staff-assign-select"
                          value={selectedStaff}
                          onChange={(e) => setSelectedStaff(e.target.value)}
                          className="input min-h-[44px] flex-1 py-2 text-xs"
                        >
                          <option value="">Select staff...</option>
                          {staffList.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.fullName}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={actionBusy || !selectedStaff}
                          onClick={() => void handleAssign()}
                          className="btn btn-primary min-h-[44px] px-3.5 py-2 text-xs"
                        >
                          Assign
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Priority */}
                  <div className="space-y-2">
                    <label
                      htmlFor="staff-priority-select"
                      className="block text-xs font-semibold text-ink-700"
                    >
                      Priority Level
                    </label>
                    <div className="flex gap-2">
                      <select
                        id="staff-priority-select"
                        value={selectedPriority}
                        onChange={(e) => setSelectedPriority(e.target.value as ReportPriority)}
                        className="input min-h-[44px] flex-1 py-2 text-xs"
                      >
                        {REPORT_PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {PRIORITY_LABELS[p]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void handlePriority()}
                        className="btn btn-primary min-h-[44px] px-3.5 py-2 text-xs"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  {/* Status transition */}
                  <form
                    onSubmit={handleStatusUpdate}
                    className="space-y-3 border-t border-border pt-4"
                  >
                    <div>
                      <label
                        htmlFor="staff-status-select"
                        className="block text-xs font-semibold text-ink-700"
                      >
                        Workflow Status
                      </label>
                      <select
                        id="staff-status-select"
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value as ReportStatus)}
                        className="input mt-1.5 min-h-[44px] py-2 text-xs"
                      >
                        {REPORT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="staff-status-note"
                        className="block text-xs font-semibold text-ink-700"
                      >
                        Progress / Resolution note
                      </label>
                      <textarea
                        id="staff-status-note"
                        rows={2}
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                        placeholder="Optional note recorded on activity log..."
                        className="input mt-1.5 resize-y text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={actionBusy}
                      className="btn btn-primary min-h-[44px] w-full px-4 py-2 text-xs"
                    >
                      {actionBusy ? 'Updating...' : 'Update Report Status'}
                    </button>
                  </form>
                </div>
              </section>
            )}
          </div>
        </div>
      ) : null}

      <ConfirmModal
        open={deleteOpen}
        title="Delete Issue Report"
        description={`Are you sure you want to permanently delete ${report?.referenceNumber}? This action cannot be undone.`}
        confirmLabel="Delete Report"
        destructive
        busy={actionBusy}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteOpen(false)}
      />
    </DashboardLayout>
  );
}