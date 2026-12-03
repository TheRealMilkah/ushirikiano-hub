import { useCallback, useEffect, useState } from 'react'
import './VerificationCentre.css'

type Organisation = {
  id: string
  name: string
  country: string
  type: string
}

type SubmissionData = {
  claims: {
    id: string
    status: string
    reviewNotes?: string | null
    createdAt: string
    organisation: { id: string; name: string; verificationStatus: string }
  }[]
  documents: {
    id: string
    fileName: string
    documentType: string
    reviewStatus: string
    reviewNotes?: string | null
    uploadedAt: string
    organisation: { id: string; name: string }
  }[]
}

type Props = { token: string }

const API = '/api'

async function readResponse(response: Response) {
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(
      Array.isArray(result.message)
        ? result.message.join(', ')
        : result.message || 'The request could not be completed.',
    )
  }
  return result
}

function VerificationCentre({ token }: Props) {
  const [organisations, setOrganisations] = useState<Organisation[]>([])
  const [submissions, setSubmissions] = useState<SubmissionData>({ claims: [], documents: [] })
  const [selectedOrganisation, setSelectedOrganisation] = useState('')
  const [fullName, setFullName] = useState('')
  const [position, setPosition] = useState('')
  const [workEmail, setWorkEmail] = useState('')
  const [explanation, setExplanation] = useState('')
  const [documentType, setDocumentType] = useState('REGISTRATION_CERTIFICATE')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const headers = { Authorization: `Bearer ${token}` }

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [directoryResponse, submissionsResponse] = await Promise.all([
        fetch(`${API}/organisations/directory?page=1&limit=50`),
        fetch(`${API}/organisations/my-verification-submissions`, { headers }),
      ])
      const directory = await readResponse(directoryResponse)
      const mine = await readResponse(submissionsResponse)
      setOrganisations(directory.data ?? [])
      setSubmissions(mine)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load verification information.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void loadData()
  }, [loadData])

  async function submitClaim(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedOrganisation) {
      setError('Select an organisation first.')
      return
    }

    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      await readResponse(await fetch(`${API}/organisations/${selectedOrganisation}/claim`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, position, workEmail, explanation }),
      }))
      setMessage('Your organisation claim has been submitted for review.')
      setExplanation('')
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit your claim.')
    } finally {
      setSubmitting(false)
    }
  }

  async function uploadDocument(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedOrganisation || !file) {
      setError('Select an organisation and a document to upload.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('The maximum document size is 5 MB.')
      return
    }
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      setError('Only PDF, JPG and PNG files are accepted.')
      return
    }

    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error('Unable to read the selected file.'))
        reader.readAsDataURL(file)
      })
      const fileData = dataUrl.split(',')[1]

      await readResponse(await fetch(`${API}/organisations/${selectedOrganisation}/verification-documents`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentType,
          fileName: file.name,
          mimeType: file.type,
          fileData,
        }),
      }))
      setMessage('Your document has been submitted for review.')
      setFile(null)
      const input = document.getElementById('verification-file') as HTMLInputElement | null
      if (input) input.value = ''
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload your document.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <section className="verification-centre"><p>Loading Verification Centre...</p></section>
  }

  return (
    <section className="verification-centre">
      <div className="verification-heading">
        <div>
          <span className="verification-eyebrow">ORGANISATION TRUST</span>
          <h2>Verification Centre</h2>
          <p>Submit organisation claims and supporting documents, then track the review process.</p>
        </div>
        <button type="button" onClick={() => void loadData()} disabled={submitting}>Refresh</button>
      </div>

      {error && <div className="verification-alert verification-error" role="alert">{error}</div>}
      {message && <div className="verification-alert verification-success" role="status">{message}</div>}

      <div className="verification-grid">
        <article className="verification-card">
          <h3>1. Claim an organisation</h3>
          <p>Confirm your relationship with an organisation listed in the directory.</p>
          <form onSubmit={submitClaim}>
            <label htmlFor="claim-organisation">Organisation</label>
            <select id="claim-organisation" value={selectedOrganisation} onChange={(e) => setSelectedOrganisation(e.target.value)} required>
              <option value="">Select an organisation</option>
              {organisations.map((org) => <option key={org.id} value={org.id}>{org.name} · {org.country}</option>)}
            </select>

            <label htmlFor="claim-name">Full name</label>
            <input id="claim-name" value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={150} />

            <label htmlFor="claim-position">Position in the organisation</label>
            <input id="claim-position" value={position} onChange={(e) => setPosition(e.target.value)} required maxLength={120} />

            <label htmlFor="claim-email">Work email</label>
            <input id="claim-email" type="email" value={workEmail} onChange={(e) => setWorkEmail(e.target.value)} required />

            <label htmlFor="claim-explanation">Explain your relationship to the organisation</label>
            <textarea id="claim-explanation" value={explanation} onChange={(e) => setExplanation(e.target.value)} required rows={4} />

            <button type="submit" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit organisation claim'}</button>
          </form>
        </article>

        <article className="verification-card">
          <h3>2. Upload supporting evidence</h3>
          <p>Upload official documents for an organisation you manage or have a pending claim for.</p>
          <form onSubmit={uploadDocument}>
            <label htmlFor="document-type">Document type</label>
            <select id="document-type" value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
              <option value="REGISTRATION_CERTIFICATE">Registration certificate</option>
              <option value="ACCREDITATION_DOCUMENT">Accreditation document</option>
              <option value="SUPPORTING_LETTER">Supporting letter</option>
              <option value="OTHER">Other supporting document</option>
            </select>

            <label htmlFor="verification-file">Choose document</label>
            <input id="verification-file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
            <small>PDF, JPG or PNG. Maximum size: 5 MB.</small>

            <button type="submit" disabled={submitting || !file}>{submitting ? 'Uploading...' : 'Upload for review'}</button>
          </form>
          <p className="verification-privacy-note">Submitted documents are private and available only to authorised reviewers and the relevant account holder.</p>
        </article>
      </div>

      <article className="verification-card verification-submissions">
        <h3>3. Your submissions</h3>
        <p>Review the current status and any feedback from the platform team.</p>

        <h4>Organisation claims</h4>
        {submissions.claims.length ? submissions.claims.map((claim) => (
          <div className="verification-record" key={claim.id}>
            <div>
              <strong>{claim.organisation.name}</strong>
              <span>Submitted {new Date(claim.createdAt).toLocaleDateString()}</span>
              {claim.reviewNotes && <p>Reviewer feedback: {claim.reviewNotes}</p>}
            </div>
            <span className={`verification-status status-${claim.status.toLowerCase()}`}>{claim.status.replaceAll('_', ' ')}</span>
          </div>
        )) : <p className="verification-empty">You have not submitted any organisation claims yet.</p>}

        <h4>Uploaded documents</h4>
        {submissions.documents.length ? submissions.documents.map((doc) => (
          <div className="verification-record" key={doc.id}>
            <div>
              <strong>{doc.fileName}</strong>
              <span>{doc.organisation.name} · {doc.documentType.replaceAll('_', ' ')} · {new Date(doc.uploadedAt).toLocaleDateString()}</span>
              {doc.reviewNotes && <p>Reviewer feedback: {doc.reviewNotes}</p>}
            </div>
            <span className={`verification-status status-${doc.reviewStatus.toLowerCase()}`}>{doc.reviewStatus.replaceAll('_', ' ')}</span>
          </div>
        )) : <p className="verification-empty">You have not uploaded any verification documents yet.</p>}
      </article>
    </section>
  )
}

export default VerificationCentre
