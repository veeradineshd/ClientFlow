import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorState({
  title = 'Unable to load data',
  message = 'Something went wrong while communicating with the server.',
  onRetry,
}) {
  return (
    <div className="bg-white border border-red-200 rounded-xl p-8 text-center flex flex-col items-center justify-center">
      <div className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-3">
        <AlertCircle className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-[#1E293B]">{title}</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-md">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#14213D] hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Try Again
        </button>
      )}
    </div>
  );
}
