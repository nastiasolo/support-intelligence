import { PageHeader } from '../components/layout/PageHeader'
import { Card } from '../components/ui/Card'

interface PlaceholderPageProps {
  title: string
  description: string
}

// Temporary page for sections that are built in a later stage.
export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card>
        <p className="text-sm text-slate-500">This section is built in Stage 6.</p>
      </Card>
    </>
  )
}
