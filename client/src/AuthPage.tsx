import { useEffect, useState, type FormEvent } from 'react'
import './AuthPage.css'
import AdminDashboard from './AdminDashboard'
import UserDashboard from './UserDashboard'

export type AuthMode = 'login' | 'register'

type User = {
  id?: string
  userId?: string
  firstName: string
  lastName: string
  email: string
  platformRole?: 'USER' | 'ADMIN'
}

type Organisation = {
  id: string
  name: string
  type: string
  country: string
  county?: string | null
  membershipRole?: string
  verificationStatus?: string
}

type AuthPageProps = {
  mode: AuthMode
  onModeChange: (mode: AuthMode) => void
  onBack: () => void
}

type OrganisationForm = {
  name: string
  type: string
  description: string
  website: string
  contactEmail: string
  contactPhone: string
  country: string
  county: string
}

const TOKEN_KEY = 'ushirikiano_access_token'
const USER_KEY = 'ushirikiano_user'
const ORGANISATION_TYPES = [
  { value: 'NGO', label: 'Non-governmental organisation (NGO)' },
  { value: 'COMPANY', label: 'Company or business' },
  { value: 'SCHOOL', label: 'School or educational institution' },
  { value: 'COMMUNITY_ORGANISATION', label: 'Community organisation' },
  { value: 'OTHER', label: 'Other' },
]

const emptyOrganisationForm: OrganisationForm = {
  name: '',
  type: 'NGO',
  description: '',
  website: '',
  contactEmail: '',
  contactPhone: '',
  country: 'Kenya',
  county: '',
}

function getSavedUser(): User | null {
  try {
    const saved = localStorage.getItem(USER_KEY)
    return saved ? JSON.parse(saved) as User : null
  } catch {
    return null
  }
}

function AuthPage({ mode, onModeChange, onBack }: AuthPageProps) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [error, setError] = useState('')
  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem(TOKEN_KEY),
  )
  const [user, setUser] = useState<User | null>(getSavedUser)
  const [showAdmin, setShowAdmin] = useState(false)
  const [showUserDashboard, setShowUserDashboard] = useState(false)
  const [organisations, setOrganisations] = useState<Organisation[]>([])
  const [loadingOrganisations] = useState(false)
  const [view, setView] = useState<'account' | 'form' | 'created'>('account')
  const [organisationForm, setOrganisationForm] =
    useState<OrganisationForm>(emptyOrganisationForm)
  const [createdOrganisation, setCreatedOrganisation] =
    useState<Organisation | null>(null)


  useEffect(() => {
    if (!token) {
      setCheckingSession(false)
      return
    }

    let active = true

    fetch('/api/auth/profile', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Your session has expired.')
        }
        return response.json()
      })
      .then(async (profile) => {
        if (!active) return

        setUser((current) => {
          const updatedUser = {
            id: current?.id,
            userId: profile.userId,
            firstName: current?.firstName ?? '',
            lastName: current?.lastName ?? '',
            email: profile.email,
            platformRole: profile.platformRole ?? current?.platformRole ?? 'USER',
          }
          localStorage.setItem(USER_KEY, JSON.stringify(updatedUser))
          return updatedUser
        })

        const response = await fetch('/api/organisations', {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (!response.ok) {
          throw new Error('Unable to load your organisation profiles.')
        }

        const result = await response.json()
        if (active) {
          setOrganisations(Array.isArray(result) ? result : [])
          setShowAdmin(profile.platformRole === 'ADMIN')
          setShowUserDashboard(profile.platformRole !== 'ADMIN')
        }
      })
      .catch(() => {
        if (!active) return

        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(USER_KEY)
        setToken(null)
        setUser(null)
      })
      .finally(() => {
        if (active) setCheckingSession(false)
      })

    return () => {
      active = false
    }
  }, [token])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (mode === 'register' && !acceptedTerms) {
      setError('Please read and accept the Platform Disclaimer and Terms of Use.')
      return
    }

    if (mode === 'register' && password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    if (password.length < 8) {
      setError('Your password must contain at least 8 characters.')
      return
    }

    setLoading(true)

    try {
      const endpoint =
        mode === 'register' ? '/api/auth/register' : '/api/auth/login'

      const requestBody =
        mode === 'register'
          ? { firstName, lastName, email, password }
          : { email, password }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        const message = Array.isArray(result.message)
          ? result.message.join(' ')
          : result.message

        throw new Error(message || 'Something went wrong. Please try again.')
      }

      localStorage.setItem(TOKEN_KEY, result.accessToken)
      localStorage.setItem(USER_KEY, JSON.stringify(result.user))

      setUser(result.user)
      setToken(result.accessToken)
      setPassword('')
      setConfirmPassword('')
      setView('account')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to the server. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  function updateOrganisationField(
    field: keyof OrganisationForm,
    value: string,
  ) {
    setOrganisationForm((current) => ({ ...current, [field]: value }))
  }

  async function handleOrganisationSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    setError('')

    if (!token) {
      setError('Your session has expired. Please log in again.')
      return
    }

    setLoading(true)

    const payload = {
      name: organisationForm.name.trim(),
      type: organisationForm.type,
      description: organisationForm.description.trim() || undefined,
      website: organisationForm.website.trim() || undefined,
      contactEmail: organisationForm.contactEmail.trim() || undefined,
      contactPhone: organisationForm.contactPhone.trim() || undefined,
      country: organisationForm.country.trim() || 'Kenya',
      county: organisationForm.county.trim() || undefined,
    }

    try {
      const response = await fetch('/api/organisations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        const message = Array.isArray(result.message)
          ? result.message.join(' ')
          : result.message

        throw new Error(
          message || 'Unable to create the organisation profile.',
        )
      }

      setCreatedOrganisation(result)
      setOrganisations((current) => [result, ...current])
      setOrganisationForm(emptyOrganisationForm)
      setView('created')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to the server. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setToken(null)
    setUser(null)
    setOrganisations([])
    setView('account')
    setError('')
    onBack()
  }

  if (checkingSession) {
    return (
      <main className="auth-page">
        <div className="auth-loading">Checking your session...</div>
      </main>
    )
  }

  if (token && user && showAdmin && user.platformRole === 'ADMIN') {
    return (
      <AdminDashboard
        token={token}
        onBack={() => setShowAdmin(false)}
        onLogout={handleLogout}
      />
    )
  }

  if (token && user && showUserDashboard && user.platformRole !== 'ADMIN') {
    return (
      <UserDashboard
        token={token}
        onBack={() => setShowUserDashboard(false)}
        onLogout={handleLogout}
      />
    )
  }

  if (token && user) {
    return (
      <main className="auth-page">
        <section className={`auth-card ${view !== 'form' ? 'auth-success' : 'organisation-card'}`}>
          <a className="auth-brand" href="#home" onClick={(event) => {
            event.preventDefault()
            onBack()
          }}>
            <span className="auth-brand-mark">U</span>
            <span>Ushirikiano<span className="auth-brand-accent">Hub</span></span>
          </a>

          {view === 'account' && (
            <>
              <div className="success-symbol">✓</div>
              <div className="auth-eyebrow">ACCOUNT ACCESS CONFIRMED</div>
              <h1>You're signed in.</h1>
              <p>
                Welcome{user.firstName ? `, ${user.firstName}` : ''}.
                Your Ushirikiano Hub account is ready.
              </p>
              <p className="auth-account-email">{user.email}</p>

              {user.platformRole !== 'ADMIN' && (
                <button
                  className="auth-submit admin-entry"
                  type="button"
                  onClick={() => setShowUserDashboard(true)}
                >
                  Open user dashboard <span>→</span>
                </button>
              )}

              {user.platformRole === 'ADMIN' && (
                <button
                  className="auth-submit admin-entry"
                  type="button"
                  onClick={() => setShowAdmin(true)}
                >
                  Open administrator dashboard <span>→</span>
                </button>
              )}

              <div className="organisation-list">
                <h2>Your organisation profiles</h2>

                {loadingOrganisations ? (
                  <p>Loading your organisation profiles...</p>
                ) : organisations.length > 0 ? (
                  <div className="existing-organisations">
                    {organisations.map((organisation) => (
                      <div className="existing-organisation" key={organisation.id}>
                        <div>
                          <strong>{organisation.name}</strong>
                          <span>
                            {organisation.type.replaceAll('_', ' ')}
                            {organisation.county ? ` · ${organisation.county}` : ''}
                          </span>
                        </div>
                        <span className="organisation-role">
                          {organisation.membershipRole ?? 'MEMBER'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>You have not added an organisation profile yet.</p>
                )}
              </div>

              <button
                className="auth-submit"
                type="button"
                onClick={() => {
                  setError('')
                  setView('form')
                }}
                disabled={loadingOrganisations}
              >
                {organisations.length > 0
                  ? 'Add another organisation'
                  : 'Set up your organisation profile'}
                <span>→</span>
              </button>

              <button className="auth-logout" onClick={handleLogout}>
                Log out
              </button>
            </>
          )}

          {view === 'form' && (
            <>
              <button
                className="auth-back"
                type="button"
                onClick={() => {
                  setError('')
                  setView('account')
                }}
              >
                <span>←</span> Back to account
              </button>

              <div className="auth-eyebrow">ORGANISATION ONBOARDING</div>
              <h1>Set up your organisation.</h1>
              <p className="auth-description">
                Add your organisation's details so potential partners can
                understand who you are and what you do.
              </p>

              <form className="auth-form" onSubmit={handleOrganisationSubmit}>
                <label>
                  Organisation name *
                  <input
                    type="text"
                    value={organisationForm.name}
                    onChange={(event) => updateOrganisationField('name', event.target.value)}
                    placeholder="Enter the registered or commonly used name"
                    minLength={2}
                    maxLength={150}
                    required
                  />
                </label>

                <label>
                  Organisation type *
                  <select
                    value={organisationForm.type}
                    onChange={(event) => updateOrganisationField('type', event.target.value)}
                    required
                  >
                    {ORGANISATION_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  About the organisation
                  <textarea
                    value={organisationForm.description}
                    onChange={(event) => updateOrganisationField('description', event.target.value)}
                    placeholder="Briefly describe your organisation, its work and the communities it serves."
                    maxLength={2000}
                    rows={4}
                  />
                </label>

                <label>
                  Website
                  <input
                    type="url"
                    value={organisationForm.website}
                    onChange={(event) => updateOrganisationField('website', event.target.value)}
                    placeholder="https://www.example.org"
                    maxLength={255}
                  />
                </label>

                <div className="auth-name-fields">
                  <label>
                    Contact email
                    <input
                      type="email"
                      value={organisationForm.contactEmail}
                      onChange={(event) => updateOrganisationField('contactEmail', event.target.value)}
                      placeholder="info@example.org"
                      maxLength={254}
                    />
                  </label>

                  <label>
                    Contact phone
                    <input
                      type="tel"
                      value={organisationForm.contactPhone}
                      onChange={(event) => updateOrganisationField('contactPhone', event.target.value)}
                      placeholder="+254..."
                      maxLength={30}
                    />
                  </label>
                </div>

                <div className="auth-name-fields">
                  <label>
                    Country
                    <input
                      type="text"
                      value={organisationForm.country}
                      onChange={(event) => updateOrganisationField('country', event.target.value)}
                      maxLength={100}
                    />
                  </label>

                  <label>
                    County / Region
                    <input
                      type="text"
                      value={organisationForm.county}
                      onChange={(event) => updateOrganisationField('county', event.target.value)}
                      placeholder="e.g. Nairobi"
                      maxLength={100}
                    />
                  </label>
                </div>

                <p className="auth-form-hint">
                  Fields marked with * are required. You can add or update
                  other details later.
                </p>

                {error && <div className="auth-error" role="alert">{error}</div>}
<button className="auth-submit" type="submit" disabled={loading}>
                  {loading ? 'Creating profile...' : 'Create organisation profile'}
                  {!loading && <span>→</span>}
                </button>
              </form>
            </>
          )}

          {view === 'created' && (
            <>
              <div className="success-symbol">✓</div>
              <div className="auth-eyebrow">ORGANISATION PROFILE CREATED</div>
              <h1>{createdOrganisation?.name ?? 'Your organisation is registered.'}</h1>
              <p>
                Your organisation profile has been created successfully.
                You have been added as its owner.
              </p>

              <div className="auth-notice">
                <strong>Verification status: Unverified</strong>
                <br />
                Your organisation can now be managed on Ushirikiano Hub.
                Verification can be completed as a separate step.
              </div>

              <button
                className="auth-submit"
                type="button"
                onClick={() => {
                  setError('')
                  setView('account')
                }}
              >
                View my organisation profiles <span>→</span>
              </button>
            </>
          )}
        </section>
      </main>
    )
  }

  const registering = mode === 'register'

  return (
    <main className="auth-page">
      <section className="auth-card">
        <button className="auth-back" onClick={onBack}>
          <span>←</span> Back to home
        </button>

        <a className="auth-brand" href="#home" onClick={(event) => {
          event.preventDefault()
          onBack()
        }}>
          <span className="auth-brand-mark">U</span>
          <span>Ushirikiano<span className="auth-brand-accent">Hub</span></span>
        </a>

        <div className="auth-eyebrow">
          {registering ? 'JOIN THE PLATFORM' : 'WELCOME BACK'}
        </div>

        <h1>{registering ? 'Create your account.' : 'Sign in to your account.'}</h1>

        <p className="auth-description">
          {registering
            ? 'Create an account to start connecting with organisations and exploring partnership opportunities.'
            : 'Sign in to continue to Ushirikiano Hub.'}
        </p>

        <div className="auth-tabs">
          <button
            className={!registering ? 'auth-tab active' : 'auth-tab'}
            onClick={() => {
              setError('')
              onModeChange('login')
            }}
            type="button"
          >
            Log in
          </button>
          <button
            className={registering ? 'auth-tab active' : 'auth-tab'}
            onClick={() => {
              setError('')
              onModeChange('register')
            }}
            type="button"
          >
            Create account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {registering && (
            <div className="auth-name-fields">
              <label>
                First name
                <input
                  type="text"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  placeholder="First name"
                  minLength={2}
                  maxLength={50}
                  autoComplete="given-name"
                  required
                />
              </label>

              <label>
                Last name
                <input
                  type="text"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  placeholder="Last name"
                  minLength={2}
                  maxLength={50}
                  autoComplete="family-name"
                  required
                />
              </label>
            </div>
          )}

          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>

          <label>
            Password
            <div className="auth-password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={registering ? 'At least 8 characters' : 'Enter your password'}
                autoComplete={registering ? 'new-password' : 'current-password'}
                minLength={registering ? 8 : 1}
                maxLength={registering ? 72 : undefined}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((current) => !current)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>

          {registering && (
            <label>
              Confirm password
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Enter your password again"
                autoComplete="new-password"
                required
              />
            </label>
          )}

                {registering && (
                  <label className="auth-terms">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(event) => setAcceptedTerms(event.target.checked)}
                      required
                    />
                    <span>
                      I have read and agree to the{' '}
                      <a href="#disclaimer">Platform Disclaimer and Terms of Use</a>.
                    </span>
                  </label>
                )}

          {error && <div className="auth-error" role="alert">{error}</div>}

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : registering
                ? 'Create account'
                : 'Log in'}
            {!loading && <span>→</span>}
          </button>
        </form>

        <p className="auth-switch">
          {registering ? 'Already have an account?' : 'New to Ushirikiano Hub?'}
          <button
            type="button"
            onClick={() => {
              setError('')
              onModeChange(registering ? 'login' : 'register')
            }}
          >
            {registering ? 'Log in' : 'Create an account'}
          </button>
        </p>

        <p className="auth-footnote">
          By continuing, you agree to use the platform responsibly and provide
          accurate account information.
        </p>
      </section>
    </main>
  )
}

export default AuthPage
