import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { analyzeTranscript, ApiError, scanTranscript } from '../api/client'
import { AnalysisResults } from '../components/analyzer/AnalysisResults'
import { AnonymizedTranscript } from '../components/analyzer/AnonymizedTranscript'
import { ConfirmPanel } from '../components/analyzer/ConfirmPanel'
import { PrivacySummary } from '../components/analyzer/PrivacySummary'
import { StepIndicator } from '../components/analyzer/StepIndicator'
import { TranscriptInput } from '../components/analyzer/TranscriptInput'
import { PageHeader } from '../components/layout/PageHeader'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import type { ConversationAnalysis, PrivacyReport } from '../types'

// The page moves through these steps in order.
type Step = 'input' | 'review' | 'results'

const stepNumber: Record<Step, number> = { input: 0, review: 1, results: 2 }

interface PageError {
  title: string
  message: string
}

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback
}

interface AnalyzerPageProps {
  /** Called after a successful analysis, to add it to the session history. */
  onAnalyzed: (analysis: ConversationAnalysis, anonymizedText: string) => void
}

export function AnalyzerPage({ onAnalyzed }: AnalyzerPageProps) {
  const [step, setStep] = useState<Step>('input')
  const [originalText, setOriginalText] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState<PageError | null>(null)

  // Results of the privacy scan. Only anonymized text is kept from here on.
  const [report, setReport] = useState<PrivacyReport | null>(null)
  const [anonymizedText, setAnonymizedText] = useState('')

  const [analysis, setAnalysis] = useState<ConversationAnalysis | null>(null)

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
      setError({
        title: 'Privacy scan failed: analysis blocked',
        message: errorMessage(err, 'Privacy scan failed. Analysis is blocked.'),
      })
    } finally {
      setIsScanning(false)
    }
  }

  async function handleAnalyze() {
    setIsAnalyzing(true)
    setError(null)
    try {
      // Only the anonymized (and possibly edited) text is sent.
      const result = await analyzeTranscript(anonymizedText)
      setAnalysis(result)
      onAnalyzed(result, anonymizedText)
      setStep('results')
    } catch (err) {
      // Stay on the review step so the user can fix the text and retry.
      // This is also where the backend's privacy guard rejection shows up.
      setError({
        title: 'Analysis not completed',
        message: errorMessage(err, 'The analysis failed. Please try again.'),
      })
    } finally {
      setIsAnalyzing(false)
    }
  }

  function handleStartOver() {
    setStep('input')
    setOriginalText('')
    setReport(null)
    setAnonymizedText('')
    setAnalysis(null)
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
          <Alert tone="error" title={error.title}>
            {error.message}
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
            <AnonymizedTranscript text={anonymizedText} onChange={setAnonymizedText} disabled={isAnalyzing} />
            {/* key={anonymizedText}: editing the text resets the checkbox,
                so the user must confirm the final version. */}
            <ConfirmPanel
              key={anonymizedText}
              requiresManualReview={report.requires_manual_review}
              isAnalyzing={isAnalyzing}
              onConfirm={handleAnalyze}
              onStartOver={handleStartOver}
            />
          </div>
          <PrivacySummary report={report} />
        </div>
      )}

      {step === 'results' && analysis && (
        <>
          <div className="mb-4 flex justify-end">
            <Button variant="secondary" onClick={handleStartOver}>
              <RotateCcw className="h-4 w-4" />
              Analyze another transcript
            </Button>
          </div>
          <AnalysisResults analysis={analysis} anonymizedText={anonymizedText} />
        </>
      )}
    </>
  )
}
