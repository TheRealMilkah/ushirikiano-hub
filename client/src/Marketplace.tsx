import { useEffect, useMemo, useState, type FormEvent } from 'react'
import './Marketplace.css'

type Organisation = {
  id: string
  name: string
  country?: string
  county?: string
  verificationStatus?: string
  membershipRole?: string
}

type Listing = {
  id: string
  title: string
  description: string
  category: string
  quantity: number | string
  unit: string
  status: string
  expiresAt?: string
  createdAt?: string
  organisation?: Organisation
  organisationId?: string
}

type Partnership = {
  id: string
  status: string
  agreedQuantity: number | string
  message?: string
  createdAt?: string
  need: Listing
  offer: Listing
  requestedByOrganisation?: Organisation
}

type Props = {
  onBack: () => void
}

const API = '/api'

function readList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object') {
    const data = payload as { data?: unknown; organisations?: unknown; items?: unknown }
    if (Array.isArray(data.data)) return data.data as T[]
    if (Array.isArray(data.organisations)) return data.organisations as T[]
    if (Array.isArray(data.items)) return data.items as T[]
  }
  return []
}

function quantity(value: number | string | undefined) {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed.toLocaleString() : String(value ?? '')
}

function statusClass(status: string) {
  return status.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

export default function Marketplace({ onBack }: Props) {
  const [needs, setNeeds] = useState<Listing[]>([])
  const [offers, setOffers] = useState<Listing[]>([])
  const [organisations, setOrganisations] = useState<Organisation[]>([])
  const [partnerships, setPartnerships] = useState<Partnership[]>([])
  const [activeTab, setActiveTab] = useState<'needs' | 'offers' | 'my-listings' | 'publish' | 'inbox'>('needs')
  const [listingType, setListingType] = useState<'need' | 'offer'>('need')
  const [editingListing, setEditingListing] = useState<{ id: string; kind: 'need' | 'offer' } | null>(null)
  const [selectedOrganisation, setSelectedOrganisation] = useState('')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [selectedNeed, setSelectedNeed] = useState<Listing | null>(null)
  const [selectedOffer, setSelectedOffer] = useState('')
  const [agreedQuantity, setAgreedQuantity] = useState('')
  const [requestMessage, setRequestMessage] = useState('')
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    quantity: '',
    unit: '',
    expiresAt: '',
  })
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const token = localStorage.getItem('ushirikiano_access_token') || ''

  const manageableOrganisations = useMemo(
    () => organisations.filter(org =>
      ['OWNER', 'ADMIN'].includes((org.membershipRole || '').toUpperCase()),
    ),
    [organisations],
  )


  const categories = useMemo(
    () => [...new Set([...needs, ...offers].map(item => item.category).filter(Boolean))].sort(),
    [needs, offers],
  )

  const visibleNeeds = useMemo(() => {
    const term = search.trim().toLowerCase()
    return needs.filter(item => {
      const matchesSearch = !term || [
        item.title,
        item.description,
        item.category,
        item.organisation?.name,
        item.organisation?.country,
      ].some(value => value?.toLowerCase().includes(term))
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter
      return matchesSearch && matchesCategory
    })
  }, [needs, search, categoryFilter])

  const visibleOffers = useMemo(() => {
    const term = search.trim().toLowerCase()
    return offers.filter(item => {
      const matchesSearch = !term || [
        item.title,
        item.description,
        item.category,
        item.organisation?.name,
        item.organisation?.country,
      ].some(value => value?.toLowerCase().includes(term))
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter
      return matchesSearch && matchesCategory
    })
  }, [offers, search, categoryFilter])

  async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })

    const payload = await response.json().catch(() => null)
    if (!response.ok) {
      throw new Error(
        payload?.message
          ? Array.isArray(payload.message) ? payload.message.join(', ') : payload.message
          : `Request failed (${response.status})`,
      )
    }
    return payload as T
  }

  async function loadListings() {
    const [needsResult, offersResult] = await Promise.all([
      request<unknown>('/needs'),
      request<unknown>('/offers'),
    ])
    setNeeds(readList<Listing>(needsResult))
    setOffers(readList<Listing>(offersResult))
  }


  async function loadInbox(organisationId: string) {
    if (!organisationId || !token) {
      setPartnerships([])
      return
    }
    const result = await request<unknown>(
      `/organisations/${organisationId}/partnerships`,
    )
    setPartnerships(readList<Partnership>(result))
  }

  useEffect(() => {
    let active = true
    async function initialise() {
      setLoading(true)
      setError('')
      try {
        const [needsResult, offersResult] = await Promise.all([
          request<unknown>('/needs'),
          request<unknown>('/offers'),
        ])
        if (!active) return
        setNeeds(readList<Listing>(needsResult))
        setOffers(readList<Listing>(offersResult))

        if (token) {
          const orgResult = await request<unknown>('/organisations')
          if (!active) return
          const list = readList<Organisation>(orgResult)
          setOrganisations(list)
          const manageable = list.filter(org =>
            ['OWNER', 'ADMIN'].includes((org.membershipRole || '').toUpperCase()),
          )
          if (manageable.length) setSelectedOrganisation(manageable[0].id)
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load marketplace.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void initialise()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (activeTab !== 'inbox' || !selectedOrganisation || !token) return
    loadInbox(selectedOrganisation).catch(err => {
      setError(err instanceof Error ? err.message : 'Unable to load partnership requests.')
    })
  }, [activeTab, selectedOrganisation])

  function updateForm(field: keyof typeof form, value: string) {
    setForm(previous => ({ ...previous, [field]: value }))
  }

  function editListing(item: Listing, kind: 'need' | 'offer') {
    setEditingListing({ id: item.id, kind })
    setListingType(kind)
    setForm({
      title: item.title,
      description: item.description,
      category: item.category,
      quantity: String(item.quantity),
      unit: item.unit,
      expiresAt: item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 10) : '',
    })
    setError('')
    setNotice('')
    setActiveTab('publish')
  }

  async function cancelListing(item: Listing, kind: 'need' | 'offer') {
    const confirmed = window.confirm(
      `Cancel "${item.title}"? It will no longer appear among active marketplace listings.`,
    )
    if (!confirmed) return

    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      const endpoint = kind === 'need' ? 'needs' : 'offers'
      await request(`/${endpoint}/${item.id}/cancel`, { method: 'PATCH' })
      await loadListings()
      setNotice(`${kind === 'need' ? 'Need' : 'Offer'} cancelled successfully.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel listing.')
    } finally {
      setSubmitting(false)
    }
  }

  async function publishListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedOrganisation) {
      setError('Select an organisation that you manage before publishing.')
      return
    }
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category.trim(),
        quantity: Number(form.quantity),
        unit: form.unit.trim(),
        ...(form.expiresAt ? { expiresAt: new Date(form.expiresAt).toISOString() } : {}),
      }
      const endpoint = listingType === 'need' ? 'needs' : 'offers'
      if (editingListing) {
        await request(`/${endpoint}/${editingListing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      } else {
        await request(`/organisations/${selectedOrganisation}/${endpoint}`, {
          method: 'POST',
          body: JSON.stringify(payload),
        })
      }

      setForm({ title: '', description: '', category: '', quantity: '', unit: '', expiresAt: '' })
      const wasEditing = Boolean(editingListing)
      setEditingListing(null)
      await loadListings()
      setNotice(
        wasEditing
          ? `${listingType === 'need' ? 'Need' : 'Offer'} updated successfully.`
          : `${listingType === 'need' ? 'Need' : 'Offer'} published successfully.`,
      )
      setActiveTab(wasEditing ? 'my-listings' : listingType === 'need' ? 'needs' : 'offers')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish listing.')
    } finally {
      setSubmitting(false)
    }
  }

  async function submitPartnership(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedOrganisation || !selectedNeed || !selectedOffer) {
      setError('Select an organisation and an offer before sending a request.')
      return
    }
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      await request(
        `/organisations/${selectedOrganisation}/needs/${selectedNeed.id}/partnerships`,
        {
          method: 'POST',
          body: JSON.stringify({
            offerId: selectedOffer,
            agreedQuantity: Number(agreedQuantity),
            ...(requestMessage.trim() ? { message: requestMessage.trim() } : {}),
          }),
        },
      )
      setSelectedNeed(null)
      setSelectedOffer('')
      setAgreedQuantity('')
      setRequestMessage('')
      setNotice('Partnership request sent successfully.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send partnership request.')
    } finally {
      setSubmitting(false)
    }
  }

  async function respondToPartnership(id: string, action: 'accept' | 'reject') {
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      await request(`/partnerships/${id}/${action}`, { method: 'PATCH' })
      await loadInbox(selectedOrganisation)
      setNotice(`Partnership request ${action === 'accept' ? 'accepted' : 'rejected'}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update partnership request.')
    } finally {
      setSubmitting(false)
    }
  }

  function ListingCard({ item, kind }: { item: Listing; kind: 'need' | 'offer' }) {
    return (
      <article className="market-listing-card">
        <div className="market-card-topline">
          <span className={`market-type-label ${kind}`}>{kind === 'need' ? 'Seeking support' : 'Offering support'}</span>
          <span className={`market-status ${statusClass(item.status)}`}>{item.status.replaceAll('_', ' ')}</span>
        </div>
        <h3>{item.title}</h3>
        <p className="market-description">{item.description}</p>
        <div className="market-category">{item.category}</div>
        <div className="market-quantity">
          <strong>{quantity(item.quantity)}</strong>
          <span>{item.unit} available</span>
        </div>
        <div className="market-organisation">
          <strong>{item.organisation?.name || 'Organisation'}</strong>
          <span>
            {[item.organisation?.county, item.organisation?.country].filter(Boolean).join(', ') || 'Location not provided'}
          </span>
          {item.organisation?.verificationStatus && (
            <span className="market-verification">
              {item.organisation.verificationStatus.replaceAll('_', ' ')}
            </span>
          )}
        </div>
        {item.expiresAt && (
          <p className="market-expiry">Closes {new Date(item.expiresAt).toLocaleDateString()}</p>
        )}
        {kind === 'need' && (
          <button
            className="market-button market-button-primary market-card-action"
            disabled={!token || !manageableOrganisations.length}
            onClick={() => {
              setSelectedNeed(item)
              setSelectedOffer('')
              setError('')
              setNotice('')
            }}
          >
            Request partnership
          </button>
        )}
        {manageableOrganisations.some(org => org.id === (item.organisation?.id || item.organisationId)) && (
          <div className="market-inbox-actions">
            <button
              className="market-button market-button-secondary"
              disabled={submitting}
              onClick={() => editListing(item, kind)}
            >
              Edit listing
            </button>
            <button
              className="market-button market-button-secondary"
              disabled={submitting}
              onClick={() => cancelListing(item, kind)}
            >
              Cancel listing
            </button>
          </div>
        )}
      </article>
    )
  }

  const eligibleOffers = selectedNeed
    ? offers.filter(item =>
        item.category.toLowerCase() === selectedNeed.category.toLowerCase()
        && item.unit.toLowerCase() === selectedNeed.unit.toLowerCase()
        && item.organisation?.id !== selectedNeed.organisation?.id
        && item.status === 'ACTIVE',
      )
    : []

  return (
    <main className="marketplace-page">
      <div className="marketplace-shell">
        <button className="market-back-button" onClick={onBack}>← Back to home</button>

        <section className="marketplace-heading">
          <div>
            <span className="market-eyebrow">USHIRIKIANO HUB · COLLABORATION</span>
            <h1>Partnership Marketplace</h1>
            <p>Connect organisational needs with available resources, expertise, and services.</p>
          </div>
          <div className="marketplace-summary">
            <div><strong>{needs.length}</strong><span>Active needs</span></div>
            <div><strong>{offers.length}</strong><span>Active offers</span></div>
          </div>
        </section>

        <nav className="marketplace-tabs" aria-label="Marketplace sections">
          <button className={activeTab === 'needs' ? 'active' : ''} onClick={() => { setActiveTab('needs'); setError(''); }}>Needs</button>
          <button className={activeTab === 'offers' ? 'active' : ''} onClick={() => { setActiveTab('offers'); setError(''); }}>Offers</button>
          {token && <button className={activeTab === 'my-listings' ? 'active' : ''} onClick={() => { setEditingListing(null); setActiveTab('my-listings'); setError(''); }}>My Listings</button>}
          <button className={activeTab === 'publish' ? 'active' : ''} onClick={() => { setEditingListing(null); setForm({ title: '', description: '', category: '', quantity: '', unit: '', expiresAt: '' }); setActiveTab('publish'); setError(''); }}>Publish a listing</button>
          <button className={activeTab === 'inbox' ? 'active' : ''} onClick={() => { setActiveTab('inbox'); setError(''); }}>Partnership inbox</button>
        </nav>

        {notice && <div className="market-alert success">{notice}</div>}
        {error && <div className="market-alert error">{error}</div>}

        {loading ? (
          <div className="market-empty-state">Loading marketplace listings...</div>
        ) : (
          <>
            {(activeTab === 'needs' || activeTab === 'offers') && (
              <>
                <div className="market-filters">
                  <input
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Search listings, organisations or categories"
                    aria-label="Search marketplace"
                  />
                  <select value={categoryFilter} onChange={event => setCategoryFilter(event.target.value)} aria-label="Filter by category">
                    <option value="all">All categories</option>
                    {categories.map(category => <option key={category} value={category}>{category}</option>)}
                  </select>
                </div>
                <div className="market-section-intro">
                  <div>
                    <h2>{activeTab === 'needs' ? 'Organisations seeking support' : 'Resources available for collaboration'}</h2>
                    <p>{activeTab === 'needs' ? 'Explore current needs and identify opportunities to contribute.' : 'Discover resources, services, and expertise offered by organisations.'}</p>
                  </div>
                  <span>{activeTab === 'needs' ? visibleNeeds.length : visibleOffers.length} listings</span>
                </div>
                {(activeTab === 'needs' ? visibleNeeds : visibleOffers).length ? (
                  <div className="market-listing-grid">
                    {(activeTab === 'needs' ? visibleNeeds : visibleOffers).map(item => (
                      <ListingCard key={item.id} item={item} kind={activeTab === 'needs' ? 'need' : 'offer'} />
                    ))}
                  </div>
                ) : (
                  <div className="market-empty-state">
                    <h3>No listings found</h3>
                    <p>Try another search or category, or check again later.</p>
                  </div>
                )}
              </>
            )}

            {activeTab === 'my-listings' && (
              <section className="market-form-panel">
                <div className="market-section-intro">
                  <div>
                    <h2>My organisation listings</h2>
                    <p>Review and manage active needs and offers published by organisations you administer.</p>
                  </div>
                </div>
                {!manageableOrganisations.length ? (
                  <div className="market-empty-state">You need an Owner or Admin role in an organisation to manage listings.</div>
                ) : (
                  <>
                    <label className="market-org-selector">Organisation
                      <select value={selectedOrganisation} onChange={event => setSelectedOrganisation(event.target.value)}>
                        {manageableOrganisations.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
                      </select>
                    </label>
                    {(() => {
                      const organisationNeeds = needs.filter(item =>
                        (item.organisation?.id || item.organisationId) === selectedOrganisation,
                      )
                      const organisationOffers = offers.filter(item =>
                        (item.organisation?.id || item.organisationId) === selectedOrganisation,
                      )
                      return organisationNeeds.length || organisationOffers.length ? (
                        <div className="market-listing-grid">
                          {organisationNeeds.map(item => <ListingCard key={item.id} item={item} kind="need" />)}
                          {organisationOffers.map(item => <ListingCard key={item.id} item={item} kind="offer" />)}
                        </div>
                      ) : (
                        <div className="market-empty-state">
                          <h3>No active listings</h3>
                          <p>This organisation has not published any active needs or offers.</p>
                        </div>
                      )
                    })()}
                  </>
                )}
              </section>
            )}

            {activeTab === 'publish' && (
              <section className="market-form-panel">
                <div className="market-section-intro">
                  <div>
                    <h2>{editingListing ? 'Edit marketplace listing' : 'Publish a marketplace listing'}</h2>
                    <p>{editingListing ? 'Update the details of this listing.' : 'Share a need your organisation wants to address or a resource it can contribute.'}</p>
                  </div>
                </div>
                {!token ? (
                  <div className="market-empty-state">Sign in to publish listings and manage partnerships.</div>
                ) : !manageableOrganisations.length ? (
                  <div className="market-empty-state">You need an Owner or Admin role in an organisation to publish a listing.</div>
                ) : (
                  <form onSubmit={publishListing} className="market-form">
                    <label>Organisation
                      <select value={selectedOrganisation} onChange={event => setSelectedOrganisation(event.target.value)} required disabled={Boolean(editingListing)}>
                        {manageableOrganisations.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
                      </select>
                    </label>
                    {!editingListing && (
                      <div className="market-choice-row">
                        <button type="button" className={listingType === 'need' ? 'selected' : ''} onClick={() => setListingType('need')}>Publish a need</button>
                        <button type="button" className={listingType === 'offer' ? 'selected' : ''} onClick={() => setListingType('offer')}>Publish an offer</button>
                      </div>
                    )}
                    <label>Listing title
                      <input value={form.title} onChange={event => updateForm('title', event.target.value)} minLength={3} maxLength={150} required placeholder="e.g. Digital skills training for community enterprises" />
                    </label>
                    <label>Description
                      <textarea value={form.description} onChange={event => updateForm('description', event.target.value)} minLength={10} maxLength={2000} required rows={4} placeholder="Describe the need or resource, including relevant details." />
                    </label>
                    <div className="market-form-row">
                      <label>Category
                        <input value={form.category} onChange={event => updateForm('category', event.target.value)} minLength={2} maxLength={100} required placeholder="e.g. Training" />
                      </label>
                      <label>Quantity
                        <input type="number" value={form.quantity} onChange={event => updateForm('quantity', event.target.value)} min="0.01" step="0.01" required placeholder="e.g. 25" />
                      </label>
                      <label>Unit
                        <input value={form.unit} onChange={event => updateForm('unit', event.target.value)} maxLength={50} required placeholder="e.g. participants" />
                      </label>
                    </div>
                    <label>Expiry date <span className="market-optional">(optional)</span>
                      <input type="date" value={form.expiresAt} onChange={event => updateForm('expiresAt', event.target.value)} min={new Date().toISOString().slice(0, 10)} />
                    </label>
                    <div className="market-inbox-actions">
                      <button className="market-button market-button-primary" type="submit" disabled={submitting}>
                        {submitting ? 'Saving...' : editingListing ? 'Save changes' : `Publish ${listingType}`}
                      </button>
                      {editingListing && (
                        <button
                          className="market-button market-button-secondary"
                          type="button"
                          disabled={submitting}
                          onClick={() => {
                            setEditingListing(null)
                            setForm({ title: '', description: '', category: '', quantity: '', unit: '', expiresAt: '' })
                            setActiveTab('my-listings')
                          }}
                        >
                          Cancel editing
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </section>
            )}

            {activeTab === 'inbox' && (
              <section className="market-form-panel">
                <div className="market-section-intro">
                  <div>
                    <h2>Partnership inbox</h2>
                    <p>Review requests involving organisations you manage.</p>
                  </div>
                </div>
                {!token ? (
                  <div className="market-empty-state">Sign in to view and manage partnership requests.</div>
                ) : !manageableOrganisations.length ? (
                  <div className="market-empty-state">You need an Owner or Admin role to access an organisation's partnership inbox.</div>
                ) : (
                  <>
                    <label className="market-org-selector">Organisation
                      <select value={selectedOrganisation} onChange={event => setSelectedOrganisation(event.target.value)}>
                        {manageableOrganisations.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
                      </select>
                    </label>
                    {partnerships.length ? (
                      <div className="market-inbox-list">
                        {partnerships.map(partnership => {
                          const isOfferOwner = partnership.offer.organisation?.id === selectedOrganisation
                          const partner = isOfferOwner
                            ? partnership.need.organisation
                            : partnership.offer.organisation
                          return (
                            <article className="market-inbox-card" key={partnership.id}>
                              <div className="market-card-topline">
                                <span className="market-type-label">{isOfferOwner ? 'Incoming request' : 'Request sent'}</span>
                                <span className={`market-status ${statusClass(partnership.status)}`}>{partnership.status.replaceAll('_', ' ')}</span>
                              </div>
                              <h3>{partnership.need.title}</h3>
                              <p>Partner organisation: <strong>{partner?.name || 'Organisation'}</strong></p>
                              <p>Offer: <strong>{partnership.offer.title}</strong></p>
                              <p>Agreed quantity: <strong>{quantity(partnership.agreedQuantity)} {partnership.need.unit}</strong></p>
                              {partnership.message && <blockquote>{partnership.message}</blockquote>}
                              {partnership.status === 'PENDING' && isOfferOwner && (
                                <div className="market-inbox-actions">
                                  <button className="market-button market-button-primary" disabled={submitting} onClick={() => respondToPartnership(partnership.id, 'accept')}>Accept request</button>
                                  <button className="market-button market-button-secondary" disabled={submitting} onClick={() => respondToPartnership(partnership.id, 'reject')}>Decline</button>
                                </div>
                              )}
                            </article>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="market-empty-state">There are no partnership requests for this organisation yet.</div>
                    )}
                  </>
                )}
              </section>
            )}
          </>
        )}
      </div>

      {selectedNeed && (
        <div className="market-modal-backdrop" role="presentation" onMouseDown={event => {
          if (event.target === event.currentTarget) setSelectedNeed(null)
        }}>
          <section className="market-modal" role="dialog" aria-modal="true" aria-labelledby="partnership-modal-title">
            <button className="market-modal-close" onClick={() => setSelectedNeed(null)} aria-label="Close">×</button>
            <span className="market-eyebrow">PARTNERSHIP REQUEST</span>
            <h2 id="partnership-modal-title">Respond to {selectedNeed.title}</h2>
            <p>Choose an active offer in the same category and unit. Requests are sent from the organisation selected in your account.</p>
            {!token || !manageableOrganisations.length ? (
              <div className="market-empty-state">Sign in with an Owner or Admin account to request a partnership.</div>
            ) : (
              <form onSubmit={submitPartnership} className="market-form">
                <label>Requesting organisation
                  <select value={selectedOrganisation} onChange={event => setSelectedOrganisation(event.target.value)} required>
                    {manageableOrganisations.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
                  </select>
                </label>
                <label>Matching offer
                  <select value={selectedOffer} onChange={event => setSelectedOffer(event.target.value)} required>
                    <option value="">Select an offer</option>
                    {eligibleOffers.map(offer => (
                      <option key={offer.id} value={offer.id}>
                        {offer.title} · {offer.organisation?.name} · {quantity(offer.quantity)} {offer.unit}
                      </option>
                    ))}
                  </select>
                </label>
                {!eligibleOffers.length && <p className="market-inline-note">There are currently no active offers matching this need's category and unit.</p>}
                <label>Agreed quantity
                  <input type="number" value={agreedQuantity} onChange={event => setAgreedQuantity(event.target.value)} min="0.01" max={Number(selectedNeed.quantity)} step="0.01" required placeholder={`Up to ${quantity(selectedNeed.quantity)}`} />
                </label>
                <label>Message <span className="market-optional">(optional)</span>
                  <textarea value={requestMessage} onChange={event => setRequestMessage(event.target.value)} maxLength={1000} rows={3} placeholder="Add context for the proposed partnership." />
                </label>
                <button className="market-button market-button-primary" type="submit" disabled={submitting || !eligibleOffers.length}>
                  {submitting ? 'Sending...' : 'Send partnership request'}
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
