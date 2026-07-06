import { useEffect, useState } from 'react'

const TARGET_STATUS = 'DEPLOYED FOR TESTING'

export default function Home() {
  const [versions, setVersions] = useState(null)
  const [versionsError, setVersionsError] = useState(null)
  const [selectedVersion, setSelectedVersion] = useState(null)

  useEffect(() => {
    fetch('/api/versions')
      .then((res) => res.json())
      .then((data) => {
        if (data.error) setVersionsError(data.error)
        else setVersions(data.versions)
      })
      .catch((err) => setVersionsError(err.message))
  }, [])

  return (
    <>
      <header className="app-header">
        <div className="app-header-inner">
          <span className="app-logo">🚀</span>
          <span className="app-title">CCS Release Tracker</span>
        </div>
      </header>

      {selectedVersion ? (
        <TicketList version={selectedVersion} onBack={() => setSelectedVersion(null)} />
      ) : (
        <main className="page">
          <h1 className="page-title">Select a release</h1>
          <p className="page-subtitle">Jump into a version to see its tickets and their status.</p>

          {versionsError && <div className="state-error">Error: {versionsError}</div>}
          {!versions && !versionsError && (
            <p className="state-message">
              <span className="spinner" /> Loading releases…
            </p>
          )}

          {versions && <VersionMenu versions={versions} onSelect={setSelectedVersion} />}
        </main>
      )}
    </>
  )
}

function VersionMenu({ versions, onSelect }) {
  const active = versions.filter((v) => !v.released)
  const released = versions.filter((v) => v.released)

  return (
    <>
      <section className="section">
        <div className="section-heading">
          <h2>Active releases</h2>
        </div>
        {active.length === 0 && <p className="empty-note">No active (unreleased) versions found.</p>}
        <VersionButtons versions={active} onSelect={onSelect} />
      </section>

      <details className="collapsible">
        <summary>Past releases ({released.length})</summary>
        <div className="collapsible-body">
          <VersionButtons versions={released} onSelect={onSelect} />
        </div>
      </details>
    </>
  )
}

function VersionButtons({ versions, onSelect }) {
  return (
    <div className="version-grid">
      {versions.map((v) => (
        <button key={v.id} className="version-card" onClick={() => onSelect(v)}>
          <div>
            <div className="version-name">{v.name}</div>
            {v.releaseDate && <div className="version-date">{v.releaseDate}</div>}
          </div>
          <div className="version-meta">
            <span className={`pill ${v.released ? 'pill-released' : 'pill-active'}`}>
              <span className="pill-dot" />
              {v.released ? 'Released' : 'Active'}
            </span>
            <span className="chevron">›</span>
          </div>
        </button>
      ))}
    </div>
  )
}

function statusClass(status) {
  const s = status.toUpperCase()
  if (s === TARGET_STATUS) return 'status-success'
  if (s.includes('BLOCK') || s.includes('FAIL')) return 'status-danger'
  if (s.includes('DONE') || s.includes('CLOSED') || s.includes('RESOLVED') || s.includes('DEPLOYED')) return 'status-success'
  if (s.includes('PROGRESS') || s.includes('REVIEW') || s.includes('TESTING')) return 'status-progress'
  if (s.includes('TO DO') || s.includes('OPEN') || s.includes('BACKLOG')) return ''
  return 'status-warning'
}

function initials(name) {
  if (!name || name === 'Unassigned') return '—'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function TicketList({ version, onBack }) {
  const [tickets, setTickets] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    setTickets(null)
    setError(null)
    fetch(`/api/tickets?versionId=${encodeURIComponent(version.id)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) setError(data.error)
        else setTickets(data.tickets)
      })
      .catch((err) => setError(err.message))
  }, [version.id])

  return (
    <main className="page">
      <button className="back-link" onClick={onBack}>
        ‹ Back to versions
      </button>

      <div className="version-header">
        <h1 className="page-title" style={{ marginBottom: 0 }}>
          {version.name}
        </h1>
        {version.releaseDate && <span className="version-header-date">{version.releaseDate}</span>}
      </div>

      {error && <div className="state-error">Error: {error}</div>}
      {!tickets && !error && (
        <p className="state-message">
          <span className="spinner" /> Loading tickets…
        </p>
      )}

      {tickets && tickets.length === 0 && <p className="empty-note">No tickets found for this release.</p>}

      {tickets && tickets.length > 0 && (
        <div className="ticket-list">
          {tickets.map((ticket) => (
            <div
              key={ticket.key}
              className={`ticket-card ${ticket.status.toUpperCase() === TARGET_STATUS ? 'is-highlighted' : ''}`}
            >
              <a className="ticket-key" href={ticket.url} target="_blank" rel="noreferrer">
                {ticket.key}
              </a>
              <div className="ticket-main">
                <div className="ticket-summary">{ticket.summary}</div>
                <div className="ticket-assignee">
                  {initials(ticket.assignee)} · {ticket.assignee}
                </div>
              </div>
              <div className="ticket-side">
                <span className={`status-pill ${statusClass(ticket.status)}`}>{ticket.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}
