import { useCallback, useEffect, useState, type FormEvent } from 'react'
import './AdminDashboard.css'

type DashboardData = {
  summary: {
    totalUsers: number
    totalOrganisations: number
    totalNeeds: number
    totalOffers: number
    totalPartnerships: number
    pendingPartnerships: number
    unverifiedOrganisations: number
    totalVerificationDocuments: number
  }
  recentUsers: {
    id: string
    firstName: string
    lastName: string
    email: string
    platformRole: string
    createdAt: string
  }[]
  recentOrganisations: {
    id: string
    name: string
    type: string
    country: string
    verificationStatus: string
    createdAt: string
  }[]
  recentPartnerships: {
    id: string
    status: string
    createdAt: string
    need: { title: string } | null
    offer: { title: string } | null
    requestedByOrganisation: { name: string } | null
  }[]
}

type OrganisationClaim = {
  id: string
  fullName: string
  position: string
  workEmail: string
  explanation: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  reviewNotes: string | null
  createdAt: string
  organisation: { id: string; name: string; type: string; country: string }
  requester: { id: string; firstName: string; lastName: string; email: string }
}

type AdminDashboardProps = {
  token: string
  onBack: () => void
  onLogout: () => void
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}



type ManagedResource = {
  id: string
  title: string
  summary: string
  description: string
  type: string
  category: string
  publisher: string
  country?: string | null
  publicationDate?: string | null
  sourceUrl?: string | null
  resourceUrl: string
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
}

type ResourceForm = {
  title: string
  summary: string
  description: string
  type: string
  category: string
  publisher: string
  country: string
  publicationDate: string
  sourceUrl: string
  resourceUrl: string
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
}

const emptyResourceForm: ResourceForm = {
  title: '',
  summary: '',
  description: '',
  type: 'REPORT',
  category: '',
  publisher: '',
  country: '',
  publicationDate: '',
  sourceUrl: '',
  resourceUrl: '',
  status: 'DRAFT',
}

function AdminResourceManagement({ token }: { token: string }) {
  const [resources, setResources] = useState<ManagedResource[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [form, setForm] = useState<ResourceForm>(emptyResourceForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }

  const loadResources = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/admin/resources', { headers })
      if (!response.ok) throw new Error('Unable to load resources.')
      const result = await response.json()
      setResources(Array.isArray(result) ? result : result.data ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load resources.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadResources()
  }, [])

  const updateForm = (field: keyof ResourceForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const saveResource = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      const url = editingId
        ? `/api/admin/resources/${editingId}`
        : '/api/admin/resources'

      const response = await fetch(url, {
        method: editingId ? 'PATCH' : 'POST',
        headers,
        body: JSON.stringify({
          ...form,
          country: form.country || undefined,
          publicationDate: form.publicationDate || undefined,
          sourceUrl: form.sourceUrl || undefined,
        }),
      })

      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        throw new Error(result.message || 'Unable to save resource.')
      }

      setMessage(editingId ? 'Resource updated successfully.' : 'Resource created successfully.')
      setForm(emptyResourceForm)
      setEditingId(null)
      await loadResources()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save resource.')
    } finally {
      setSaving(false)
    }
  }

  const editResource = (resource: ManagedResource) => {
    setEditingId(resource.id)
    setForm({
      title: resource.title,
      summary: resource.summary,
      description: resource.description,
      type: resource.type,
      category: resource.category,
      publisher: resource.publisher,
      country: resource.country ?? '',
      publicationDate: resource.publicationDate
        ? resource.publicationDate.slice(0, 10)
        : '',
      sourceUrl: resource.sourceUrl ?? '',
      resourceUrl: resource.resourceUrl,
      status: resource.status,
    })
    setMessage('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const changeStatus = async (
    resource: ManagedResource,
    status: 'PUBLISHED' | 'ARCHIVED',
  ) => {
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/admin/resources/${resource.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status }),
      })
      if (!response.ok) throw new Error('Unable to update resource status.')
      setMessage(`Resource ${status.toLowerCase()} successfully.`)
      await loadResources()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update resource.')
    }
  }

  return (
    <section className="admin-resources">
      <div className="admin-section-heading">
        <div>
          <h2>Resource Management</h2>
          <p>Create, edit, publish, and archive resources in the Resource Centre.</p>
        </div>
        <span className="admin-resource-count">{resources.length} resources</span>
      </div>

      {error && <div className="admin-resource-alert error">{error}</div>}
      {message && <div className="admin-resource-alert success">{message}</div>}

      <form className="admin-resource-form" onSubmit={saveResource}>
        <div className="admin-resource-form-heading">
          <h3>{editingId ? 'Edit Resource' : 'Add a Resource'}</h3>
          {editingId && (
            <button
              type="button"
              className="admin-resource-cancel"
              onClick={() => {
                setEditingId(null)
                setForm(emptyResourceForm)
              }}
            >
              Cancel editing
            </button>
          )}
        </div>

        <div className="admin-resource-fields">
          <label>
            Resource title *
            <input required value={form.title} onChange={(e) => updateForm('title', e.target.value)} />
          </label>
          <label>
            Resource type *
            <select value={form.type} onChange={(e) => updateForm('type', e.target.value)}>
              <option value="REPORT">Report</option>
              <option value="TOOLKIT">Toolkit</option>
              <option value="RESEARCH">Research</option>
              <option value="DONOR_PROFILE">Donor Profile</option>
              <option value="FUNDING_GUIDE">Funding Guide</option>
              <option value="TEMPLATE">Template</option>
            </select>
          </label>
          <label>
            Category *
            <input required value={form.category} onChange={(e) => updateForm('category', e.target.value)} />
          </label>
          <label>
            Publisher *
            <input required value={form.publisher} onChange={(e) => updateForm('publisher', e.target.value)} />
          </label>
          <label>
            Country
            <input value={form.country} onChange={(e) => updateForm('country', e.target.value)} />
          </label>
          <label>
            Publication date
            <input type="date" value={form.publicationDate} onChange={(e) => updateForm('publicationDate', e.target.value)} />
          </label>
          <label className="admin-resource-full">
            Summary *
            <textarea required rows={2} value={form.summary} onChange={(e) => updateForm('summary', e.target.value)} />
          </label>
          <label className="admin-resource-full">
            Description *
            <textarea required rows={4} value={form.description} onChange={(e) => updateForm('description', e.target.value)} />
          </label>
          <label>
            Resource URL *
            <input required type="url" value={form.resourceUrl} onChange={(e) => updateForm('resourceUrl', e.target.value)} placeholder="https://" />
          </label>
          <label>
            Publisher source URL
            <input type="url" value={form.sourceUrl} onChange={(e) => updateForm('sourceUrl', e.target.value)} placeholder="https://" />
          </label>
          <label>
            Publication status
            <select value={form.status} onChange={(e) => updateForm('status', e.target.value)}>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>
        </div>

        <button className="admin-resource-submit" type="submit" disabled={saving}>
          {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Resource'}
        </button>
      </form>

      <div className="admin-resource-list-heading">
        <h3>Existing Resources</h3>
      </div>

      {loading ? (
        <p>Loading resources...</p>
      ) : resources.length === 0 ? (
        <p className="admin-resource-empty">No resources have been added yet.</p>
      ) : (
        <div className="admin-resource-list">
          {resources.map((resource) => (
            <article className="admin-resource-item" key={resource.id}>
              <div className="admin-resource-item-main">
                <div className="admin-resource-item-title">
                  <h4>{resource.title}</h4>
                  <span className={`admin-resource-status ${resource.status.toLowerCase()}`}>
                    {resource.status}
                  </span>
                </div>
                <p>{resource.summary}</p>
                <small>{resource.type.replaceAll('_', ' ')} · {resource.publisher} · {resource.category}</small>
              </div>
              <div className="admin-resource-actions">
                <button type="button" onClick={() => editResource(resource)}>Edit</button>
                {resource.status !== 'PUBLISHED' && (
                  <button type="button" onClick={() => void changeStatus(resource, 'PUBLISHED')}>
                    Publish
                  </button>
                )}
                {resource.status === 'PUBLISHED' && (
                  <button type="button" onClick={() => void changeStatus(resource, 'ARCHIVED')}>
                    Archive
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}


type ManagedPartnership = {
  id: string
  agreedQuantity: string | number
  message: string | null
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED'
  createdAt: string
  respondedAt: string | null
  need: {
    title: string
    unit: string
    organisation: { name: string; country: string | null }
  }
  offer: {
    title: string
    unit: string
    organisation: { name: string; country: string | null }
  }
  requestedBy: {
    firstName: string
    lastName: string
    email: string
  }
  requestedByOrganisation: {
    name: string
    country: string | null
  }
  fulfilments: {
    id: string
    quantity: string | number
    status: string
    notes: string | null
    createdAt: string
    recorder: { firstName: string; lastName: string }
    confirmer: { firstName: string; lastName: string } | null
  }[]
}

function AdminPartnershipManagement({ token }: { token: string }) {
  const [partnerships, setPartnerships] = useState<ManagedPartnership[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const loadPartnerships = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/admin/partnerships', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(result.message || 'Unable to load partnerships.')
      }
      setPartnerships(Array.isArray(result) ? result : result.data ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load partnerships.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void loadPartnerships()
  }, [loadPartnerships])

  const filteredPartnerships = partnerships.filter((partnership) => {
    const matchesStatus =
      statusFilter === 'ALL' || partnership.status === statusFilter

    const searchText = [
      partnership.need.title,
      partnership.offer.title,
      partnership.need.organisation.name,
      partnership.offer.organisation.name,
      partnership.requestedByOrganisation.name,
      partnership.requestedBy.email,
    ].join(' ').toLowerCase()

    return matchesStatus && searchText.includes(search.toLowerCase())
  })

  const statusCounts = {
    total: partnerships.length,
    pending: partnerships.filter((item) => item.status === 'PENDING').length,
    accepted: partnerships.filter((item) => item.status === 'ACCEPTED').length,
    completed: partnerships.filter((item) => item.status === 'COMPLETED').length,
  }

  return (
    <section className="admin-partnerships">
      <div className="admin-section-heading">
        <div>
          <h2>Partnership Management</h2>
          <p>Monitor collaboration requests and fulfilment activity across the platform.</p>
        </div>
        <button
          className="admin-refresh-button"
          type="button"
          onClick={() => void loadPartnerships()}
          disabled={loading}
        >
          {loading ? 'Loading...' : '↻ Refresh partnerships'}
        </button>
      </div>

      <div className="admin-partnership-stats">
        <article><span>Total partnerships</span><strong>{statusCounts.total}</strong></article>
        <article><span>Pending requests</span><strong>{statusCounts.pending}</strong></article>
        <article><span>Accepted</span><strong>{statusCounts.accepted}</strong></article>
        <article><span>Completed</span><strong>{statusCounts.completed}</strong></article>
      </div>

      {error && <div className="admin-error" role="alert">{error}</div>}

      <div className="admin-partnership-filters">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search needs, offers, organisations or email..."
          aria-label="Search partnerships"
        />
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter partnerships by status"
        >
          <option value="ALL">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="REJECTED">Rejected</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="admin-loading">Loading partnership records...</div>
      ) : filteredPartnerships.length === 0 ? (
        <div className="admin-empty">
          {partnerships.length === 0
            ? 'No partnership requests have been recorded.'
            : 'No partnerships match your search or status filter.'}
        </div>
      ) : (
        <div className="admin-partnership-list">
          {filteredPartnerships.map((partnership) => (
            <article className="admin-partnership-card" key={partnership.id}>
              <div className="admin-partnership-card-heading">
                <div>
                  <span className="admin-eyebrow">
                    REQUESTED {formatDate(partnership.createdAt)}
                  </span>
                  <h3>{partnership.need.title} <span>with</span> {partnership.offer.title}</h3>
                </div>
                <span className={`admin-status status-${partnership.status.toLowerCase()}`}>
                  {partnership.status}
                </span>
              </div>

              <div className="admin-partnership-organisations">
                <div>
                  <span>Need provided by</span>
                  <strong>{partnership.need.organisation.name}</strong>
                  <small>{partnership.need.organisation.country || 'Country not specified'}</small>
                </div>
                <div>
                  <span>Offer provided by</span>
                  <strong>{partnership.offer.organisation.name}</strong>
                  <small>{partnership.offer.organisation.country || 'Country not specified'}</small>
                </div>
              </div>

              <div className="admin-partnership-meta">
                <div>
                  <span>Requesting organisation</span>
                  <strong>{partnership.requestedByOrganisation.name}</strong>
                </div>
                <div>
                  <span>Requested by</span>
                  <strong>{partnership.requestedBy.firstName} {partnership.requestedBy.lastName}</strong>
                  <small>{partnership.requestedBy.email}</small>
                </div>
                <div>
                  <span>Agreed quantity</span>
                  <strong>{Number(partnership.agreedQuantity).toLocaleString()} {partnership.need.unit}</strong>
                </div>
                <div>
                  <span>Fulfilment records</span>
                  <strong>{partnership.fulfilments.length}</strong>
                </div>
              </div>

              {partnership.message && (
                <div className="admin-partnership-message">
                  <span>Request message</span>
                  <p>{partnership.message}</p>
                </div>
              )}

              <button
                className="admin-partnership-details-toggle"
                type="button"
                onClick={() => setExpandedId(
                  expandedId === partnership.id ? null : partnership.id,
                )}
              >
                {expandedId === partnership.id ? 'Hide fulfilment details' : 'View fulfilment details'}
                <span>{expandedId === partnership.id ? '−' : '+'}</span>
              </button>

              {expandedId === partnership.id && (
                <div className="admin-fulfilment-details">
                  <h4>Fulfilment history</h4>
                  {partnership.respondedAt && (
                    <p className="admin-partnership-response-date">
                      Partnership response recorded {formatDate(partnership.respondedAt)}
                    </p>
                  )}
                  {partnership.fulfilments.length === 0 ? (
                    <p>No fulfilment records have been submitted.</p>
                  ) : (
                    partnership.fulfilments.map((fulfilment) => (
                      <div className="admin-fulfilment-item" key={fulfilment.id}>
                        <div>
                          <strong>{Number(fulfilment.quantity).toLocaleString()} {partnership.need.unit}</strong>
                          <small>Recorded by {fulfilment.recorder.firstName} {fulfilment.recorder.lastName}</small>
                          <small>{formatDate(fulfilment.createdAt)}</small>
                          {fulfilment.confirmer && (
                            <small>Confirmed by {fulfilment.confirmer.firstName} {fulfilment.confirmer.lastName}</small>
                          )}
                          {fulfilment.notes && <p>{fulfilment.notes}</p>}
                        </div>
                        <span className={`admin-status status-${fulfilment.status.toLowerCase()}`}>
                          {fulfilment.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function AdminDashboard({ token, onBack, onLogout }: AdminDashboardProps) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeSection, setActiveSection] = useState<'dashboard' | 'claims' | 'resources' | 'partnerships'>('dashboard')
  const [claims, setClaims] = useState<OrganisationClaim[]>([])
  const [claimsLoading, setClaimsLoading] = useState(false)
  const [claimsError, setClaimsError] = useState('')
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({})
  const [reviewingId, setReviewingId] = useState('')
  const [reviewMessage, setReviewMessage] = useState('')

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          result.message || 'Unable to load the administrator dashboard.',
        )
      }

      setData(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to the server.',
      )
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  const loadClaims = useCallback(async () => {
    setClaimsLoading(true)
    setClaimsError('')
    try {
      const response = await fetch('/api/admin/organisation-claims', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message || 'Unable to load claim requests.')
      setClaims(Array.isArray(result) ? result : [])
    } catch (err) {
      setClaimsError(err instanceof Error ? err.message : 'Unable to load claim requests.')
    } finally {
      setClaimsLoading(false)
    }
  }, [token])

  async function reviewClaim(id: string, decision: 'APPROVED' | 'REJECTED') {
    const action = decision === 'APPROVED' ? 'approve' : 'reject'
    if (!window.confirm(`Are you sure you want to ${action} this organisation claim?`)) return

    setReviewingId(id)
    setClaimsError('')
    setReviewMessage('')
    try {
      const response = await fetch(`/api/admin/organisation-claims/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ decision, reviewNotes: reviewNotes[id] || '' }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message || `Unable to ${action} claim.`)
      setReviewMessage(`Claim ${decision.toLowerCase()} successfully.`)
      await loadClaims()
    } catch (err) {
      setClaimsError(err instanceof Error ? err.message : `Unable to ${action} claim.`)
    } finally {
      setReviewingId('')
    }
  }

  const summaryCards = data
    ? [
        { label: 'Registered users', value: data.summary.totalUsers },
        { label: 'Organisations', value: data.summary.totalOrganisations },
        { label: 'Published needs', value: data.summary.totalNeeds },
        { label: 'Published offers', value: data.summary.totalOffers },
        { label: 'Partnerships', value: data.summary.totalPartnerships },
        { label: 'Pending partnerships', value: data.summary.pendingPartnerships },
        { label: 'Unverified organisations', value: data.summary.unverifiedOrganisations },
        { label: 'Verification documents', value: data.summary.totalVerificationDocuments },
      ]
    : []

  return (
    <main className="admin-page">
      <header className="admin-header">
        <a className="admin-brand" href="#admin" onClick={(event) => event.preventDefault()}>
          <span className="admin-brand-mark">U</span>
          <span>Ushirikiano<span>Hub</span></span>
        </a>

        <div className="admin-header-actions">
          <span className="admin-role-label">Platform administrator</span>
          <button className="admin-logout" onClick={onLogout}>
            Log out
          </button>
        </div>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="admin-sidebar-label">WORKSPACE</div>
          <button
            className={`admin-side-link ${activeSection === 'dashboard' ? 'active' : ''}`}
            type="button"
            onClick={() => setActiveSection('dashboard')}
          >
            <span>▦</span> Dashboard
          </button>
          <div className="admin-sidebar-label admin-sidebar-section">MANAGEMENT</div>
          <div className="admin-side-link disabled">
            <span>◎</span> Users
            <small>Coming next</small>
          </div>
          <button
            className={`admin-side-link ${activeSection === 'claims' ? 'active' : ''}`}
            type="button"
            onClick={() => {
              setActiveSection('claims')
              void loadClaims()
            }}
          >
            <span>▤</span> Organisations
            <small>Claims</small>
          </button>
          <button
            className={`admin-side-link ${activeSection === 'resources' ? 'active' : ''}`}
            type="button"
            onClick={() => setActiveSection('resources')}
          >
            <span>▧</span> Resources
            <small>Library</small>
          </button>
          <button
            className={`admin-side-link ${activeSection === 'partnerships' ? 'active' : ''}`}
            type="button"
            onClick={() => setActiveSection('partnerships')}
          >
            <span>⇄</span> Partnerships
            <small>Management</small>
          </button>
          <div className="admin-sidebar-footer">
            <span className="admin-status-dot" />
            Platform services connected
          </div>
        </aside>

        <section className="admin-main">
          <div className="admin-page-heading">
            <div>
              <div className="admin-eyebrow">PLATFORM OVERVIEW</div>
              <h1>Administrator dashboard</h1>
              <p>Monitor registrations, organisations and partnership activity.</p>
            </div>
            <div className="admin-heading-actions">
              <button className="admin-secondary-button" onClick={onBack}>
                ← My account
              </button>
              <button
                className="admin-refresh-button"
                onClick={() => void loadDashboard()}
                disabled={loading}
              >
                {loading ? 'Refreshing...' : '↻ Refresh data'}
              </button>
            </div>
          </div>

          {error && (
            <div className="admin-error" role="alert">
              {error}
              <button onClick={() => void loadDashboard()}>Try again</button>
            </div>
          )}

          {loading && !data ? (
            <div className="admin-loading">Loading platform information...</div>
          ) : activeSection === 'resources' ? (
            <AdminResourceManagement token={token} />
          ) : activeSection === 'partnerships' ? (
            <AdminPartnershipManagement token={token} />
          ) : activeSection === 'claims' ? (
            <section className="admin-claims-section">
              <div className="admin-section-heading">
                <div>
                  <h2>Organisation claim requests</h2>
                  <p>Review requests from representatives seeking to manage organisation profiles.</p>
                </div>
                <button className="admin-refresh-button" onClick={() => void loadClaims()} disabled={claimsLoading}>
                  {claimsLoading ? 'Loading...' : '↻ Refresh claims'}
                </button>
              </div>

              {claimsError && <div className="admin-error" role="alert">{claimsError}</div>}
              {reviewMessage && <div className="admin-review-success">{reviewMessage}</div>}

              {claimsLoading ? (
                <div className="admin-loading">Loading claim requests...</div>
              ) : claims.length ? (
                <div className="admin-claim-list">
                  {claims.map((claim) => (
                    <article className="admin-claim-card" key={claim.id}>
                      <div className="admin-claim-heading">
                        <div>
                          <span className="admin-eyebrow">{claim.organisation.type.replaceAll('_', ' ')}</span>
                          <h3>{claim.organisation.name}</h3>
                          <p>{claim.organisation.country} · Submitted {formatDate(claim.createdAt)}</p>
                        </div>
                        <span className={`admin-status status-${claim.status.toLowerCase()}`}>{claim.status}</span>
                      </div>

                      <div className="admin-claim-details">
                        <div><span>Representative</span><strong>{claim.fullName}</strong></div>
                        <div><span>Position</span><strong>{claim.position}</strong></div>
                        <div><span>Work email</span><strong>{claim.workEmail}</strong></div>
                        <div><span>Account email</span><strong>{claim.requester.email}</strong></div>
                      </div>

                      <div className="admin-claim-explanation">
                        <span>Authority statement</span>
                        <p>{claim.explanation}</p>
                      </div>

                      {claim.reviewNotes && (
                        <div className="admin-claim-explanation">
                          <span>Review notes</span>
                          <p>{claim.reviewNotes}</p>
                        </div>
                      )}

                      {claim.status === 'PENDING' && (
                        <div className="admin-claim-review">
                          <label htmlFor={`claim-notes-${claim.id}`}>Review notes (optional)</label>
                          <textarea
                            id={`claim-notes-${claim.id}`}
                            rows={2}
                            value={reviewNotes[claim.id] || ''}
                            onChange={(event) => setReviewNotes((current) => ({
                              ...current, [claim.id]: event.target.value,
                            }))}
                            placeholder="Add a reason or instructions for the representative..."
                          />
                          <div className="admin-claim-actions">
                            <button
                              className="admin-approve-button"
                              disabled={reviewingId === claim.id}
                              onClick={() => void reviewClaim(claim.id, 'APPROVED')}
                            >
                              {reviewingId === claim.id ? 'Processing...' : 'Approve claim'}
                            </button>
                            <button
                              className="admin-reject-button"
                              disabled={reviewingId === claim.id}
                              onClick={() => void reviewClaim(claim.id, 'REJECTED')}
                            >
                              Reject claim
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <div className="admin-empty admin-claims-empty">
                  No organisation claim requests have been submitted.
                </div>
              )}
            </section>
          ) : data ? (
            <>
              <div className="admin-section-heading">
                <h2>Platform statistics</h2>
                <span>Live database figures</span>
              </div>

              <div className="admin-stat-grid">
                {summaryCards.map((card) => (
                  <article className="admin-stat-card" key={card.label}>
                    <span>{card.label}</span>
                    <strong>{card.value.toLocaleString()}</strong>
                  </article>
                ))}
              </div>

              <div className="admin-data-grid">
                <section className="admin-panel">
                  <div className="admin-panel-heading">
                    <div><h2>Recent registrations</h2><p>Latest accounts created on the platform</p></div>
                    <span className="admin-panel-count">{data.recentUsers.length}</span>
                  </div>
                  {data.recentUsers.length ? (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead><tr><th>User</th><th>Role</th><th>Joined</th></tr></thead>
                        <tbody>
                          {data.recentUsers.map((user) => (
                            <tr key={user.id}>
                              <td><strong>{user.firstName} {user.lastName}</strong><span>{user.email}</span></td>
                              <td><span className={`admin-status ${user.platformRole === 'ADMIN' ? 'status-admin' : 'status-user'}`}>{user.platformRole}</span></td>
                              <td>{formatDate(user.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : <p className="admin-empty">No registrations to display.</p>}
                </section>

                <section className="admin-panel">
                  <div className="admin-panel-heading">
                    <div><h2>Organisation directory</h2><p>Recently registered organisations</p></div>
                    <span className="admin-panel-count">{data.recentOrganisations.length}</span>
                  </div>
                  {data.recentOrganisations.length ? (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead><tr><th>Organisation</th><th>Verification</th></tr></thead>
                        <tbody>
                          {data.recentOrganisations.map((organisation) => (
                            <tr key={organisation.id}>
                              <td><strong>{organisation.name}</strong><span>{organisation.type.replaceAll('_', ' ')} · {organisation.country}</span></td>
                              <td><span className={`admin-status ${organisation.verificationStatus === 'VERIFIED' ? 'status-verified' : 'status-unverified'}`}>{organisation.verificationStatus}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : <p className="admin-empty">No organisations to display.</p>}
                </section>

                <section className="admin-panel admin-partnership-panel">
                  <div className="admin-panel-heading">
                    <div><h2>Recent partnership activity</h2><p>Latest partnership requests and decisions</p></div>
                    <span className="admin-panel-count">{data.recentPartnerships.length}</span>
                  </div>
                  {data.recentPartnerships.length ? (
                    <div className="admin-activity-list">
                      {data.recentPartnerships.map((partnership) => (
                        <article className="admin-activity-item" key={partnership.id}>
                          <div className="admin-activity-icon">⇄</div>
                          <div className="admin-activity-content">
                            <strong>{partnership.need?.title ?? 'Need'}{' '}with{' '}{partnership.offer?.title ?? 'Offer'}</strong>
                            <span>Requested by {partnership.requestedByOrganisation?.name ?? 'Unknown organisation'}</span>
                            <small>{formatDate(partnership.createdAt)}</small>
                          </div>
                          <span className={`admin-status status-${partnership.status.toLowerCase()}`}>{partnership.status}</span>
                        </article>
                      ))}
                    </div>
                  ) : <p className="admin-empty">No partnership activity to display.</p>}
                </section>
              </div>
            </>
          ) : null}

          <footer className="admin-footer">
            Ushirikiano Hub · Platform administration · 2026
          </footer>
        </section>
      </div>
    </main>
  )
}

export default AdminDashboard
