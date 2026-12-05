import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { ApiError, scanTranscript } from '../api/client'
import { AnonymizedTranscript } from '../components/analyzer/AnonymizedTranscript'
import { ConfirmPanel } from '../components/analyzer/ConfirmPanel'
import { PrivacySummary } from '../components/analyzer/PrivacySummary'
import { StepIndicator } from '../components/analyzer/StepIndicator'
import { TranscriptInput } from '../components/analyzer/TranscriptInput'
import { PageHeader } from '../components/layout/PageHeader'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import type { PrivacyReport } from '../types'

// The page moves through these steps in order.
type Step = 'input' | 'review' | 'confirmed'

const stepNumber: Record<Step, number> = { input: 0, review: 1, confirmed: 2 }

export function AnalyzerPage() {
  const [step, setStep] = useState<Step>('input')
  const [originalText, setOriginalText] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Results of the privacy scan. Only anonymized text is kept from here on.
  const [report, setReport] = useState<PrivacyReport | null>(null)
  const [anonymizedText, setAnonymizedText] = useState('')

  async function handleScan() {
    setIsScanning(true)
    setError(null)
    try {
      const result = await scanTranscript(originalText)
      setReport(result.privacy_report)
      setAnonymizedText(result.anonymized_text)
      // Privacy: forget the original as soon as we have the anonymized version.
      setOriginalText('')
      setStep('review')
    } catch (err) {
      // If the scan fails, we stay on the input step: analysis is blocked.
      setError(err instanceof ApiError ? err.message : 'Privacy scan failed. Analysis is blocked.')
    } finally {
      setIsScanning(false)
    }
  }

  function handleStartOver() {
    setStep('input')
    setOriginalText('')
    setReport(null)
    setAnonymizedText('')
    setError(null)
  }

  return (
    <>
      <PageHeader
        title="Transcript Analyzer"
        description="Scan a support conversation for personal data, review it, then analyze why the AI agent failed."
      />
      <StepIndicator currentStep={stepNumber[step]} />

      {error && (
        <div className="mb-4">
          <Alert tone="error" title="Privacy scan failed: analysis blocked">
            {error}
          </Alert>
        </div>
      )}

      {step === 'input' && (
        <TranscriptInput
          value={originalText}
          onChange={setOriginalText}
          onSubmit={handleScan}
          isScanning={isScanning}
        />
      )}

      {step === 'review' && report && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-4">
            <AnonymizedTranscript text={anonymizedText} onChange={setAnonymizedText} />
            {/* key={anonymizedText}: editing the text resets the checkbox,
                so the user must confirm the final version. */}
            <ConfirmPanel
              key={anonymizedText}
              requiresManualReview={report.requires_manual_review}
              onConfirm={() => setStep('confirmed')}
              onStartOver={handleStartOver}
            />
          </div>
          <PrivacySummary report={report} />
        </div>
      )}

      {step === 'confirmed' && (
        <div className="space-y-4">
          <Alert tone="info" title="Ready for analysis">
            The anonymized transcript was confirmed. The OpenAI analysis step will be connected in
            Stage 5.
          </Alert>
          <Button variant="secondary" onClick={handleStartOver}>
            <CheckCircle2 className="h-4 w-4" />
            Analyze another transcript
          </Button>
        </div>
      )}
    </>
  )
}
