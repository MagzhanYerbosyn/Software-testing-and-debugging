import type { SaveState } from '../lib/useSaver'

export default function SaveStatus({ status, onRetry }: { status: SaveState; onRetry(): void }) {
  if (status === 'idle') return null
  if (status === 'error')
    return (
      <p role="alert" className="rounded-lg bg-fail-soft px-4 py-3 text-fail">
        Could not save your result. <button className="min-h-11 font-semibold underline" onClick={onRetry}>Retry</button>
      </p>
    )
  return <p role="status" className="text-sm text-muted">{status === 'saving' ? 'Saving…' : 'Saved'}</p>
}
