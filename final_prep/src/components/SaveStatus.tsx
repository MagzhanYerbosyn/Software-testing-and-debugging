import type { SaveState } from '../lib/useSaver'

export default function SaveStatus({ status, onRetry }: { status: SaveState; onRetry(): void }) {
  if (status === 'idle') return null
  if (status === 'error')
    return (
      <p role="alert" className="error">
        Could not save your result. <button className="link" onClick={onRetry}>Retry</button>
      </p>
    )
  return <p role="status" className="muted">{status === 'saving' ? 'Saving…' : 'Saved'}</p>
}
