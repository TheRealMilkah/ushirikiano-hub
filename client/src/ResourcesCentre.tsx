import { useEffect, useState } from 'react'
import './ResourcesCentre.css'

type ResourceType =
  | 'REPORT'
  | 'TOOLKIT'
  | 'RESEARCH'
  | 'DONOR_PROFILE'
  | 'FUNDING_GUIDE'
  | 'TEMPLATE'

type Resource = {
  id: string
  title: string
  summary: string
  description: string
  type: ResourceType
  category: string
  publisher: string
  country?: string | null
  publicationDate?: string | null
  sourceUrl?: string | null
  resourceUrl: string
}

const resourceTypes: { value: string; label: string }[] = [
  { value: '', label: 'All resource types' },
  { value: 'REPORT', label: 'Reports' },
  { value: 'TOOLKIT', label: 'Toolkits' },
  { value: 'RESEARCH', label: 'Research' },
  { value: 'DONOR_PROFILE', label: 'Donor profiles' },
  { value: 'FUNDING_GUIDE', label: 'Funding guides' },
  { value: 'TEMPLATE', label: 'Templates' },
]

const typeLabels: Record<ResourceType, string> = {
  REPORT: 'Report',
  TOOLKIT: 'Toolkit',
  RESEARCH: 'Research',
  DONOR_PROFILE: 'Donor profile',
  FUNDING_GUIDE: 'Funding guide',
  TEMPLATE: 'Template',
}

function ResourcesCentre({ onBack }: { onBack: () => void }) {
  const [resources, setResources] = useState<Resource[]>([])
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null)
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadResources() {
      setLoading(true)
      setError('')

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '12',
        })

        if (search.trim()) params.set('search', search.trim())
        if (type) params.set('type', type)

        const response = await fetch(`/api/resources?${params.toString()}`, {
          signal: controller.signal,
        })

        if (!response.ok) throw new Error('Unable to load resources.')

        const result = await response.json()
        const items = Array.isArray(result) ? result : result.data ?? []

        setResources(items)
        setTotalPages(
          result.pagination?.totalPages ??
          result.meta?.totalPages ??
          1,
        )
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err.message || 'Something went wrong while loading resources.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadResources()
    return () => controller.abort()
  }, [page, search, type])

  async function openResource(resource: Resource) {
    setSelectedResource(resource)

    try {
      const response = await fetch(`/api/resources/${resource.id}`)
      if (!response.ok) return
      const result = await response.json()
      setSelectedResource(result.data ?? result)
    } catch {
      // Keep the resource summary already loaded in the library.
    }
  }

  function formatDate(date?: string | null) {
    if (!date) return 'Date not provided'
    return new Date(date).toLocaleDateString('en', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <main className="resources-page">
      <div className="resources-container">
        <button className="resources-back" onClick={onBack}>
          ← Back to home
        </button>

        {selectedResource ? (
          <section className="resource-detail">
            <button
              className="resources-back"
              onClick={() => setSelectedResource(null)}
            >
              ← Back to resources
            </button>

            <span className="resource-type">
              {typeLabels[selectedResource.type]}
            </span>
            <p className="resource-category">{selectedResource.category}</p>
            <h1>{selectedResource.title}</h1>
            <p className="resource-detail-summary">{selectedResource.summary}</p>

            <div className="resource-metadata">
              <span><strong>Publisher:</strong> {selectedResource.publisher}</span>
              <span><strong>Published:</strong> {formatDate(selectedResource.publicationDate)}</span>
              {selectedResource.country && (
                <span><strong>Country:</strong> {selectedResource.country}</span>
              )}
            </div>

            <div className="resource-description">
              {selectedResource.description}
            </div>

            <div className="resource-actions">
              <a
                className="resource-primary-link"
                href={selectedResource.resourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                Access resource ↗
              </a>
              {selectedResource.sourceUrl && (
                <a
                  className="resource-secondary-link"
                  href={selectedResource.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Visit publisher source ↗
                </a>
              )}
            </div>
          </section>
        ) : (
          <>
            <section className="resources-hero">
              <p className="resources-eyebrow">KNOWLEDGE AND INFORMATION</p>
              <h1>Resources Centre</h1>
              <p>
                Explore reports, practical tools, research, donor information,
                funding guidance, and templates to support your organization
                and partnerships.
              </p>
            </section>

            <section className="resources-library">
              <div className="resources-library-heading">
                <div>
                  <h2>Explore the library</h2>
                  <p>Find useful knowledge and practical resources.</p>
                </div>
                <span className="resources-count">
                  {resources.length} resources shown
                </span>
              </div>

              <div className="resources-filters">
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setPage(1)
                  }}
                  placeholder="Search resources..."
                  aria-label="Search resources"
                />
                <select
                  value={type}
                  onChange={(event) => {
                    setType(event.target.value)
                    setPage(1)
                  }}
                  aria-label="Filter by resource type"
                >
                  {resourceTypes.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              {loading ? (
                <p className="resources-message">Loading resources...</p>
              ) : error ? (
                <p className="resources-message resources-error">{error}</p>
              ) : resources.length === 0 ? (
                <div className="resources-empty">
                  <h3>No resources found</h3>
                  <p>Try another search term or select a different resource type.</p>
                </div>
              ) : (
                <div className="resources-grid">
                  {resources.map((resource) => (
                    <article className="resource-card" key={resource.id}>
                      <div className="resource-card-top">
                        <span className="resource-type">
                          {typeLabels[resource.type]}
                        </span>
                        <span className="resource-card-category">
                          {resource.category}
                        </span>
                      </div>
                      <h3>{resource.title}</h3>
                      <p className="resource-card-summary">{resource.summary}</p>
                      <div className="resource-card-meta">
                        <span>{resource.publisher}</span>
                        <span>{formatDate(resource.publicationDate)}</span>
                      </div>
                      <button
                        className="resource-read-more"
                        onClick={() => openResource(resource)}
                      >
                        View resource details →
                      </button>
                    </article>
                  ))}
                </div>
              )}

              {!loading && !error && totalPages > 1 && (
                <div className="resources-pagination">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Previous
                  </button>
                  <span>Page {page} of {totalPages}</span>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  )
}

export default ResourcesCentre
