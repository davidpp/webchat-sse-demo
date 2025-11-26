import { Check, Loader2, X, Circle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { Steps, StepStatus } from '../useRawWebchat'

interface StepsIndicatorProps {
  steps: Steps
}

const stepLabels: Record<keyof Steps, string> = {
  createUser: '1. Create User',
  createConversation: '2. Create Conversation',
  subscribeSSE: '3. Subscribe SSE',
  sendMessage: '4. Send Message',
  uploadFile: '5. Upload File',
}

function StatusIcon({ status }: { status: StepStatus }) {
  switch (status) {
    case 'done':
      return <Check className="h-3 w-3 text-green-600" />
    case 'loading':
      return <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
    case 'error':
      return <X className="h-3 w-3 text-red-600" />
    default:
      return <Circle className="h-3 w-3 text-gray-400" />
  }
}

function statusVariant(status: StepStatus): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'done':
      return 'default'
    case 'loading':
      return 'secondary'
    case 'error':
      return 'destructive'
    default:
      return 'outline'
  }
}

export function StepsIndicator({ steps }: StepsIndicatorProps) {
  return (
    <div className="space-y-1 text-xs">
      {(Object.keys(stepLabels) as Array<keyof Steps>).map((key) => (
        <div key={key} className="flex items-center gap-2">
          <Badge variant={statusVariant(steps[key])} className="h-5 px-1.5 gap-1">
            <StatusIcon status={steps[key]} />
            <span>{stepLabels[key]}</span>
          </Badge>
        </div>
      ))}
    </div>
  )
}
