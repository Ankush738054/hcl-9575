// Selects create or edit mode for the shared recruiter job form.
import { useParams } from 'react-router-dom'
import { JobForm } from '../components/jobs/JobForm'

export default function RecruiterJobFormPage() {
  const { id } = useParams()

  if (!id) {
    return <JobForm mode="create" />
  }

  return (
    <JobForm
      key={id}
      mode="edit"
      jobId={/^\d+$/.test(id) ? Number(id) : Number.NaN}
    />
  )
}
