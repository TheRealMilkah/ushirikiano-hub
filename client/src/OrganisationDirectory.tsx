import { useEffect, useState } from 'react'
import './OrganisationDirectory.css'

type Organisation = {
  id: string
  name: string
  type: string
  description: string | null
  website: string | null
  country: string
  county: string | null
  verificationStatus: string
  sourceUrl: string | null
  isClaimed: boolean
  createdAt?: string
}

type DirectoryResponse = {
  data: Organisation[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

const organisationTypes = [
  ['NGO', 'NGOs'],
  ['FOUNDATION', 'Foundations'],
  ['MULTILATERAL', 'Multilateral organisations'],
  ['BILATERAL', 'Bilateral agencies'],
  ['DEVELOPMENT_AGENCY', 'Development agencies'],
  ['DEVELOPMENT_CONTRACTOR', 'Development contractors'],
  ['COMPANY', 'Companies'],
  ['UNIVERSITY', 'Universities'],
  ['SCHOOL', 'Schools'],
  ['RESEARCH_INSTITUTION', 'Research institutions'],
  ['IMPACT_INVESTOR', 'Impact investors'],
  ['COMMUNITY_ORGANISATION', 'Community organisations'],
  ['OTHER', 'Other'],
]

const countries = [
  'Kenya',
  'United States',
  'United Kingdom',
  'Switzerland',
  'Italy',
  'Côte d’Ivoire',
  'Canada',
  'Germany',
  'Netherlands',
  'Sweden',
  'Denmark',
  'France',
  'Japan',
  'India',
]

function readableType(type: string) {
  return organisationTypes.find(([value]) => value === type)?.[1] ?? type.replaceAll('_', ' ')
}

function ClaimFields({
  claimForm,
  setClaimForm,
  claimSubmitting,
}: {
  claimForm: {
    fullName: string
    position: string
    workEmail: string
    explanation: string
  }
  setClaimForm: (value: {
    fullName: string
    position: string
    workEmail: string
    explanation: string
  }) => void
  claimSubmitting: boolean
}) {
  return (
    <>
      <div className="claim-form-grid">
        <label>
          Full name
          <input required value={claimForm.fullName}
            onChange={(event) => setClaimForm({ ...claimForm, fullName: event.target.value })} />
        </label>
        <label>
          Position / role
          <input required value={claimForm.position}
            onChange={(event) => setClaimForm({ ...claimForm, position: event.target.value })} />
        </label>
        <label>
          Work email
          <input required type="email" value={claimForm.workEmail}
            onChange={(event) => setClaimForm({ ...claimForm, workEmail: event.target.value })} />
        </label>
      </div>
      <label>
        Explain your authority to represent this organisation
        <textarea required rows={4} value={claimForm.explanation}
          onChange={(event) => setClaimForm({ ...claimForm, explanation: event.target.value })} />
      </label>
      <button type="submit" disabled={claimSubmitting}>
        {claimSubmitting ? 'Submitting...' : 'Resubmit claim'}
      </button>
    </>
  )
}

function OrganisationDirectory({ onBack }: { onBack: () => void }) {
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [country, setCountry] = useState('')
  const [page, setPage] = useState(1)
  const [directory, setDirectory] = useState<DirectoryResponse | null>(null)
  const [selected, setSelected] = useState<Organisation | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [claimStatus, setClaimStatus] = useState<any>(null)
  const [claimForm, setClaimForm] = useState({
    fullName: '',
    position: '',
    workEmail: '',
    explanation: '',
  })
  const [claimSubmitting, setClaimSubmitting] = useState(false)
  const [claimMessage, setClaimMessage] = useState('')

  const accessToken = localStorage.getItem('ushirikiano_access_token')

  useEffect(() => {
    const controller = new AbortController()

    async function loadDirectory() {
      setLoading(true)
      setError('')

      const params = new URLSearchParams({
        page: String(page),
        limit: '12',
      })

      if (search.trim()) params.set('search', search.trim())
      if (type) params.set('type', type)
      if (country) params.set('country', country)

      try {
        const response = await fetch(`/api/organisations/directory?${params}`, {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error('Unable to load the organisation directory.')
        }

        const result: DirectoryResponse = await response.json()
        setDirectory(result)
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err.message)
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadDirectory()
    return () => controller.abort()
  }, [search, type, country, page])

  async function openProfile(organisation: Organisation) {
    setSelected(organisation)
    setError('')

    try {
      const response = await fetch(`/api/organisations/directory/${organisation.id}`)
      if (!response.ok) throw new Error('Unable to load this organisation profile.')
      const profile: Organisation = await response.json()
      setSelected(profile)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load profile.')
    }
  }

  useEffect(() => {
    if (!selected || !accessToken) {
      setClaimStatus(null)
      return
    }

    let active = true

    async function loadClaimStatus() {
      try {
        const response = await fetch(
          `/api/organisations/${selected!.id}/claim-status`,
          { headers: { Authorization: `Bearer ${accessToken}` } },
        )

        if (response.ok) {
          const result = await response.json()
          if (active) setClaimStatus(result)
        }
      } catch {
        // Claim status is optional; the public profile remains available.
      }
    }

    loadClaimStatus()
    return () => { active = false }
  }, [selected?.id, accessToken])

  async function submitClaim(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected || !accessToken) return

    setClaimSubmitting(true)
    setClaimMessage('')

    try {
      const response = await fetch(
        `/api/organisations/${selected.id}/claim`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify(claimForm),
        },
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.message || 'Unable to submit the claim request.',
        )
      }

      setClaimStatus(result.claim ?? result)
      setClaimMessage('Your claim request has been submitted for review.')
    } catch (err) {
      setClaimMessage(
        err instanceof Error ? err.message : 'Unable to submit your request.',
      )
    } finally {
      setClaimSubmitting(false)
    }
  }

  function resetFilters() {
    setSearch('')
    setType('')
    setCountry('')
    setPage(1)
  }

  return (
    <div className="directory-page">
      <header className="directory-header">
        <a className="directory-brand" href="#home" onClick={(event) => {
          event.preventDefault()
          onBack()
        }}>
          <span className="directory-brand-mark">U</span>
          <span>Ushirikiano<span>Hub</span></span>
        </a>
        <nav>
          <button className="directory-back" onClick={onBack}>← Back to home</button>
          <a className="directory-join" href="#register">Join the platform →</a>
        </nav>
      </header>

      {selected ? (
        <main className="directory-profile">
          <button className="directory-back profile-back" onClick={() => setSelected(null)}>
            ← Back to directory
          </button>

          <div className="profile-heading">
            <div className="profile-avatar">{selected.name.charAt(0).toUpperCase()}</div>
            <div>
              <span className="directory-kicker">{readableType(selected.type)}</span>
              <h1>{selected.name}</h1>
              <p>{selected.country}{selected.county ? ` · ${selected.county}` : ''}</p>
              <div className="directory-statuses">
                <span className={selected.isClaimed ? 'status claimed' : 'status unclaimed'}>
                  {selected.isClaimed ? 'Claimed profile' : 'Unclaimed profile'}
                </span>
                <span className={`status ${selected.verificationStatus.toLowerCase()}`}>
                  {selected.verificationStatus === 'VERIFIED'
                    ? 'Verified'
                    : selected.verificationStatus === 'PENDING'
                      ? 'Verification pending'
                      : selected.verificationStatus === 'REJECTED'
                        ? 'Not verified'
                        : 'Not yet verified'}
                </span>
              </div>
            </div>
          </div>

          <section className="profile-information">
            <h2>About this organisation</h2>
            <p>{selected.description || 'No organisation description has been provided yet.'}</p>

            <div className="profile-details">
              <div>
                <span>Organisation type</span>
                <strong>{readableType(selected.type)}</strong>
              </div>
              <div>
                <span>Country</span>
                <strong>{selected.country}</strong>
              </div>
              {selected.county && (
                <div>
                  <span>County / Region</span>
                  <strong>{selected.county}</strong>
                </div>
              )}
              {selected.website && (
                <div>
                  <span>Website</span>
                  <a href={selected.website} target="_blank" rel="noreferrer">{selected.website}</a>
                </div>
              )}
            </div>

            <div className="profile-notice">
              {selected.isClaimed
                ? 'This organisation has an account holder on Ushirikiano Hub.'
                : 'This is a public directory listing. It has not yet been claimed by an organisation representative.'}
            </div>

            {!selected.isClaimed && (
              <section className="claim-section">
                <h2>Are you an authorized representative?</h2>
                <p>
                  Submit a claim request to manage this organisation’s profile.
                  Our team will review the information before granting access.
                </p>

                {!accessToken ? (
                  <div className="claim-login-notice">
                    Sign in or create an account to submit an organisation claim.
                    <a href="#register"> Join the platform →</a>
                  </div>
                ) : claimStatus ? (
                  <div className="claim-status-panel">
                    <strong>
                      Claim status: {claimStatus.status || 'Submitted'}
                    </strong>
                    <p>
                      {claimStatus.status === 'PENDING'
                        ? 'Your request is awaiting administrator review.'
                        : claimStatus.status === 'REJECTED'
                          ? 'Your previous request was declined. You may submit a new request below.'
                          : claimStatus.status === 'APPROVED'
                            ? 'Your claim has been approved.'
                            : 'Your request has been received.'}
                    </p>
                    {claimStatus.reviewNotes && (
                      <p className="claim-review-notes">
                        <strong>Administrator notes:</strong> {claimStatus.reviewNotes}
                      </p>
                    )}
                    {claimStatus.status === 'REJECTED' && (
                      <form className="claim-form" onSubmit={submitClaim}>
                        <ClaimFields
                          claimForm={claimForm}
                          setClaimForm={setClaimForm}
                          claimSubmitting={claimSubmitting}
                        />
                      </form>
                    )}
                  </div>
                ) : (
                  <form className="claim-form" onSubmit={submitClaim}>
                    <div className="claim-form-grid">
                      <label>
                        Full name
                        <input
                          required
                          value={claimForm.fullName}
                          onChange={(event) => setClaimForm({
                            ...claimForm, fullName: event.target.value,
                          })}
                          placeholder="Your full name"
                        />
                      </label>
                      <label>
                        Position / role
                        <input
                          required
                          value={claimForm.position}
                          onChange={(event) => setClaimForm({
                            ...claimForm, position: event.target.value,
                          })}
                          placeholder="Your role in the organisation"
                        />
                      </label>
                      <label>
                        Work email
                        <input
                          required
                          type="email"
                          value={claimForm.workEmail}
                          onChange={(event) => setClaimForm({
                            ...claimForm, workEmail: event.target.value,
                          })}
                          placeholder="name@organisation.org"
                        />
                      </label>
                    </div>
                    <label>
                      Explain your authority to represent this organisation
                      <textarea
                        required
                        rows={4}
                        value={claimForm.explanation}
                        onChange={(event) => setClaimForm({
                          ...claimForm, explanation: event.target.value,
                        })}
                        placeholder="Describe your role and why you are authorized to manage this profile."
                      />
                    </label>
                    <button type="submit" disabled={claimSubmitting}>
                      {claimSubmitting ? 'Submitting...' : 'Submit claim request'}
                    </button>
                  </form>
                )}

                {claimMessage && (
                  <div className="claim-feedback">{claimMessage}</div>
                )}
              </section>
            )}

            {selected.sourceUrl && (
              <p className="profile-source">
                <a href={selected.sourceUrl} target="_blank" rel="noreferrer">View source information ↗</a>
              </p>
            )}
          </section>
        </main>
      ) : (
        <>
          <section className="directory-hero">
            <div className="directory-kicker">DISCOVER THE DEVELOPMENT ECOSYSTEM</div>
            <h1>Organisation <span>Directory</span></h1>
            <p>
              Explore organisations working across development, enterprise,
              research and community initiatives. Find potential partners and
              discover where collaboration could begin.
            </p>
            <div className="directory-count">
              <strong>{directory?.pagination.total ?? '—'}</strong>
              <span>organisations listed</span>
            </div>
          </section>

          <main className="directory-content">
            <div className="directory-toolbar">
              <div className="directory-search">
                <span>⌕</span>
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setPage(1)
                  }}
                  placeholder="Search organisations by name or description"
                  aria-label="Search organisations"
                />
              </div>

              <select
                value={type}
                onChange={(event) => {
                  setType(event.target.value)
                  setPage(1)
                }}
                aria-label="Filter by organisation type"
              >
                <option value="">All organisation types</option>
                {organisationTypes.map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>

              <select
                value={country}
                onChange={(event) => {
                  setCountry(event.target.value)
                  setPage(1)
                }}
                aria-label="Filter by country"
              >
                <option value="">All countries</option>
                {countries.map((item) => <option value={item} key={item}>{item}</option>)}
              </select>

              {(search || type || country) && (
                <button className="clear-filters" onClick={resetFilters}>Clear filters</button>
              )}
            </div>

            <div className="directory-results-heading">
              <div>
                <h2>Explore organisations</h2>
                <p>
                  {directory
                    ? `Showing ${directory.data.length} of ${directory.pagination.total} organisations`
                    : 'Browse the directory'}
                </p>
              </div>
              <span>Public directory listings</span>
            </div>

            {error && <div className="directory-error">{error}</div>}

            {loading ? (
              <div className="directory-empty">Loading organisations...</div>
            ) : directory?.data.length ? (
              <div className="organisation-grid">
                {directory.data.map((organisation) => (
                  <article className="organisation-card" key={organisation.id}>
                    <div className="organisation-card-top">
                      <div className="organisation-avatar">
                        {organisation.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="organisation-type">{readableType(organisation.type)}</span>
                    </div>
                    <h3>{organisation.name}</h3>
                    <p className="organisation-location">⌖ {organisation.country}</p>
                    <p className="organisation-description">
                      {organisation.description || 'Organisation profile listed in the Ushirikiano Hub directory.'}
                    </p>
                    <div className="organisation-card-bottom">
                      <span className={`status ${organisation.isClaimed ? 'claimed' : 'unclaimed'}`}>
                        {organisation.isClaimed ? 'Claimed' : 'Unclaimed'}
                      </span>
                      <span className={`status ${organisation.verificationStatus.toLowerCase()}`}>
                        {organisation.verificationStatus === 'VERIFIED' ? 'Verified' : 'Unverified'}
                      </span>
                    </div>
                    <button className="view-profile" onClick={() => openProfile(organisation)}>
                      View organisation <span>→</span>
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="directory-empty">
                <div className="empty-icon">⌕</div>
                <h3>No organisations found</h3>
                <p>Try a different search term or adjust your filters.</p>
                <button className="clear-filters" onClick={resetFilters}>Clear filters</button>
              </div>
            )}

            {directory && directory.pagination.totalPages > 1 && (
              <div className="directory-pagination">
                <button
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => current - 1)}
                >
                  ← Previous
                </button>
                <span>Page {page} of {directory.pagination.totalPages}</span>
                <button
                  disabled={page >= directory.pagination.totalPages || loading}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next →
                </button>
              </div>
            )}
          </main>
        </>
      )}

      <footer className="directory-footer">
        <span>© 2026 Ushirikiano Hub</span>
        <span>Connecting organisations. Coordinating contributions. Creating progress.</span>
      </footer>
    </div>
  )
}

export default OrganisationDirectory
