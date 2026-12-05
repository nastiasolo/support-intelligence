import { Eye, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'

// Matches replacement labels such as <EMAIL_ADDRESS>.
const LABEL_PATTERN = /(<[A-Z_]+>)/g

/** Shows labels like <PERSON> as coloured chips so they are easy to spot. */
function HighlightedText({ text }: { text: string }) {
  // split() with a capture group keeps the labels in the result array.
  const parts = text.split(LABEL_PATTERN)
  return (
    <>
      {parts.map((part, index) => {
        if (!part.match(LABEL_PATTERN)) return <span key={index}>{part}</span>
        const isUncertain = part === '<UNCLASSIFIED_NUMBER>'
        return (
          <mark
            key={index}
            className={`rounded px-1 py-0.5 font-medium ${
              isUncertain ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
            }`}
          >
            {part}
          </mark>
        )
      })}
    </>
  )
}

interface AnonymizedTranscriptProps {
  text: string
  onChange: (text: string) => void
  disabled?: boolean
}

/**
 * Read-only highlighted view, with an option to edit. Editing lets the
 * reviewer remove anything the scanner missed. Edited text is scanned again
 * by the backend before analysis.
 */
export function AnonymizedTranscript({ text, onChange, disabled = false }: AnonymizedTranscriptProps) {
  const [isEditing, setIsEditing] = useState(false)

  const toggle = (
    <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => setIsEditing(!isEditing)} disabled={disabled}>
      {isEditing ? <Eye className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
      {isEditing ? 'Preview' : 'Edit'}
    </Button>
  )

  return (
    <Card title="Anonymized transcript" actions={toggle}>
      {isEditing ? (
        <>
          <textarea
            value={text}
            onChange={(event) => onChange(event.target.value)}
            rows={14}
            className="w-full resize-y rounded-lg border border-slate-300 p-3 font-mono text-sm leading-relaxed focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
          />
          <p className="mt-2 text-xs text-slate-500">
            Replace anything the scanner missed with a label such as &lt;PERSON&gt;. Your edited text
            is scanned again on the server before analysis.
          </p>
        </>
      ) : (
        <pre className="max-h-[28rem] overflow-auto rounded-lg bg-slate-50 p-3 font-mono text-sm leading-relaxed whitespace-pre-wrap text-slate-800">
          <HighlightedText text={text} />
        </pre>
      )}
    </Card>
  )
}
