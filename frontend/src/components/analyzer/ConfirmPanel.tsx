import { Loader2, RotateCcw, Send } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../ui/Button'

interface ConfirmPanelProps {
  requiresManualReview: boolean
  isAnalyzing: boolean
  onConfirm: () => void
  onStartOver: () => void
}

/** The user must actively confirm before anything is sent to OpenAI. */
export function ConfirmPanel({ requiresManualReview, isAnalyzing, onConfirm, onStartOver }: ConfirmPanelProps) {
  const [isChecked, setIsChecked] = useState(false)

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={isChecked}
          disabled={isAnalyzing}
          onChange={(event) => setIsChecked(event.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-blue-600"
        />
        <span>
          I have read the anonymized transcript and confirm it contains no personal or sensitive
          information that should not be sent to OpenAI.
          {requiresManualReview && (
            <span className="mt-1 block font-medium text-amber-700">
              This scan was flagged for manual review. Please read the text carefully.
            </span>
          )}
        </span>
      </label>

      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onStartOver} disabled={isAnalyzing}>
          <RotateCcw className="h-4 w-4" />
          Start over
        </Button>
        <Button onClick={onConfirm} disabled={!isChecked || isAnalyzing}>
          {isAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {isAnalyzing ? 'Analyzing…' : 'Confirm and analyze'}
        </Button>
      </div>
    </div>
  )
}
