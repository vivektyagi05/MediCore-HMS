import { useEffect, useState } from "react";
import { Clock, Play, RefreshCw, RotateCcw, ServerCog, XCircle } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { getApiErrorMessage } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import MetricCard from "../../components/ui/MetricCard";
import Pagination from "../../components/ui/Pagination";
import SectionHeader from "../../components/ui/SectionHeader";
import StatusBadge from "../../components/ui/StatusBadge";
import EmptyState from "../../components/shared/EmptyState";
import ErrorState from "../../components/shared/ErrorState";
import Loader from "../../components/ui/Loader";

const JOB_TABS = [
  { key: "", label: "All Jobs" },
  { key: "pending", label: "Pending" },
  { key: "processing", label: "Processing" },
  { key: "completed", label: "Completed" },
  { key: "failed", label: "Failed" },
  { key: "dead_letter", label: "Dead Letter" },
];

const JOB_TONE = {
  pending: "warning",
  processing: "info",
  completed: "success",
  failed: "danger",
  dead_letter: "neutral",
  success: "success",
  running: "info",
  timed_out: "warning",
};

export default function AdminJobs() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [jobType, setJobType] = useState("automation.sweep");
  const [broadcastTitle, setBroadcastTitle] = useState("");

  const load = async (nextPage = page, nextStatus = statusFilter) => {
    setLoading(true);
    setError("");
    try {
      const res = await adminApi.getJobs({
        page: nextPage,
        limit: 15,
        status: nextStatus || undefined,
      });
      setData(res.data || null);
    } catch (err) {
      setError(getApiErrorMessage(err) || "Failed to load background jobs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page, statusFilter);
  }, [page, statusFilter]);

  const handleEnqueue = async (e) => {
    e.preventDefault();
    if (isBusy) return;
    setIsBusy(true);
    try {
      const payload =
        jobType === "notification.broadcast"
          ? { title: broadcastTitle.trim() || "System Operations Notice", targetRole: "staff" }
          : {};
      const res = await adminApi.enqueueJob({ jobType, payload });
      toast.success(res.message || "Job enqueued");
      setBroadcastTitle("");
      await load(1, statusFilter);
      setPage(1);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleProcessBatch = async () => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      const res = await adminApi.processJobsNow();
      toast.success(res.message || "Batch processed");
      await load(page, statusFilter);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleTriggerCron = async (jobName) => {
    if (busyId) return;
    setBusyId(jobName);
    try {
      const res = await adminApi.triggerCronJob(jobName);
      toast.success(res.message || `Executed ${jobName}`);
      await load(page, statusFilter);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  const handleJobAction = async (id, action) => {
    if (busyId) return;
    setBusyId(id);
    try {
      const res = action === "retry" ? await adminApi.retryJob(id) : await adminApi.cancelJob(id);
      toast.success(res.message || `Job ${action} succeeded`);
      await load(page, statusFilter);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  if (loading && !data) return <Loader label="Loading background jobs & scheduler state..." />;
  if (error && !data) return <ErrorState description={error} onRetry={() => load(page, statusFilter)} />;

  const summary = data?.summary || {};
  const jobs = data?.jobs || [];
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 };
  const crons = data?.registeredCrons || [];
  const cronStateMap = new Map((data?.schedulerStatus?.jobs || []).map((j) => [j.name, j]));
  const cronRuns = data?.recentCronRuns || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeader
          eyebrow="Background Workers & Automation"
          title="Background Jobs & Scheduled Workers"
          description="Monitor queued tasks, retry failed jobs, execute batch workers, and inspect distributed CronRunLog locks."
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => load(page, statusFilter)}>
            <RefreshCw size={15} /> Refresh
          </Button>
          <Button onClick={handleProcessBatch} isLoading={isBusy} disabled={isBusy}>
            <Play size={15} /> Process Pending Batch
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Pending Queue" value={summary.pending ?? 0} icon={Clock} />
        <MetricCard label="Processing" value={summary.processing ?? 0} icon={ServerCog} />
        <MetricCard label="Completed" value={summary.completed ?? 0} icon={Play} />
        <MetricCard label="Failed (Retrying)" value={summary.failed ?? 0} icon={RotateCcw} />
        <MetricCard label="Dead Letter" value={summary.dead_letter ?? 0} icon={XCircle} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.45fr_0.55fr]">
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <h2 className="text-base font-black text-slate-950">Background Job Queue</h2>
            <div className="flex flex-wrap gap-1.5">
              {JOB_TABS.map((tb) => (
                <button
                  key={tb.key || "all"}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tb.key);
                    setPage(1);
                  }}
                  className={`rounded-control px-3 py-1.5 text-xs font-bold transition ${
                    statusFilter === tb.key
                      ? "bg-teal-700 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {tb.label}
                </button>
              ))}
            </div>
          </div>

          {!jobs.length ? (
            <EmptyState
              title="No jobs match this filter"
              description="Enqueue an automation sweep or batch report on the right, or switch status filters."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {jobs.map((job) => (
                <div key={job._id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-950">{job.jobType}</span>
                      <StatusBadge tone={JOB_TONE[job.status] || "neutral"}>{job.status}</StatusBadge>
                      <span className="text-xs text-slate-600">
                        Attempts: {job.attempts}/{job.maxAttempts}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Run at: {new Date(job.runAt).toLocaleString()}
                      {job.completedAt ? ` · Finished: ${new Date(job.completedAt).toLocaleTimeString()}` : ""}
                    </p>
                    {job.lastError && (
                      <p className="mt-1 text-xs font-medium text-rose-700">{job.lastError}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {["failed", "dead_letter", "completed"].includes(job.status) && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyId === job._id}
                        onClick={() => handleJobAction(job._id, "retry")}
                      >
                        <RotateCcw size={13} /> Retry
                      </Button>
                    )}
                    {["pending", "failed"].includes(job.status) && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyId === job._id}
                        onClick={() => handleJobAction(job._id, "cancel")}
                      >
                        <XCircle size={13} /> Cancel
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {pagination.pages > 1 && (
            <Pagination
              className="mt-4"
              page={pagination.page}
              pages={pagination.pages}
              total={pagination.total}
              onPageChange={setPage}
            />
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-black text-slate-950">Enqueue Background Job</h2>
            <form onSubmit={handleEnqueue} className="mt-3 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Job Type</label>
                <select
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value)}
                  className="w-full rounded-control border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {(data?.allowedJobTypes || ["automation.sweep"]).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              {jobType === "notification.broadcast" && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Broadcast Title</label>
                  <input
                    value={broadcastTitle}
                    onChange={(e) => setBroadcastTitle(e.target.value)}
                    placeholder="Shift handover notice"
                    className="w-full rounded-control border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              )}
              <Button type="submit" className="w-full" isLoading={isBusy} disabled={isBusy}>
                Enqueue Job
              </Button>
            </form>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-black text-slate-950">Scheduled Worker Jobs</h2>
            <p className="mt-1 text-xs text-slate-600">
              Scheduler loop active: <strong>{data?.schedulerStatus?.enabled ? "Yes (worker/all)" : "Paused (web/disabled — manual trigger available)"}</strong>
            </p>
            <div className="mt-3 space-y-2">
              {crons.map((c) => {
                const st = cronStateMap.get(c.name) || {};
                return (
                  <div key={c.name} className="flex items-center justify-between gap-2 rounded-control border border-slate-200 px-3 py-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900">{c.name}</p>
                      <p className="text-slate-600">
                        Every {Math.round(c.everyMs / 60000)}m
                        {st.lastFinishedAt ? ` · Last: ${new Date(st.lastFinishedAt).toLocaleTimeString()}` : ""}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busyId === c.name}
                      onClick={() => handleTriggerCron(c.name)}
                    >
                      Run
                    </Button>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      <Card className="p-5">
        <h2 className="text-sm font-black text-slate-950">Recent CronRunLog Execution History</h2>
        {!cronRuns.length ? (
          <p className="mt-3 text-xs text-slate-600">No scheduled runs recorded yet. Click "Run" on any worker above.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-700">
                  <th className="py-2 pr-4 font-bold">Job Name</th>
                  <th className="py-2 pr-4 font-bold">Status</th>
                  <th className="py-2 pr-4 font-bold">Triggered By</th>
                  <th className="py-2 pr-4 font-bold">Started</th>
                  <th className="py-2 font-bold">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cronRuns.slice(0, 15).map((run) => (
                  <tr key={run._id}>
                    <td className="py-2 pr-4 font-mono font-semibold text-slate-900">{run.jobName}</td>
                    <td className="py-2 pr-4"><StatusBadge tone={JOB_TONE[run.status] || "neutral"}>{run.status}</StatusBadge></td>
                    <td className="py-2 pr-4 text-slate-700">{run.triggeredBy}</td>
                    <td className="py-2 pr-4 text-slate-600">{new Date(run.startedAt).toLocaleString()}</td>
                    <td className="py-2 text-slate-700">{run.durationMs != null ? `${run.durationMs}ms` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
