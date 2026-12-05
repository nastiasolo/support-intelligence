import { FileText, Loader2, ShieldCheck } from 'lucide-react'
import { sampleTranscripts } from '../../data/sampleTranscripts'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'

// Must match MAX_TRANSCRIPT_LENGTH in backend/app/schemas.py.
const MAX_LENGTH = 20_000

interface TranscriptInputProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  isScanning: boolean
}

export function TranscriptInput({ value, onChange, onSubmit, isScanning }: TranscriptInputProps) {
  const canSubmit = value.trim().length > 0 && !isScanning

  return (
    <Card title="Customer support transcript" icon={<FileText className="h-4 w-4 text-slate-400" />}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500">Load a synthetic example:</span>
        {sampleTranscripts.map((sample) => (
          <button
            key={sample.id}
            onClick={() => onChange(sample.text)}
            disabled={isScanning}
            className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:border-blue-300 hover:text-blue-700"
          >
            {sample.title}
          </button>
        ))}
      </div>

      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={isScanning}
        maxLength={MAX_LENGTH}
        rows={14}
        placeholder={'Customer: I haven\'t received my payout.\nAI Agent: I cannot find your payout information.'}
        className="w-full resize-y rounded-lg border border-slate-300 p-3 font-mono text-sm leading-relaxed placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none disabled:bg-slate-50"
      />

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
          The transcript is scanned for personal data on our server first. It is not sent to OpenAI.
        </p>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400">
            {value.length.toLocaleString()} / {MAX_LENGTH.toLocaleString()}
          </span>
          <Button onClick={onSubmit} disabled={!canSubmit}>
            {isScanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {isScanning ? 'Scanning…' : 'Analyze Transcript'}
          </Button>
        </div>
      </div>
    </Card>
  )
}
