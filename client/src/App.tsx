import { useState, type MouseEvent } from 'react'
import './App.css'
import AuthPage, { type AuthMode } from './AuthPage'
import OrganisationDirectory from './OrganisationDirectory'
import FundingOpportunities from './FundingOpportunities'
import Tenders from './Tenders'
import Marketplace from './Marketplace'
import ResourcesCentre from './ResourcesCentre'
import Disclaimer from './Disclaimer'

const services = [
  {
    number: '01',
    icon: '◎',
    title: 'Publish a need',
    description:
      'Tell other organisations what your community or organisation needs, from equipment and skills to funding and services.',
    link: 'Share your needs',
  },
  {
    number: '02',
    icon: '↗',
    title: 'Share an offer',
    description:
      'Make your available resources, expertise, services or support visible to organisations looking for partners.',
    link: 'Publish an offer',
  },
  {
    number: '03',
    icon: '⌕',
    title: 'Find partners',
    description:
      'Explore opportunities, discover organisations with shared interests and start meaningful partnerships.',
    link: 'Explore partnerships',
  },
]

const steps = [
  {
    number: '01',
    title: 'Create your profile',
    description: 'Introduce your organisation and the work you do.',
  },
  {
    number: '02',
    title: 'Share opportunities',
    description: 'Publish your needs and the resources you can offer.',
  },
  {
    number: '03',
    title: 'Connect and collaborate',
    description: 'Find a suitable partner and agree on a contribution.',
  },
  {
    number: '04',
    title: 'Track progress',
    description: 'Keep partnership commitments and contributions visible.',
  },
]

function App() {
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const [showDirectory, setShowDirectory] = useState(false)
  const [showFunding, setShowFunding] = useState(false)
  const [showTenders, setShowTenders] = useState(false)
  const [showMarketplace, setShowMarketplace] = useState(false)
  const [showResources, setShowResources] = useState(false)
  const [showDisclaimer, setShowDisclaimer] = useState(false)

  function openSection(section: string) {
    setAuthMode(null)
    setShowDirectory(section === 'directory')
    setShowFunding(section === 'funding')
    setShowTenders(section === 'tenders')
    setShowMarketplace(section === 'marketplace')
    setShowResources(section === 'resources')
    setShowDisclaimer(section === 'disclaimer')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function handleNavigation(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement
    const anchor = target.closest('a')
    if (!anchor) return

    const href = anchor.getAttribute('href')
    const sections: Record<string, string> = {
      '#resources': 'resources',
      '#tenders': 'tenders',
      '#marketplace': 'marketplace',
      '#funding': 'funding',
      '#directory': 'directory',
      '#disclaimer': 'disclaimer',
    }

    if (href && sections[href]) {
      event.preventDefault()
      openSection(sections[href])
      return
    }

    if (href === '#login' || href === '#register') {
      event.preventDefault()
      setShowDirectory(false)
      setShowFunding(false)
      setShowTenders(false)
      setShowMarketplace(false)
      setShowResources(false)
      setShowDisclaimer(false)
      setAuthMode(href === '#register' ? 'register' : 'login')
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }

  return (
    <div className="app-shell" onClick={handleNavigation}>
      {authMode ? (
        <AuthPage
          mode={authMode}
          onModeChange={setAuthMode}
          onBack={() => setAuthMode(null)}
        />
      ) : showDirectory ? (
        <OrganisationDirectory onBack={() => setShowDirectory(false)} />
      ) : showFunding ? (
        <FundingOpportunities onBack={() => setShowFunding(false)} />
      ) : showTenders ? (
        <Tenders onBack={() => setShowTenders(false)} />
      ) : showMarketplace ? (
        <Marketplace onBack={() => setShowMarketplace(false)} />
      ) : showResources ? (
        <ResourcesCentre onBack={() => setShowResources(false)} />
      ) : showDisclaimer ? (
        <Disclaimer onBack={() => setShowDisclaimer(false)} />
      ) : (
        <>
      <header className="site-header">
        <a className="brand" href="#home" aria-label="Ushirikiano Hub home">
          <span className="brand-mark">U</span>
          <span className="brand-name">
            Ushirikiano<span>Hub</span>
          </span>
        </a>

        <nav className="main-nav" aria-label="Main navigation">
          <a href="#home" className="nav-link active">Home</a>
          <a href="#directory" className="nav-link">Organisations</a>
          <a href="#funding" className="nav-link">Opportunities</a>
          <a href="#tenders" className="nav-link">Tenders</a>
          <a href="#marketplace" className="nav-link">Marketplace</a>
          <a href="#resources" className="nav-link">Resources</a>
          <a href="#how-it-works" className="nav-link">How it works</a>
          <a href="#about" className="nav-link">About</a>
        </nav>

        <div className="header-actions">
          <a href="#login" className="login-link">Log in</a>
          <a href="#register" className="button button-small">Get started <span>→</span></a>
        </div>

        <a href="#register" className="mobile-start">Join us <span>→</span></a>
      </header>

      <main>
        <section className="hero-section" id="home">
          <div className="hero-content">
            <div className="eyebrow">
              <span className="eyebrow-dot"></span>
              PARTNERSHIPS THAT CREATE PROGRESS
            </div>

            <h1>
              Better connections.
              <br />
              <span>Greater impact.</span>
            </h1>

            <p className="hero-description">
              A shared space for organisations to connect, exchange resources
              and build partnerships that respond to real community needs.
            </p>

            <div className="hero-actions">
              <a href="#register" className="button">
                Join the platform <span>→</span>
              </a>
              <a href="#how-it-works" className="secondary-link">
                Discover how it works <span>↗</span>
              </a>
            </div>

            <div className="hero-note">
              <span className="note-icon">✓</span>
              Connecting organisations across communities in Kenya
            </div>
          </div>

          <div className="hero-visual" aria-label="Illustration of connected organisations">
            <div className="visual-orbit orbit-one"></div>
            <div className="visual-orbit orbit-two"></div>

            <div className="connection-line line-one"></div>
            <div className="connection-line line-two"></div>
            <div className="connection-line line-three"></div>
            <div className="connection-line line-four"></div>

            <div className="network-card network-main">
              <div className="network-symbol">U</div>
              <strong>Ushirikiano Hub</strong>
              <span>One space. Shared progress.</span>
            </div>

            <div className="network-card network-school">
              <span className="network-icon school-icon">▤</span>
              <strong>Schools</strong>
              <small>Community needs</small>
            </div>

            <div className="network-card network-business">
              <span className="network-icon business-icon">▥</span>
              <strong>Businesses</strong>
              <small>Resources & skills</small>
            </div>

            <div className="network-card network-ngo">
              <span className="network-icon ngo-icon">✳</span>
              <strong>NGOs</strong>
              <small>Programmes & support</small>
            </div>

            <div className="network-card network-partner">
              <span className="network-icon partner-icon">⌘</span>
              <strong>Partners</strong>
              <small>Shared opportunities</small>
            </div>

            <div className="visual-caption">
              <span className="caption-dot"></span>
              Organisations working together
            </div>
          </div>
        </section>

        <section className="trust-strip" aria-label="Platform purpose">
          <div>
            <span className="trust-icon">↔</span>
            <span>Connect organisations</span>
          </div>
          <div>
            <span className="trust-icon">◎</span>
            <span>Share available resources</span>
          </div>
          <div>
            <span className="trust-icon">⌁</span>
            <span>Coordinate contributions</span>
          </div>
          <div>
            <span className="trust-icon">✓</span>
            <span>Track partnership progress</span>
          </div>
        </section>

        <section className="opportunities-section section-padding" id="opportunities">
          <div className="section-heading">
            <div>
              <div className="eyebrow">WHAT YOU CAN DO</div>
              <h2>Turn opportunities into <span>partnerships.</span></h2>
            </div>
            <p>
              Whether your organisation needs support or has resources to
              contribute, Ushirikiano Hub helps you make the connection.
            </p>
          </div>

          <div className="service-grid">
            {services.map((service) => (
              <article className="service-card" key={service.number}>
                <div className="service-card-top">
                  <span className="service-icon">{service.icon}</span>
                  <span className="service-number">{service.number}</span>
                </div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <a href="#register" className="card-link">
                  {service.link} <span>→</span>
                </a>
              </article>
            ))}
          </div>
        </section>

        <section className="how-section section-padding" id="how-it-works">
          <div className="how-intro">
            <div className="eyebrow eyebrow-light">A SIMPLE PROCESS</div>
            <h2>
              From shared needs
              <br />
              to <span>shared progress.</span>
            </h2>
            <p>
              Good partnerships begin with clear information and the right
              connections. The platform gives organisations a common place
              to coordinate.
            </p>
            <a href="#register" className="button button-light">
              Start connecting <span>→</span>
            </a>
          </div>

          <div className="process-list">
            {steps.map((step) => (
              <div className="process-step" key={step.number}>
                <span className="process-number">{step.number}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
                <span className="process-arrow">↗</span>
              </div>
            ))}
          </div>
        </section>

        <section className="about-section section-padding" id="about">
          <div className="about-label">
            <span className="about-mark">U</span>
            <span>OUR PURPOSE</span>
          </div>
          <div className="about-content">
            <h2>
              Collaboration works best when the right people can find each other.
            </h2>
            <p>
              Ushirikiano Hub brings organisations, businesses, schools and
              community groups into one shared space. It makes needs and
              available resources easier to discover, helping organisations
              coordinate contributions and follow partnership progress.
            </p>
          </div>
        </section>

        <section className="closing-section" id="register">
          <div>
            <div className="eyebrow eyebrow-light">YOUR NEXT PARTNERSHIP STARTS HERE</div>
            <h2>Let’s make collaboration easier.</h2>
            <p>Join a growing space for organisations ready to work together.</p>
          </div>
          <a href="#login" className="button button-yellow">
            Get started <span>→</span>
          </a>
        </section>
      </main>

      
        </>
      )}
      <footer className="site-footer">
        <a className="brand footer-brand" href="#home">
          <span className="brand-mark">U</span>
          <span className="brand-name">
            Ushirikiano<span>Hub</span>
          </span>
        </a>
        <p>Connecting organisations. Coordinating contributions. Creating progress.</p>
        <div className="footer-links"><a href="#disclaimer">Disclaimer &amp; Terms of Use</a></div>
        <span className="footer-copy">© 2026 Ushirikiano Hub</span>
      </footer>
    </div>
  )
}

export default App
