import { useEffect, useState } from 'react'
import './UserDashboard.css'
import VerificationCentre from './VerificationCentre'

type DashboardData = {
  user: {
    firstName: string
    lastName: string
    email: string
  }
  summary: {
    organisations: number
    needs: number
    offers: number
    partnerships: number
  }
  organisations: {
    id: string
    name: string
    type: string
    country: string
    county?: string | null
    role: string
    verificationStatus: string
    _count: {
      needs: number
      offers: number
      fundingOpportunities: number
      tenders: number
    }
    needs: {
      id: string
      title: string
      category: string
      status: string
      createdAt: string
    }[]
    offers: {
      id: string
      title: string
      category: string
      status: string
      createdAt: string
    }[]
  }[]
  partnerships: {
    id: string
    status: string
    createdAt: string
    need: {
      title: string
      organisation: { name: string }
    }
    offer: {
      title: string
      organisation: { name: string }
    }
    requestedByOrganisation: { name: string }
  }[]
}

type Props = {
  token: string
  onBack: () => void
  onLogout: () => void
}

function UserDashboard({ token, onBack, onLogout }: Props) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    fetch('/api/auth/dashboard', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(result.message || 'Unable to load your dashboard.')
        }
        return result
      })
      .then((result) => {
        if (active) setData(result)
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load your dashboard.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [token])

  if (loading) {
    return <main className="user-dashboard"><p className="dashboard-loading">Loading your dashboard...</p></main>
  }

  if (error || !data) {
    return (
      <main className="user-dashboard">
        <div className="dashboard-error">
          <h1>Dashboard unavailable</h1>
          <p>{error || 'Your dashboard could not be loaded.'}</p>
          <button onClick={onBack}>Back to account</button>
        </div>
      </main>
    )
  }

  const recentActivity = data.organisations.flatMap((organisation) => [
    ...organisation.needs.map((item) => ({
      id: item.id,
      title: item.title,
      category: 'Need',
      organisation: organisation.name,
      date: item.createdAt,
    })),
    ...organisation.offers.map((item) => ({
      id: item.id,
      title: item.title,
      category: 'Offer',
      organisation: organisation.name,
      date: item.createdAt,
    })),
  ]).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6)

  return (
    <main className="user-dashboard">
      <header className="dashboard-header">
        <a className="dashboard-brand" href="#home" onClick={(event) => {
          event.preventDefault()
          onBack()
        }}>
          <span className="dashboard-brand-mark">U</span>
          <span>Ushirikiano<span>Hub</span></span>
        </a>
        <div className="dashboard-header-actions">
          <button className="dashboard-secondary-button" onClick={onBack}>Account settings</button>
          <button className="dashboard-logout" onClick={onLogout}>Log out</button>
        </div>
      </header>

      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">USER DASHBOARD</span>
          <h1>Welcome back{data.user.firstName ? `, ${data.user.firstName}` : ''}.</h1>
          <p>Keep track of your organisation activity, discover opportunities and build partnerships.</p>
        </div>
        <a href="#directory">Explore organisations <span>→</span></a>
      </section>

      <section className="dashboard-stats">
        {[
          ['Organisations', data.summary.organisations],
          ['Published needs', data.summary.needs],
          ['Published offers', data.summary.offers],
          ['Partnership activity', data.summary.partnerships],
        ].map(([label, value]) => (
          <article className="dashboard-stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </section>

      <section className="dashboard-panel" style={{ marginBottom: 24 }}>
        <VerificationCentre token={token} />
      </section>

      <section className="dashboard-main-grid">
        <div className="dashboard-panel dashboard-organisations">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">YOUR NETWORK</span>
              <h2>Organisation profiles</h2>
            </div>
            <a href="#directory">Explore directory →</a>
          </div>

          {data.organisations.length ? (
            <div className="dashboard-organisation-list">
              {data.organisations.map((organisation) => (
                <article className="dashboard-organisation" key={organisation.id}>
                  <div className="dashboard-organisation-top">
                    <div>
                      <h3>{organisation.name}</h3>
                      <p>{organisation.type.replaceAll('_', ' ')} · {organisation.country}</p>
                    </div>
                    <span className="dashboard-role">{organisation.role}</span>
                  </div>
                  <div className="dashboard-organisation-meta">
                    <span>{organisation.verificationStatus.replaceAll('_', ' ')}</span>
                    <span>{organisation._count.needs} needs</span>
                    <span>{organisation._count.offers} offers</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="dashboard-empty">
              <h3>Set up your organisation profile</h3>
              <p>Add an organisation to publish needs, share offers and connect with potential partners.</p>
              <button onClick={onBack}>Create organisation profile →</button>
            </div>
          )}
        </div>

        <aside className="dashboard-panel dashboard-shortcuts">
          <span className="dashboard-eyebrow">DISCOVER</span>
          <h2>Explore the platform</h2>
          <a href="#funding"><span>Funding opportunities</span><b>→</b></a>
          <a href="#tenders"><span>Tenders and procurement</span><b>→</b></a>
          <a href="#marketplace"><span>Partnership marketplace</span><b>→</b></a>
          <a href="#resources"><span>Resources and intelligence</span><b>→</b></a>
          <a href="#directory"><span>Organisation directory</span><b>→</b></a>
        </aside>
      </section>

      <section className="dashboard-main-grid dashboard-lower-grid">
        <div className="dashboard-panel">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">LATEST UPDATES</span>
              <h2>Recent needs and offers</h2>
            </div>
            <a href="#marketplace">Open marketplace →</a>
          </div>

          {recentActivity.length ? (
            <div className="dashboard-activity-list">
              {recentActivity.map((item) => (
                <article className="dashboard-activity" key={`${item.category}-${item.id}`}>
                  <span className="dashboard-activity-type">{item.category}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.organisation} · {new Date(item.date).toLocaleDateString()}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="dashboard-muted">Your organisation's recent needs and offers will appear here.</p>
          )}
        </div>

        <div className="dashboard-panel">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">COLLABORATION</span>
              <h2>Partnership activity</h2>
            </div>
            <a href="#marketplace">Explore →</a>
          </div>

          {data.partnerships.length ? (
            <div className="dashboard-partnership-list">
              {data.partnerships.slice(0, 5).map((partnership) => (
                <article className="dashboard-partnership" key={partnership.id}>
                  <div>
                    <h3>{partnership.need.title}</h3>
                    <p>{partnership.need.organisation.name} · {partnership.offer.organisation.name}</p>
                  </div>
                  <span className={`dashboard-status status-${partnership.status.toLowerCase()}`}>
                    {partnership.status.replaceAll('_', ' ')}
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <p className="dashboard-muted">Partnership requests involving your organisations will appear here.</p>
          )}
        </div>
      </section>

      <footer className="dashboard-footer">
        <span>{data.user.email}</span>
        <button onClick={onBack}>Manage account</button>
      </footer>
    </main>
  )
}

export default UserDashboard
