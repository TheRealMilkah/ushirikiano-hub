import { useCallback, useEffect, useState, type FormEvent } from 'react'

type Status = 'DRAFT' | 'UPCOMING' | 'OPEN' | 'CLOSED' | 'CANCELLED'

type Organisation = {
  id: string
  name: string
  country?: string
}

type Opportunity = {
  id: string
  title: string
  description: string
  fundingType: string
  category: string
  amountMin?: number | string | null
  amountMax?: number | string | null
  currency?: string | null
  country?: string | null
  eligibility?: string | null
  applicationUrl?: string | null
  sourceUrl?: string | null
  deadline?: string | null
  startDate?: string | null
  status: Status
  organisation?: Organisation
}

type OpportunityForm = {
  organisationId: string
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
  status: Status
}

const emptyForm: OpportunityForm = {
  organisationId: '',
  title: '',
  description: '',
  fundingType: 'Grant',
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
  status: 'DRAFT',
}

function dateValue(value?: string | null) {
  return value ? value.slice(0, 10) : ''
}

function AdminFundingManagement({ token }: { token: string }) {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [organisations, setOrganisations] = useState<Organisation[]>([])
  const [form, setForm] = useState<OpportunityForm>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [opportunityResponse, organisationResponse] = await Promise.all([
        fetch('/api/admin/funding-opportunities', { headers }),
        fetch('/api/organisations/directory?page=1&limit=50'),
      ])

      const opportunityResult = await opportunityResponse.json()
      const organisationResult = await organisationResponse.json()

      if (!opportunityResponse.ok) {
        throw new Error(opportunityResult.message || 'Unable to load funding opportunities.')
      }

      if (!organisationResponse.ok) {
        throw new Error(organisationResult.message || 'Unable to load the organisation directory.')
      }

      setOpportunities(
        Array.isArray(opportunityResult)
          ? opportunityResult
          : opportunityResult.data ?? [],
      )

      const firstPageRows = Array.isArray(organisationResult)
        ? organisationResult
        : organisationResult.data ?? organisationResult.organisations ?? []

      const totalPages = organisationResult.pagination?.totalPages ?? 1

      const remainingResponses = await Promise.all(
        Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) =>
          fetch(`/api/organisations/directory?page=${index + 2}&limit=50`),
        ),
      )

      const remainingResults = await Promise.all(
        remainingResponses.map(async (response) => {
          const result = await response.json()
          if (!response.ok) {
            throw new Error(result.message || 'Unable to load more organisations.')
          }
          return Array.isArray(result)
            ? result
            : result.data ?? result.organisations ?? []
        }),
      )

      setOrganisations([...firstPageRows, ...remainingResults.flat()])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load funding data.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const updateField = (field: keyof OpportunityForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const saveOpportunity = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    const payload = {
      ...form,
      amountMin: form.amountMin === '' ? undefined : Number(form.amountMin),
      amountMax: form.amountMax === '' ? undefined : Number(form.amountMax),
      currency: form.currency || undefined,
      country: form.country || undefined,
      eligibility: form.eligibility || undefined,
      applicationUrl: form.applicationUrl || undefined,
      sourceUrl: form.sourceUrl || undefined,
      deadline: form.deadline || undefined,
      startDate: form.startDate || undefined,
    }

    try {
      const response = await fetch(
        editingId
          ? `/api/admin/funding-opportunities/${editingId}`
          : '/api/admin/funding-opportunities',
        {
          method: editingId ? 'PATCH' : 'POST',
          headers,
          body: JSON.stringify(payload),
        },
      )

      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(
          Array.isArray(result.message)
            ? result.message.join(', ')
            : result.message || 'Unable to save the opportunity.',
        )
      }

      setMessage(editingId ? 'Funding opportunity updated.' : 'Funding opportunity created.')
      setForm(emptyForm)
      setEditingId(null)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save the opportunity.')
    } finally {
      setSaving(false)
    }
  }

  const editOpportunity = (item: Opportunity) => {
    setEditingId(item.id)
    setForm({
      organisationId: item.organisation?.id ?? '',
      title: item.title,
      description: item.description,
      fundingType: item.fundingType,
      category: item.category,
      amountMin: item.amountMin == null ? '' : String(item.amountMin),
      amountMax: item.amountMax == null ? '' : String(item.amountMax),
      currency: item.currency ?? 'USD',
      country: item.country ?? '',
      eligibility: item.eligibility ?? '',
      applicationUrl: item.applicationUrl ?? '',
      sourceUrl: item.sourceUrl ?? '',
      deadline: dateValue(item.deadline),
      startDate: dateValue(item.startDate),
      status: item.status,
    })
    setMessage('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const changeStatus = async (item: Opportunity, status: Status) => {
    setError('')
    setMessage('')

    try {
      const response = await fetch(`/api/admin/funding-opportunities/${item.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status }),
      })

      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(result.message || 'Unable to update opportunity status.')
      }

      setMessage(`Opportunity status changed to ${status}.`)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status.')
    }
  }

  const visibleOpportunities = opportunities.filter((item) => {
    const matchesStatus = filter === 'ALL' || item.status === filter
    const text = [
      item.title,
      item.organisation?.name,
      item.category,
      item.country,
    ].join(' ').toLowerCase()

    return matchesStatus && text.includes(search.toLowerCase())
  })

  return (
    <section className="admin-funding-section">
      <div className="admin-section-heading">
        <div>
          <h2>Funding opportunities</h2>
          <p>Create, publish, update and archive funding listings across the directory.</p>
        </div>
        <button type="button" className="admin-refresh-button" onClick={() => void loadData()} disabled={loading}>
          {loading ? 'Loading...' : '↻ Refresh listings'}
        </button>
      </div>

      {error && <div className="admin-error" role="alert">{error}</div>}
      {message && <div className="admin-review-success">{message}</div>}

      <form className="admin-funding-form" onSubmit={saveOpportunity}>
        <div className="admin-funding-form-heading">
          <div>
            <h3>{editingId ? 'Edit funding opportunity' : 'Add a funding opportunity'}</h3>
            <p>Publish listings on behalf of organisations already in the directory.</p>
          </div>
          {editingId && (
            <button type="button" className="admin-secondary-button" onClick={() => {
              setEditingId(null)
              setForm(emptyForm)
            }}>
              Cancel editing
            </button>
          )}
        </div>

        <div className="admin-funding-fields">
          <label>
            Organisation *
            <select required value={form.organisationId} onChange={(e) => updateField('organisationId', e.target.value)}>
              <option value="">Select an organisation</option>
              {organisations.map((organisation) => (
                <option key={organisation.id} value={organisation.id}>
                  {organisation.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Opportunity title *
            <input required minLength={5} maxLength={180} value={form.title} onChange={(e) => updateField('title', e.target.value)} />
          </label>

          <label>
            Funding type *
            <input required value={form.fundingType} onChange={(e) => updateField('fundingType', e.target.value)} placeholder="Grant, Fellowship, Award..." />
          </label>

          <label>
            Category *
            <input required value={form.category} onChange={(e) => updateField('category', e.target.value)} placeholder="Agriculture, Health, Education..." />
          </label>

          <label>
            Minimum amount
            <input type="number" min="0" step="0.01" value={form.amountMin} onChange={(e) => updateField('amountMin', e.target.value)} />
          </label>

          <label>
            Maximum amount
            <input type="number" min="0" step="0.01" value={form.amountMax} onChange={(e) => updateField('amountMax', e.target.value)} />
          </label>

          <label>
            Currency
            <input maxLength={10} value={form.currency} onChange={(e) => updateField('currency', e.target.value)} />
          </label>

          <label>
            Eligible country
            <input value={form.country} onChange={(e) => updateField('country', e.target.value)} placeholder="Kenya, Regional, Global..." />
          </label>

          <label>
            Opening date
            <input type="date" value={form.startDate} onChange={(e) => updateField('startDate', e.target.value)} />
          </label>

          <label>
            Application deadline
            <input type="date" value={form.deadline} onChange={(e) => updateField('deadline', e.target.value)} />
          </label>

          <label>
            Application URL
            <input type="url" value={form.applicationUrl} onChange={(e) => updateField('applicationUrl', e.target.value)} placeholder="https://" />
          </label>

          <label>
            Original source URL
            <input type="url" value={form.sourceUrl} onChange={(e) => updateField('sourceUrl', e.target.value)} placeholder="https://" />
          </label>

          <label className="admin-funding-full">
            Eligibility
            <textarea rows={3} value={form.eligibility} onChange={(e) => updateField('eligibility', e.target.value)} />
          </label>

          <label className="admin-funding-full">
            Description *
            <textarea required minLength={20} maxLength={5000} rows={5} value={form.description} onChange={(e) => updateField('description', e.target.value)} />
          </label>

          <label>
            Publication status *
            <select value={form.status} onChange={(e) => updateField('status', e.target.value)}>
              <option value="DRAFT">Draft</option>
              <option value="UPCOMING">Upcoming</option>
              <option value="OPEN">Open</option>
              <option value="CLOSED">Closed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </label>
        </div>

        <button className="admin-funding-submit" type="submit" disabled={saving || organisations.length === 0}>
          {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create opportunity'}
        </button>

        {organisations.length === 0 && !loading && (
          <p className="admin-funding-note">No organisations were returned by the public directory.</p>
        )}
      </form>

      <div className="admin-funding-list-heading">
        <h3>All funding listings ({opportunities.length})</h3>
        <div className="admin-funding-filters">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search opportunities..."
          />
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="ALL">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="UPCOMING">Upcoming</option>
            <option value="OPEN">Open</option>
            <option value="CLOSED">Closed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {loading ? (
        <p className="admin-loading">Loading funding listings...</p>
      ) : visibleOpportunities.length === 0 ? (
        <p className="admin-empty">No funding opportunities match this filter.</p>
      ) : (
        <div className="admin-funding-list">
          {visibleOpportunities.map((item) => (
            <article className="admin-funding-card" key={item.id}>
              <div className="admin-funding-card-heading">
                <div>
                  <span className="admin-eyebrow">{item.organisation?.name ?? 'Organisation not available'}</span>
                  <h4>{item.title}</h4>
                </div>
                <span className={`admin-status status-${item.status.toLowerCase()}`}>{item.status}</span>
              </div>

              <p>{item.description}</p>
              <div className="admin-funding-meta">
                <span>{item.fundingType} · {item.category}</span>
                <span>{item.country || 'Country not specified'}</span>
                <span>Deadline: {item.deadline ? new Date(item.deadline).toLocaleDateString() : 'Not specified'}</span>
              </div>

              <div className="admin-funding-actions">
                <button type="button" onClick={() => editOpportunity(item)}>Edit</button>
                {item.status !== 'OPEN' && (
                  <button type="button" onClick={() => void changeStatus(item, 'OPEN')}>Publish as open</button>
                )}
                {item.status !== 'UPCOMING' && (
                  <button type="button" onClick={() => void changeStatus(item, 'UPCOMING')}>Mark upcoming</button>
                )}
                {item.status !== 'CLOSED' && (
                  <button type="button" onClick={() => void changeStatus(item, 'CLOSED')}>Close listing</button>
                )}
                {item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noreferrer">Original source ↗</a>}
                {item.applicationUrl && <a href={item.applicationUrl} target="_blank" rel="noreferrer">Application page ↗</a>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default AdminFundingManagement
