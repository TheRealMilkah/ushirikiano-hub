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
          <button className="admin-side-link active" type="button">
            <span>▦</span> Dashboard
          </button>
          <div className="admin-sidebar-label admin-sidebar-section">MANAGEMENT</div>
          <div className="admin-side-link disabled">
            <span>◎</span> Users
            <small>Coming next</small>
          </div>
          <div className="admin-side-link disabled">
            <span>▤</span> Organisations
            <small>Coming next</small>
          </div>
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
                    <div>
                      <h2>Recent registrations</h2>
                      <p>Latest accounts created on the platform</p>
                    </div>
                    <span className="admin-panel-count">{data.recentUsers.length}</span>
                  </div>

                  {data.recentUsers.length ? (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>User</th>
                            <th>Role</th>
                            <th>Joined</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.recentUsers.map((user) => (
                            <tr key={user.id}>
                              <td>
                                <strong>{user.firstName} {user.lastName}</strong>
                                <span>{user.email}</span>
                              </td>
                              <td>
                                <span className={`admin-status ${user.platformRole === 'ADMIN' ? 'status-admin' : 'status-user'}`}>
                                  {user.platformRole}
                                </span>
                              </td>
                              <td>{formatDate(user.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="admin-empty">No registrations to display.</p>
                  )}
                </section>

                <section className="admin-panel">
                  <div className="admin-panel-heading">
                    <div>
                      <h2>Organisation directory</h2>
                      <p>Recently registered organisations</p>
                    </div>
                    <span className="admin-panel-count">{data.recentOrganisations.length}</span>
                  </div>

                  {data.recentOrganisations.length ? (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Organisation</th>
                            <th>Verification</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.recentOrganisations.map((organisation) => (
                            <tr key={organisation.id}>
                              <td>
                                <strong>{organisation.name}</strong>
                                <span>{organisation.type.replaceAll('_', ' ')} · {organisation.country}</span>
                              </td>
                              <td>
                                <span className={`admin-status ${organisation.verificationStatus === 'VERIFIED' ? 'status-verified' : 'status-unverified'}`}>
                                  {organisation.verificationStatus}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="admin-empty">No organisations to display.</p>
                  )}
                </section>

                <section className="admin-panel admin-partnership-panel">
                  <div className="admin-panel-heading">
                    <div>
                      <h2>Recent partnership activity</h2>
                      <p>Latest partnership requests and decisions</p>
                    </div>
                    <span className="admin-panel-count">{data.recentPartnerships.length}</span>
                  </div>

                  {data.recentPartnerships.length ? (
                    <div className="admin-activity-list">
                      {data.recentPartnerships.map((partnership) => (
                        <article className="admin-activity-item" key={partnership.id}>
                          <div className="admin-activity-icon">⇄</div>
                          <div className="admin-activity-content">
                            <strong>
                              {partnership.need?.title ?? 'Need'} 
                              {' '}with{' '}
                              {partnership.offer?.title ?? 'Offer'}
                            </strong>
                            <span>
                              Requested by {partnership.requestedByOrganisation?.name ?? 'Unknown organisation'}
                            </span>
                            <small>{formatDate(partnership.createdAt)}</small>
                          </div>
                          <span className={`admin-status status-${partnership.status.toLowerCase()}`}>
                            {partnership.status}
                          </span>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="admin-empty">No partnership activity to display.</p>
                  )}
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
