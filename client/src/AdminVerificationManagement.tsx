import { useCallback, useEffect, useState } from 'react'
import './AdminVerificationManagement.css'

type VerificationDocument = {
  id: string
  organisation?: { name?: string }
  uploadedBy?: { firstName?: string; lastName?: string; email?: string }
  fileName: string
  documentType: string
  fileSizeBytes: number
  reviewStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REQUESTED_INFO'
  reviewNotes?: string | null
  uploadedAt: string
}

export default function AdminVerificationManagement({ token }: { token: string }) {
  const [documents, setDocuments] = useState<VerificationDocument[]>([])
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadDocuments = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/admin/verification-documents', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message || 'Could not load documents.')
      setDocuments(Array.isArray(data) ? data : data.data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load documents.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { void loadDocuments() }, [loadDocuments])

  const downloadDocument = async (doc: VerificationDocument) => {
    try {
      const response = await fetch(`/api/admin/verification-documents/${doc.id}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error('Could not download this document.')
      const url = URL.createObjectURL(await response.blob())
      const link = window.document.createElement('a')
      link.href = url
      link.download = doc.fileName
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.')
    }
  }

  const reviewDocument = async (
    id: string,
    decision: VerificationDocument['reviewStatus'],
  ) => {
    const reviewNotes = (notes[id] || '').trim()
    if (decision === 'REQUESTED_INFO' && !reviewNotes) {
      setError('Add a note explaining what information is required.')
      return
    }

    setBusyId(id)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/admin/verification-documents/${id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ decision, reviewNotes }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message || 'Could not save the review.')
      setMessage('Document review saved.')
      await loadDocuments()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review failed.')
    } finally {
      setBusyId(null)
    }
  }

  const formatSize = (bytes: number) =>
    bytes < 1048576
      ? `${Math.round(bytes / 1024)} KB`
      : `${(bytes / 1048576).toFixed(1)} MB`

  return (
    <section className="admin-verification-section">
      <div className="admin-verification-heading">
        <div>
          <h2>Verification Documents</h2>
          <p>Review organisation evidence and record a decision for each submission.</p>
        </div>
        <button type="button" onClick={() => void loadDocuments()} disabled={loading}>
          Refresh
        </button>
      </div>

      {error && <p className="admin-verification-error">{error}</p>}
      {message && <p className="admin-verification-success">{message}</p>}

      {loading ? <p>Loading submitted documents...</p> : documents.length === 0 ? (
        <p className="admin-verification-empty">There are no documents awaiting review.</p>
      ) : (
        <div className="admin-verification-list">
          {documents.map((doc) => {
            const uploader = [doc.uploadedBy?.firstName, doc.uploadedBy?.lastName]
              .filter(Boolean).join(' ')
            return (
              <article className="admin-verification-card" key={doc.id}>
                <div className="admin-verification-card-heading">
                  <div>
                    <h3>{doc.organisation?.name || 'Organisation'}</h3>
                    <p>{doc.fileName}</p>
                  </div>
                  <span className={`admin-verification-status ${doc.reviewStatus.toLowerCase()}`}>
                    {doc.reviewStatus.replace('_', ' ')}
                  </span>
                </div>

                <div className="admin-verification-meta">
                  <span>Type: {doc.documentType.replaceAll('_', ' ')}</span>
                  <span>Size: {formatSize(doc.fileSizeBytes)}</span>
                  <span>Submitted: {new Date(doc.uploadedAt).toLocaleDateString()}</span>
                  {uploader && <span>Uploaded by: {uploader}</span>}
                  {doc.uploadedBy?.email && <span>{doc.uploadedBy.email}</span>}
                </div>

                <button className="admin-verification-download" type="button"
                  onClick={() => void downloadDocument(doc)}>
                  Download document
                </button>

                {doc.reviewNotes && <p className="admin-verification-previous-note">
                  Previous note: {doc.reviewNotes}
                </p>}

                <label htmlFor={`review-${doc.id}`}>Review notes</label>
                <textarea
                  id={`review-${doc.id}`}
                  rows={3}
                  value={notes[doc.id] ?? doc.reviewNotes ?? ''}
                  onChange={(event) => setNotes((current) => ({
                    ...current, [doc.id]: event.target.value,
                  }))}
                  placeholder="Explain the decision or specify the additional information required."
                />

                <div className="admin-verification-actions">
                  <button disabled={busyId === doc.id}
                    onClick={() => void reviewDocument(doc.id, 'APPROVED')}>Approve</button>
                  <button className="reject" disabled={busyId === doc.id}
                    onClick={() => void reviewDocument(doc.id, 'REJECTED')}>Reject</button>
                  <button className="request" disabled={busyId === doc.id}
                    onClick={() => void reviewDocument(doc.id, 'REQUESTED_INFO')}>Request information</button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
