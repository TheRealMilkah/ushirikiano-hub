import { useCallback, useEffect, useState } from 'react'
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

function AdminDashboard({ token, onBack, onLogout }: AdminDashboardProps) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeSection, setActiveSection] = useState<'dashboard' | 'claims'>('dashboard')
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
          <div className="admin-side-link disabled">
            <span>⇄</span> Partnerships
            <small>Coming next</small>
          </div>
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
