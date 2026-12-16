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
} from 'lucide-react';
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

  return (
    <DashboardLayout
      title={report ? `${report.referenceNumber}` : 'Report Details'}
      breadcrumb="Reports / Issue Record"
      primaryAction={
        <Link
          to={backHref}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to list</span>
        </Link>
      }
    >
      {bannerMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{bannerMsg}</span>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}

      {loading && !report ? (
        <TableSkeleton rows={5} />
      ) : report ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left column: Report Summary, Photos, Communication, Timeline */}
          <div className="lg:col-span-8 space-y-6">
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900">
                      {report.referenceNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{report.categoryName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Reported {formatDate(report.createdAt)}</span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
                    {report.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={report.status} />
                  <PriorityBadge priority={report.priority} />
                  {report.overdue && <OverdueFlag />}
                </div>
              </div>

              {editing ? (
                <form onSubmit={handleEditSave} className="mt-5 space-y-4 border-t border-slate-200 pt-5">
                  <div>
                    <label htmlFor="edit-title" className="block text-xs font-medium text-slate-700">
                      Title
                    </label>
                    <input
                      id="edit-title"
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  {categories.length > 0 && (
                    <div>
                      <label htmlFor="edit-cat" className="block text-xs font-medium text-slate-700">
                        Category
                      </label>
                      <select
                        id="edit-cat"
                        value={editCategoryId}
                        onChange={(e) => setEditCategoryId(e.target.value)}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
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
                    <label htmlFor="edit-loc" className="block text-xs font-medium text-slate-700">
                      Location
                    </label>
                    <input
                      id="edit-loc"
                      type="text"
                      required
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-desc" className="block text-xs font-medium text-slate-700">
                      Description
                    </label>
                    <textarea
                      id="edit-desc"
                      rows={4}
                      required
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="min-h-[44px] rounded-md border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={actionBusy}
                      className="min-h-[44px] rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
                    >
                      Save Edits
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <p className="mt-4 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                    {report.description}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-200 pt-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>{report.location}</span>
                    </span>
                    {report.latitude !== null && report.longitude !== null && (
                      <span className="font-mono text-slate-500">
                        {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}
                      </span>
                    )}
                  </div>

                  {(canResidentEdit || canDelete) && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
                      {canResidentEdit && (
                        <button
                          type="button"
                          onClick={() => setEditing(true)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit Details</span>
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteOpen(true)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete Report</span>
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}

              {report.imageUrls.length > 0 && (
                <div className="mt-6 border-t border-slate-200 pt-5">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Submitted Photographs
                  </h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {report.imageUrls.map((url, idx) => (
                      <div key={url} className="overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                        <ImageWithFallback
                          src={url}
                          alt={`Issue photo ${idx + 1} for ${report.referenceNumber}`}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Communication Thread */}
            <section className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-900">
                  <MessageSquare className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span>Communication &amp; Clarifications</span>
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {comments.length} {comments.length === 1 ? 'message' : 'messages'}
                </span>
              </div>

              {comments.length === 0 ? (
                <p className="rounded-md border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                  No messages yet. Post a comment or respond to staff requests below.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 rounded-md border border-slate-200">
                  {comments.map((cmt) => (
                    <div
                      key={cmt.id}
                      className={`p-4 ${
                        cmt.isClarificationRequest ? 'bg-orange-50/50' : 'bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{cmt.senderName}</span>
                          <span className="text-slate-400" aria-hidden="true">·</span>
                          <span className="text-slate-600">{cmt.senderRole}</span>
                          {cmt.isClarificationRequest && (
                            <span className="rounded border border-orange-200 bg-orange-100 px-1.5 py-0.5 text-[11px] font-medium text-orange-800">
                              Clarification Requested
                            </span>
                          )}
                        </div>
                        <span className="text-slate-500 tabular-nums">
                          {formatDateTime(cmt.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-700 whitespace-pre-line">{cmt.message}</p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handlePostComment} className="space-y-3 pt-2">
                <label htmlFor="comment-input" className="block text-xs font-medium text-slate-700">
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
                  className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {isStaffOrAdmin ? (
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={requestInfo}
                        onChange={(e) => setRequestInfo(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-700"
                      />
                      <span>Mark as clarification request (moves status to Awaiting Info)</span>
                    </label>
                  ) : (
                    <span />
                  )}

                  <button
                    type="submit"
                    disabled={commentBusy || !commentText.trim()}
                    className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{commentBusy ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </div>
              </form>
            </section>

            {/* Activity Timeline */}
            <section className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Activity History
              </h3>
              <ol className="mt-4 divide-y divide-slate-200">
                {history.map((act) => (
                  <li key={act.id} className="flex flex-col gap-1.5 py-3 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                      <div>
                        <p className="font-medium text-slate-900">{act.description}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {act.performedByName || 'System'}
                          {act.oldValue || act.newValue
                            ? ` · ${act.oldValue ?? '—'} → ${act.newValue ?? '—'}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <span className="pl-6 sm:pl-0 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateTime(act.createdAt)}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* Right column: Metadata & Staff/Admin Operations */}
          <div className="lg:col-span-4 space-y-6">
            <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-sm">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Record Summary
              </h3>
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Submitted by</dt>
                  <dd className="font-medium text-slate-900">{report.residentName}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Assigned Staff</dt>
                  <dd className="font-medium text-slate-900">
                    {report.assignedStaffName || 'Unassigned'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Target SLA Due</dt>
                  <dd className="font-medium text-slate-900 tabular-nums">
                    {formatDate(report.dueDate)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Last Updated</dt>
                  <dd className="font-medium text-slate-900 tabular-nums">
                    {formatDate(report.updatedAt)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Resolved At</dt>
                  <dd className="font-medium text-slate-900 tabular-nums">
                    {formatDate(report.resolvedAt)}
                  </dd>
                </div>
              </dl>
            </section>

            {isStaffOrAdmin && (
              <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-5">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  {isAdmin ? 'Admin & Triage Controls' : 'Staff Triage Controls'}
                </h3>

                {/* Assign (Admin only) */}
                {isAdmin && (
                  <div className="space-y-2 border-b border-slate-200 pb-4">
                    <label htmlFor="staff-assign-select" className="block text-xs font-medium text-slate-700">
                      Assign Staff Owner
                    </label>
                    <div className="flex gap-2">
                      <select
                        id="staff-assign-select"
                        value={selectedStaff}
                        onChange={(e) => setSelectedStaff(e.target.value)}
                        className="min-h-[44px] flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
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
                        className="min-h-[44px] rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        Assign
                      </button>
                    </div>
                  </div>
                )}

                {/* Priority */}
                <div className="space-y-2">
                  <label htmlFor="staff-priority-select" className="block text-xs font-medium text-slate-700">
                    Priority Level
                  </label>
                  <div className="flex gap-2">
                    <select
                      id="staff-priority-select"
                      value={selectedPriority}
                      onChange={(e) => setSelectedPriority(e.target.value as ReportPriority)}
                      className="min-h-[44px] flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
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
                      className="min-h-[44px] rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                </div>

                {/* Status Transition */}
                <form onSubmit={handleStatusUpdate} className="space-y-3 border-t border-slate-200 pt-4">
                  <div>
                    <label htmlFor="staff-status-select" className="block text-xs font-medium text-slate-700">
                      Workflow Status
                    </label>
                    <select
                      id="staff-status-select"
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value as ReportStatus)}
                      className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                    >
                      {REPORT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="staff-status-note" className="block text-xs font-medium text-slate-700">
                      Progress / Resolution note
                    </label>
                    <textarea
                      id="staff-status-note"
                      rows={2}
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Optional note recorded on activity log..."
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="min-h-[44px] w-full rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                  >
                    {actionBusy ? 'Updating...' : 'Update Report Status'}
                  </button>
                </form>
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
