import { useEffect, useState, type FormEvent } from 'react'
import './Tenders.css'

type Organisation = {
  id: string
  name: string
  membershipRole?: string
}

type Tender = {
  id: string
  title: string
  description: string
  category: string
  procurementType: string
  referenceNumber?: string | null
  country?: string | null
  eligibility?: string | null
  estimatedValue?: number | string | null
  currency?: string
  issueDate?: string | null
  deadline?: string | null
  documentUrl?: string | null
  submissionUrl?: string | null
  contactInstructions?: string | null
  status: string
  organisation?: {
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
  category: string
  procurementType: string
  referenceNumber: string
  country: string
  eligibility: string
  estimatedValue: string
  currency: string
  issueDate: string
  deadline: string
  documentUrl: string
  submissionUrl: string
  contactInstructions: string
}

const emptyForm: FormValues = {
  title: '',
  description: '',
  category: '',
  procurementType: 'GOODS',
  referenceNumber: '',
  country: '',
  eligibility: '',
  estimatedValue: '',
  currency: 'USD',
  issueDate: '',
  deadline: '',
  documentUrl: '',
  submissionUrl: '',
  contactInstructions: '',
}

const categories = [
  'Agriculture',
  'Construction and Infrastructure',
  'Consultancy',
  'Education',
  'Health',
  'ICT and Technology',
  'Logistics and Transport',
  'Professional Services',
  'Supplies and Equipment',
  'Other',
]

function readable(value: string) {
  return value.replaceAll('_', ' ').toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function formatDate(value?: string | null) {
  if (!value) return 'Not specified'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not specified'
    : date.toLocaleDateString('en', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
}

function formatValue(value?: number | string | null, currency = 'USD') {
  if (value === null || value === undefined || value === '') {
    return 'Value not specified'
  }

  const amount = Number(value)
  if (!Number.isFinite(amount)) return 'Value not specified'

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

export default function Tenders({ onBack }: { onBack: () => void }) {
  const [tenders, setTenders] = useState<Tender[]>([])
  const [organisations, setOrganisations] = useState<Organisation[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [country, setCountry] = useState('')
  const [procurementType, setProcurementType] = useState('')
  const [selected, setSelected] = useState<Tender | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FormValues>(emptyForm)
  const [organisationId, setOrganisationId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const token = localStorage.getItem('ushirikiano_access_token')
  const eligibleOrganisations = organisations.filter(
    (item) => ['OWNER', 'ADMIN'].includes(item.membershipRole ?? ''),
  )

  useEffect(() => {
    let active = true

    async function loadTenders() {
      setLoading(true)
      setError('')

      const params = new URLSearchParams({ page: '1', limit: '24' })
      if (search.trim()) params.set('search', search.trim())
      if (category) params.set('category', category)
      if (country.trim()) params.set('country', country.trim())
      if (procurementType) params.set('procurementType', procurementType)

      try {
        const response = await fetch(`/api/tenders?${params}`)
        if (!response.ok) throw new Error('Unable to load tenders.')
        const result = await response.json()

        if (active) {
          setTenders(Array.isArray(result) ? result : result.data ?? [])
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load tenders.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadTenders()
    return () => { active = false }
  }, [search, category, country, procurementType])

  useEffect(() => {
    if (!token) return
    let active = true

    fetch('/api/organisations', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load organisations.')
        return response.json()
      })
      .then((result) => {
        if (!active) return
        const items = Array.isArray(result) ? result : []
        setOrganisations(items)
        const first = items.find(
          (item: Organisation) =>
            ['OWNER', 'ADMIN'].includes(item.membershipRole ?? ''),
        )
        if (first) setOrganisationId(first.id)
      })
      .catch(() => {
        if (active) setOrganisations([])
      })

    return () => { active = false }
  }, [token])

  async function openTender(item: Tender) {
    setSelected(item)
    setError('')

    try {
      const response = await fetch(`/api/tenders/${item.id}`)
      if (!response.ok) throw new Error('Unable to load tender details.')
      setSelected(await response.json())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load tender details.')
    }
  }

  function updateForm(field: keyof FormValues, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!token) {
      setError('Please log in before publishing a tender.')
      return
    }

    if (!organisationId) {
      setError('Select an organisation that you own or administer.')
      return
    }

    if (form.deadline && form.issueDate && form.deadline < form.issueDate) {
      setError('The tender deadline cannot be earlier than its issue date.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      procurementType: form.procurementType,
      referenceNumber: form.referenceNumber.trim() || undefined,
      country: form.country.trim() || undefined,
      eligibility: form.eligibility.trim() || undefined,
      estimatedValue: form.estimatedValue
        ? Number(form.estimatedValue)
        : undefined,
      currency: form.currency,
      issueDate: form.issueDate || undefined,
      deadline: form.deadline || undefined,
      documentUrl: form.documentUrl.trim() || undefined,
      submissionUrl: form.submissionUrl.trim() || undefined,
      contactInstructions: form.contactInstructions.trim() || undefined,
    }

    try {
      const createResponse = await fetch(
        `/api/organisations/${organisationId}/tenders`,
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
        throw new Error(message || 'Unable to create this tender.')
      }

      const isUpcoming =
        form.issueDate && new Date(`${form.issueDate}T00:00:00`) > new Date()

      const publishResponse = await fetch(`/api/tenders/${created.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: isUpcoming ? 'UPCOMING' : 'OPEN' }),
      })

      const published = await publishResponse.json().catch(() => ({}))

      if (!publishResponse.ok) {
        throw new Error(
          'The tender was saved as a draft, but could not be published. Please try again.',
        )
      }

      setTenders((current) => [published, ...current])
      setSelected(published)
      setShowForm(false)
      setForm(emptyForm)
      setNotice('Your tender has been published.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish this tender.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="tenders-page">
      <header className="tenders-header">
        <a
          className="tenders-brand"
          href="#home"
          onClick={(event) => {
            event.preventDefault()
            onBack()
          }}
        >
          <span className="tenders-brand-mark">U</span>
          <span>Ushirikiano<span>Hub</span></span>
        </a>

        <nav>
          <button className="tenders-back" onClick={onBack}>
            ← Back to home
          </button>
          {token ? (
            <button
              className="tenders-primary"
              onClick={() => {
                setSelected(null)
                setShowForm(true)
                setNotice('')
                setError('')
              }}
            >
              Publish a tender +
            </button>
          ) : (
            <a className="tenders-primary" href="#login">
              Log in to publish →
            </a>
          )}
        </nav>
      </header>

      <main className="tenders-main">
        <section className="tenders-intro">
          <span className="tenders-kicker">PROCUREMENT AND CONTRACTING</span>
          <h1>Discover procurement <span>opportunities.</span></h1>
          <p>
            Find tenders, requests for proposals and procurement notices
            published by organisations across different sectors and markets.
          </p>
          <div className="tenders-intro-note">
            <span>↗</span> Review requirements, deadlines and submission instructions.
          </div>
        </section>

        {notice && <div className="tenders-notice">{notice}</div>}
        {error && <div className="tenders-error" role="alert">{error}</div>}

        {showForm ? (
          <section className="tenders-panel">
            <div className="tenders-panel-heading">
              <div>
                <span className="tenders-kicker">ORGANISATION CONTRIBUTION</span>
                <h2>Publish a procurement notice</h2>
                <p>Share a tender your organisation is authorised to publish.</p>
              </div>
              <button
                className="tenders-close"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                ✕
              </button>
            </div>

            {eligibleOrganisations.length === 0 ? (
              <div className="tenders-empty">
                <h3>Organisation access required</h3>
                <p>
                  You need an organisation profile with an OWNER or ADMIN
                  membership role to publish tenders.
                </p>
                {!token && <a href="#login">Log in to continue →</a>}
              </div>
            ) : (
              <form className="tenders-form" onSubmit={handlePublish}>
                <label className="tenders-full">
                  Publishing organisation
                  <select
                    value={organisationId}
                    onChange={(event) => setOrganisationId(event.target.value)}
                    required
                  >
                    {eligibleOrganisations.map((item) => (
                      <option value={item.id} key={item.id}>{item.name}</option>
                    ))}
                  </select>
                </label>

                <label className="tenders-full">
                  Tender title
                  <input
                    value={form.title}
                    onChange={(event) => updateForm('title', event.target.value)}
                    required
                    maxLength={180}
                    placeholder="Enter the procurement notice title"
                  />
                </label>

                <label>
                  Procurement type
                  <select
                    value={form.procurementType}
                    onChange={(event) => updateForm('procurementType', event.target.value)}
                    required
                  >
                    <option value="GOODS">Goods</option>
                    <option value="WORKS">Works</option>
                    <option value="SERVICES">Services</option>
                    <option value="CONSULTANCY">Consultancy</option>
                    <option value="OTHER">Other</option>
                  </select>
                </label>

                <label>
                  Category
                  <select
                    value={form.category}
                    onChange={(event) => updateForm('category', event.target.value)}
                    required
                  >
                    <option value="">Select a category</option>
                    {categories.map((item) => (
                      <option value={item} key={item}>{item}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Reference number
                  <input
                    value={form.referenceNumber}
                    onChange={(event) => updateForm('referenceNumber', event.target.value)}
                    placeholder="Optional"
                  />
                </label>

                <label>
                  Country / location
                  <input
                    value={form.country}
                    onChange={(event) => updateForm('country', event.target.value)}
                    placeholder="e.g. Kenya or Global"
                  />
                </label>

                <label>
                  Estimated contract value
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.estimatedValue}
                    onChange={(event) => updateForm('estimatedValue', event.target.value)}
                    placeholder="Optional"
                  />
                </label>

                <label>
                  Currency
                  <select
                    value={form.currency}
                    onChange={(event) => updateForm('currency', event.target.value)}
                  >
                    <option value="USD">USD</option>
                    <option value="KES">KES</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="CAD">CAD</option>
                  </select>
                </label>

                <label>
                  Issue date
                  <input
                    type="date"
                    value={form.issueDate}
                    onChange={(event) => updateForm('issueDate', event.target.value)}
                  />
                </label>

                <label>
                  Submission deadline
                  <input
                    type="date"
                    value={form.deadline}
                    onChange={(event) => updateForm('deadline', event.target.value)}
                  />
                </label>

                <label className="tenders-full">
                  Description
                  <textarea
                    value={form.description}
                    onChange={(event) => updateForm('description', event.target.value)}
                    required
                    rows={5}
                    placeholder="Describe the procurement requirements, scope and deliverables."
                  />
                </label>

                <label className="tenders-full">
                  Eligibility requirements
                  <textarea
                    value={form.eligibility}
                    onChange={(event) => updateForm('eligibility', event.target.value)}
                    rows={3}
                    placeholder="Who is eligible to submit a bid?"
                  />
                </label>

                <label className="tenders-full">
                  Tender documents URL
                  <input
                    type="url"
                    value={form.documentUrl}
                    onChange={(event) => updateForm('documentUrl', event.target.value)}
                    placeholder="https://..."
                  />
                </label>

                <label className="tenders-full">
                  Submission URL
                  <input
                    type="url"
                    value={form.submissionUrl}
                    onChange={(event) => updateForm('submissionUrl', event.target.value)}
                    placeholder="https://..."
                  />
                </label>

                <label className="tenders-full">
                  Contact and submission instructions
                  <textarea
                    value={form.contactInstructions}
                    onChange={(event) => updateForm('contactInstructions', event.target.value)}
                    rows={3}
                    placeholder="Provide contact details or instructions for obtaining and submitting documents."
                  />
                </label>

                <div className="tenders-form-actions tenders-full">
                  <button
                    type="button"
                    className="tenders-cancel"
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="tenders-primary" disabled={saving}>
                    {saving ? 'Publishing...' : 'Publish tender →'}
                  </button>
                </div>
              </form>
            )}
          </section>
        ) : selected ? (
          <section className="tenders-detail">
            <button
              className="tenders-back-detail"
              onClick={() => setSelected(null)}
            >
              ← All tenders
            </button>

            <div className="tenders-detail-top">
              <div>
                <span className="tenders-tag">{readable(selected.procurementType)}</span>
                <span className="tenders-tag tenders-muted-tag">{selected.category}</span>
              </div>
              <span className="tenders-status">{readable(selected.status)}</span>
            </div>

            <h2>{selected.title}</h2>
            <p className="tenders-publisher">
              Published by <strong>{selected.organisation?.name ?? 'Organisation'}</strong>
              {selected.organisation?.verificationStatus === 'VERIFIED' && (
                <span className="tenders-verified">✓ Verified</span>
              )}
            </p>

            <div className="tenders-stats">
              <div>
                <span>Estimated value</span>
                <strong>{formatValue(selected.estimatedValue, selected.currency)}</strong>
              </div>
              <div>
                <span>Submission deadline</span>
                <strong>{formatDate(selected.deadline)}</strong>
              </div>
              <div>
                <span>Location</span>
                <strong>{selected.country || 'Not specified'}</strong>
              </div>
              <div>
                <span>Issue date</span>
                <strong>{formatDate(selected.issueDate)}</strong>
              </div>
              <div>
                <span>Reference number</span>
                <strong>{selected.referenceNumber || 'Not provided'}</strong>
              </div>
            </div>

            <div className="tenders-detail-copy">
              <h3>Procurement notice</h3>
              <p>{selected.description}</p>

              {selected.eligibility && (
                <>
                  <h3>Eligibility requirements</h3>
                  <p>{selected.eligibility}</p>
                </>
              )}

              {selected.contactInstructions && (
                <>
                  <h3>Contact and submission instructions</h3>
                  <p>{selected.contactInstructions}</p>
                </>
              )}
            </div>

            <div className="tenders-detail-actions">
              {selected.documentUrl && (
                <a
                  className="tenders-secondary"
                  href={selected.documentUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  View tender documents ↗
                </a>
              )}
              {selected.submissionUrl && (
                <a
                  className="tenders-primary"
                  href={selected.submissionUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Submit a bid →
                </a>
              )}
              {!selected.documentUrl && !selected.submissionUrl && (
                <span className="tenders-no-link">
                  External document or submission links have not been provided.
                </span>
              )}
            </div>
          </section>
        ) : (
          <>
            <section className="tenders-filters">
              <label className="tenders-search">
                <span>⌕</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search tenders..."
                />
              </label>

              <select
                aria-label="Filter by category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((item) => (
                  <option value={item} key={item}>{item}</option>
                ))}
              </select>

              <select
                aria-label="Filter by procurement type"
                value={procurementType}
                onChange={(event) => setProcurementType(event.target.value)}
              >
                <option value="">All procurement types</option>
                <option value="GOODS">Goods</option>
                <option value="WORKS">Works</option>
                <option value="SERVICES">Services</option>
                <option value="CONSULTANCY">Consultancy</option>
                <option value="OTHER">Other</option>
              </select>

              <input
                aria-label="Filter by country"
                value={country}
                onChange={(event) => setCountry(event.target.value)}
                placeholder="Country or region"
              />
            </section>

            <div className="tenders-results-heading">
              <div>
                <span className="tenders-kicker">DISCOVER</span>
                <h2>Published tenders</h2>
              </div>
              <span>{tenders.length} {tenders.length === 1 ? 'tender' : 'tenders'}</span>
            </div>

            {loading ? (
              <div className="tenders-empty">Loading procurement opportunities...</div>
            ) : tenders.length === 0 ? (
              <div className="tenders-empty">
                <div className="tenders-empty-icon">⌕</div>
                <h3>No tenders found</h3>
                <p>
                  There are no published tenders matching these filters yet.
                  Try another search or check back later.
                </p>
                {(search || category || country || procurementType) && (
                  <button
                    className="tenders-reset"
                    onClick={() => {
                      setSearch('')
                      setCategory('')
                      setCountry('')
                      setProcurementType('')
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="tenders-grid">
                {tenders.map((item) => (
                  <article className="tenders-card" key={item.id}>
                    <div className="tenders-card-top">
                      <span className="tenders-tag">{readable(item.procurementType)}</span>
                      <span className="tenders-card-category">{item.category}</span>
                    </div>

                    <h3>{item.title}</h3>
                    <p className="tenders-card-description">{item.description}</p>

                    <div className="tenders-card-value">
                      {formatValue(item.estimatedValue, item.currency)}
                    </div>

                    <div className="tenders-card-meta">
                      <span>⌖ {item.country || 'Location not specified'}</span>
                      <span>◷ Deadline: {formatDate(item.deadline)}</span>
                    </div>

                    <div className="tenders-card-footer">
                      <span>{item.organisation?.name ?? 'Organisation'}</span>
                      <button onClick={() => openTender(item)}>
                        View tender →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="tenders-footer">
        <span>Ushirikiano Hub</span>
        <span>Connecting organisations. Enabling collaboration.</span>
      </footer>
    </div>
  )
}
