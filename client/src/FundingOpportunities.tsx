import { useEffect, useState, type FormEvent } from 'react'
import './FundingOpportunities.css'

type Organisation = {
  id: string
  name: string
  country?: string
  membershipRole?: string
  verificationStatus?: string
}

type Opportunity = {
  id: string
  title: string
  description: string
  fundingType: string
  category: string
  amountMin?: number | string | null
  amountMax?: number | string | null
  currency?: string
  country?: string | null
  eligibility?: string | null
  applicationUrl?: string | null
  sourceUrl?: string | null
  deadline?: string | null
  startDate?: string | null
  status: string
  createdAt?: string
  organisation: {
    id: string
    name: string
    type?: string
    country?: string
    verificationStatus?: string
  }
}

type FormValues = {
  title: string
  description: string
  fundingType: string
  category: string
  amountMin: string
  amountMax: string
  currency: string
  country: string
  eligibility: string
  applicationUrl: string
  sourceUrl: string
  deadline: string
  startDate: string
}

const emptyForm: FormValues = {
  title: '',
  description: '',
  fundingType: 'GRANT',
  category: '',
  amountMin: '',
  amountMax: '',
  currency: 'USD',
  country: '',
  eligibility: '',
  applicationUrl: '',
  sourceUrl: '',
  deadline: '',
  startDate: '',
}

const categories = [
  'Agriculture',
  'Climate and Environment',
  'Education',
  'Enterprise Development',
  'Health',
  'Humanitarian',
  'Research and Innovation',
  'Technology',
  'Women and Youth',
  'Other',
]

function formatAmount(value?: number | string | null, currency = 'USD') {
  if (value === null || value === undefined || value === '') return ''
  const amount = Number(value)
  if (!Number.isFinite(amount)) return ''
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatFundingRange(item: Opportunity) {
  const min = formatAmount(item.amountMin, item.currency)
  const max = formatAmount(item.amountMax, item.currency)
  if (min && max) return min === max ? min : `${min} – ${max}`
  return min || max || 'Amount not specified'
}

function formatDate(value?: string | null) {
  if (!value) return 'Not specified'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not specified'
    : date.toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })
}

function readable(value: string) {
  return value.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function FundingOpportunities({ onBack }: { onBack: () => void }) {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [organisations, setOrganisations] = useState<Organisation[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [country, setCountry] = useState('')
  const [selected, setSelected] = useState<Opportunity | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FormValues>(emptyForm)
  const [organisationId, setOrganisationId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const token = localStorage.getItem('ushirikiano_access_token')
  const eligibleOrganisations = organisations.filter(
    (organisation) => ['OWNER', 'ADMIN'].includes(organisation.membershipRole ?? ''),
  )

  useEffect(() => {
    let active = true

    async function loadOpportunities() {
      setLoading(true)
      setError('')
      const params = new URLSearchParams({ page: '1', limit: '24' })
      if (search.trim()) params.set('search', search.trim())
      if (category) params.set('category', category)
      if (country.trim()) params.set('country', country.trim())

      try {
        const response = await fetch(`/api/funding-opportunities?${params}`)
        if (!response.ok) throw new Error('Unable to load funding opportunities.')
        const result = await response.json()
        if (active) {
          setOpportunities(Array.isArray(result) ? result : result.data ?? [])
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load opportunities.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadOpportunities()
    return () => { active = false }
  }, [search, category, country])

  useEffect(() => {
    if (!token) return
    let active = true

    fetch('/api/organisations', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load your organisations.')
        return response.json()
      })
      .then((result) => {
        if (active) {
          const items = Array.isArray(result) ? result : []
          setOrganisations(items)
          const firstEligible = items.find(
            (item: Organisation) => ['OWNER', 'ADMIN'].includes(item.membershipRole ?? ''),
          )
          if (firstEligible) setOrganisationId(firstEligible.id)
        }
      })
      .catch(() => {
        if (active) setOrganisations([])
      })

    return () => { active = false }
  }, [token])

  async function openOpportunity(item: Opportunity) {
    setSelected(item)
    setError('')
    try {
      const response = await fetch(`/api/funding-opportunities/${item.id}`)
      if (!response.ok) throw new Error('Unable to load opportunity details.')
      setSelected(await response.json())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load opportunity details.')
    }
  }

  function updateForm(field: keyof FormValues, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) {
      setError('Please log in before publishing an opportunity.')
      return
    }
    if (!organisationId) {
      setError('Select an organisation that you own or administer.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      fundingType: form.fundingType,
      category: form.category,
      amountMin: form.amountMin ? Number(form.amountMin) : undefined,
      amountMax: form.amountMax ? Number(form.amountMax) : undefined,
      currency: form.currency,
      country: form.country.trim() || undefined,
      eligibility: form.eligibility.trim() || undefined,
      applicationUrl: form.applicationUrl.trim() || undefined,
      sourceUrl: form.sourceUrl.trim() || undefined,
      deadline: form.deadline || undefined,
      startDate: form.startDate || undefined,
    }

    try {
      const createResponse = await fetch(
        `/api/organisations/${organisationId}/funding-opportunities`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        },
      )

      const created = await createResponse.json().catch(() => ({}))
      if (!createResponse.ok) {
        const message = Array.isArray(created.message)
          ? created.message.join(' ')
          : created.message
        throw new Error(message || 'Unable to create this opportunity.')
      }

      const publishResponse = await fetch(`/api/funding-opportunities/${created.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: 'OPEN' }),
      })

      const published = await publishResponse.json().catch(() => ({}))
      if (!publishResponse.ok) {
        throw new Error(
          'The opportunity was saved as a draft, but could not be published. Please try again.',
        )
      }

      setOpportunities((current) => [published, ...current])
      setSelected(published)
      setShowForm(false)
      setForm(emptyForm)
      setNotice('Your funding opportunity has been published.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish this opportunity.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="funding-page">
      <header className="funding-header">
        <a className="funding-brand" href="#home" onClick={(event) => {
          event.preventDefault()
          onBack()
        }}>
          <span className="funding-brand-mark">U</span>
          <span>Ushirikiano<span>Hub</span></span>
        </a>
        <nav>
          <button className="funding-back" onClick={onBack}>← Back to home</button>
          {token ? (
            <button className="funding-login" onClick={() => {
              setSelected(null)
              setShowForm(true)
              setNotice('')
              setError('')
            }}>Post an opportunity +</button>
          ) : (
            <a className="funding-login" href="#login">Log in to publish →</a>
          )}
        </nav>
      </header>

      <main className="funding-main">
        <section className="funding-intro">
          <span className="funding-kicker">FUNDING INTELLIGENCE</span>
          <h1>Find funding for <span>your next idea.</span></h1>
          <p>
            Explore grants, fellowships, financing and calls for proposals
            published by organisations across different sectors.
          </p>
          <div className="funding-intro-note">
            <span>↗</span> Browse opportunities and review eligibility before applying.
          </div>
        </section>

        {notice && <div className="funding-notice">{notice}</div>}
        {error && <div className="funding-error" role="alert">{error}</div>}

        {showForm ? (
          <section className="funding-form-panel">
            <div className="funding-panel-heading">
              <div>
                <span className="funding-kicker">ORGANISATION CONTRIBUTION</span>
                <h2>Publish a funding opportunity</h2>
                <p>Share an opportunity your organisation is authorised to publish.</p>
              </div>
              <button className="funding-close" onClick={() => setShowForm(false)}>✕</button>
            </div>

            {eligibleOrganisations.length === 0 ? (
              <div className="funding-empty">
                <h3>Organisation access required</h3>
                <p>You need an organisation profile with an OWNER or ADMIN membership role to publish funding opportunities.</p>
                {!token && <a href="#login">Log in to continue →</a>}
              </div>
            ) : (
              <form className="funding-form" onSubmit={handlePublish}>
                <label>
                  Publishing organisation
                  <select value={organisationId} onChange={(event) => setOrganisationId(event.target.value)} required>
                    {eligibleOrganisations.map((item) => (
                      <option value={item.id} key={item.id}>{item.name}</option>
                    ))}
                  </select>
                </label>

                <label className="full-field">
                  Opportunity title
                  <input value={form.title} onChange={(event) => updateForm('title', event.target.value)} required maxLength={180} placeholder="e.g. Small Grants for Community Innovation" />
                </label>

                <label>
                  Funding type
                  <select value={form.fundingType} onChange={(event) => updateForm('fundingType', event.target.value)}>
                    <option value="GRANT">Grant</option>
                    <option value="FELLOWSHIP">Fellowship</option>
                    <option value="SCHOLARSHIP">Scholarship</option>
                    <option value="LOAN">Loan / Financing</option>
                    <option value="CHALLENGE">Challenge / Prize</option>
                    <option value="OTHER">Other</option>
                  </select>
                </label>

                <label>
                  Category
                  <select value={form.category} onChange={(event) => updateForm('category', event.target.value)} required>
                    <option value="">Select a category</option>
                    {categories.map((item) => <option value={item} key={item}>{item}</option>)}
                  </select>
                </label>

                <label className="full-field">
                  Description
                  <textarea value={form.description} onChange={(event) => updateForm('description', event.target.value)} required rows={5} placeholder="Describe the opportunity, its objectives and what applicants can expect." />
                </label>

                <label>
                  Minimum amount
                  <input type="number" min="0" step="0.01" value={form.amountMin} onChange={(event) => updateForm('amountMin', event.target.value)} placeholder="Optional" />
                </label>
                <label>
                  Maximum amount
                  <input type="number" min="0" step="0.01" value={form.amountMax} onChange={(event) => updateForm('amountMax', event.target.value)} placeholder="Optional" />
                </label>

                <label>
                  Currency
                  <select value={form.currency} onChange={(event) => updateForm('currency', event.target.value)}>
                    <option value="USD">USD</option>
                    <option value="KES">KES</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="CAD">CAD</option>
                  </select>
                </label>
                <label>
                  Eligible country / region
                  <input value={form.country} onChange={(event) => updateForm('country', event.target.value)} placeholder="e.g. Kenya or Global" />
                </label>

                <label>
                  Application deadline
                  <input type="date" value={form.deadline} onChange={(event) => updateForm('deadline', event.target.value)} />
                </label>
                <label>
                  Opening date
                  <input type="date" value={form.startDate} onChange={(event) => updateForm('startDate', event.target.value)} />
                </label>

                <label className="full-field">
                  Eligibility
                  <textarea value={form.eligibility} onChange={(event) => updateForm('eligibility', event.target.value)} rows={3} placeholder="Who can apply? Include geographic, organisation or applicant requirements." />
                </label>

                <label className="full-field">
                  Application URL
                  <input type="url" value={form.applicationUrl} onChange={(event) => updateForm('applicationUrl', event.target.value)} placeholder="https://..." />
                </label>
                <label className="full-field">
                  Source / announcement URL
                  <input type="url" value={form.sourceUrl} onChange={(event) => updateForm('sourceUrl', event.target.value)} placeholder="https://..." />
                </label>

                <div className="funding-form-actions full-field">
                  <button type="button" className="funding-cancel" onClick={() => setShowForm(false)}>Cancel</button>
                  <button type="submit" className="funding-submit" disabled={saving}>
                    {saving ? 'Publishing...' : 'Publish opportunity →'}
                  </button>
                </div>
              </form>
            )}
          </section>
        ) : selected ? (
          <section className="funding-detail">
            <button className="funding-back-detail" onClick={() => setSelected(null)}>← All opportunities</button>
            <div className="funding-detail-top">
              <div>
                <span className="funding-tag">{readable(selected.fundingType)}</span>
                <span className="funding-tag muted-tag">{selected.category}</span>
              </div>
              <span className="funding-status">{readable(selected.status)}</span>
            </div>
            <h2>{selected.title}</h2>
            <p className="funding-publisher">
              Published by <strong>{selected.organisation?.name ?? 'Organisation'}</strong>
              {selected.organisation?.verificationStatus === 'VERIFIED' && <span className="verified-mark">✓ Verified</span>}
            </p>
            <div className="funding-detail-stats">
              <div><span>Funding amount</span><strong>{formatFundingRange(selected)}</strong></div>
              <div><span>Application deadline</span><strong>{formatDate(selected.deadline)}</strong></div>
              <div><span>Eligible location</span><strong>{selected.country || 'Not specified'}</strong></div>
              <div><span>Opening date</span><strong>{formatDate(selected.startDate)}</strong></div>
            </div>
            <div className="funding-detail-copy">
              <h3>About this opportunity</h3>
              <p>{selected.description}</p>
              {selected.eligibility && <><h3>Eligibility</h3><p>{selected.eligibility}</p></>}
            </div>
            <div className="funding-detail-actions">
              {selected.applicationUrl ? (
                <a className="funding-submit" href={selected.applicationUrl} target="_blank" rel="noreferrer">Go to application →</a>
              ) : (
                <span className="funding-no-link">Application link not provided</span>
              )}
              {selected.sourceUrl && <a className="funding-source" href={selected.sourceUrl} target="_blank" rel="noreferrer">View original announcement ↗</a>}
            </div>
          </section>
        ) : (
          <>
            <section className="funding-filters">
              <label className="funding-search">
                <span>⌕</span>
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search funding opportunities..." />
              </label>
              <select aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="">All categories</option>
                {categories.map((item) => <option value={item} key={item}>{item}</option>)}
              </select>
              <input aria-label="Filter by country" value={country} onChange={(event) => setCountry(event.target.value)} placeholder="Country or region" />
            </section>

            <div className="funding-results-heading">
              <div>
                <span className="funding-kicker">DISCOVER</span>
                <h2>Available opportunities</h2>
              </div>
              <span>{opportunities.length} {opportunities.length === 1 ? 'opportunity' : 'opportunities'}</span>
            </div>

            {loading ? (
              <div className="funding-empty">Loading funding opportunities...</div>
            ) : opportunities.length === 0 ? (
              <div className="funding-empty">
                <div className="funding-empty-icon">⌕</div>
                <h3>No opportunities found</h3>
                <p>There are no published opportunities matching these filters yet. Try another search or check back later.</p>
                {(search || category || country) && (
                  <button className="funding-reset" onClick={() => { setSearch(''); setCategory(''); setCountry('') }}>Clear filters</button>
                )}
              </div>
            ) : (
              <div className="funding-grid">
                {opportunities.map((item) => (
                  <article className="funding-card" key={item.id}>
                    <div className="funding-card-top">
                      <span className="funding-tag">{readable(item.fundingType)}</span>
                      <span className="funding-card-category">{item.category}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p className="funding-card-description">{item.description}</p>
                    <div className="funding-card-amount">{formatFundingRange(item)}</div>
                    <div className="funding-card-meta">
                      <span>◉ {item.country || 'Location not specified'}</span>
                      <span>◷ Deadline: {formatDate(item.deadline)}</span>
                    </div>
                    <div className="funding-card-footer">
                      <span>{item.organisation?.name ?? 'Organisation'}</span>
                      <button onClick={() => openOpportunity(item)}>View details →</button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="funding-footer">
        <span>UshirikianoHub</span>
        <span>Connecting organisations. Coordinating contributions. Creating progress.</span>
        <button onClick={onBack}>Back to home ↑</button>
      </footer>
    </div>
  )
}

export default FundingOpportunities
