import { Check } from 'lucide-react'

const steps = ['Paste transcript', 'Privacy review', 'AI analysis']

interface StepIndicatorProps {
  currentStep: number // 0, 1 or 2
}

export function StepIndicator({ currentStep }: StepIndicatorProps) {
  return (
    <ol className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
      {steps.map((label, index) => {
        const isDone = index < currentStep
        const isCurrent = index === currentStep
        return (
          <li key={label} className="flex items-center gap-3">
            <span className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                  isDone
                    ? 'bg-blue-600 text-white'
                    : isCurrent
                      ? 'border-2 border-blue-600 text-blue-700'
                      : 'border border-slate-300 text-slate-400'
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <span className={isCurrent ? 'font-medium text-slate-900' : 'text-slate-500'}>
                {label}
              </span>
            </span>
            {index < steps.length - 1 && <span className="hidden h-px w-8 bg-slate-300 sm:block" />}
          </li>
        )
      })}
    </ol>
  )
}
