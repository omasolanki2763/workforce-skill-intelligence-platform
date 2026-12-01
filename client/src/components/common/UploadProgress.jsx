import { useJobProgress } from '../../hooks/useJobProgress';

/**
 * Displays a live progress bar for a background upload job.
 *
 * Usage:
 *   const [jobId, setJobId] = useState(null);
 *   // after POST returns 202:  setJobId(res.data.jobId)
 *   <UploadProgress jobId={jobId} onDone={(result) => console.log(result)} />
 */
export default function UploadProgress({ jobId, onDone }) {
  const { status, progress, message, result, error } = useJobProgress(jobId);

  if (!jobId || !status) return null;

  if (status === 'done' && result) {
    onDone?.(result);
  }

  const colors = {
    running: 'bg-blue-500',
    done: 'bg-emerald-500',
    error: 'bg-red-500',
    pending: 'bg-gray-400',
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 mt-4 space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-gray-700 truncate max-w-xs">{message || 'Processing...'}</span>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
          status === 'done' ? 'bg-emerald-100 text-emerald-700' :
          status === 'error' ? 'bg-red-100 text-red-700' :
          'bg-blue-100 text-blue-700'
        }`}>
          {status === 'done' ? 'Complete' : status === 'error' ? 'Failed' : `${progress}%`}
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
        <div
          className={`h-2 rounded-full transition-all duration-500 ${colors[status] || 'bg-blue-500'}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {status === 'done' && result && (
        <div className="text-xs text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2">
          Saved {result.savedCount} resume(s) across {result.totalJobs} job(s)
          {result.batchId && <span className="text-gray-400 ml-2">(batch: {result.batchId.slice(-8)})</span>}
        </div>
      )}

      {status === 'error' && (
        <div className="text-xs text-red-700 bg-red-50 rounded-lg px-3 py-2">
          {error || 'Processing failed. Check server logs.'}
        </div>
      )}
    </div>
  );
}
