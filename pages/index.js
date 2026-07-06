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

  if (selectedVersion) {
    return <TicketList version={selectedVersion} onBack={() => setSelectedVersion(null)} />
  }

  return (
    <main style={{ padding: 24, fontFamily: 'sans-serif', maxWidth: 720, margin: '0 auto' }}>
      <h1>Select your version!</h1>

      {versionsError && <p style={{ color: '#c00' }}>Error: {versionsError}</p>}
      {!versions && !versionsError && <p>Loading releases…</p>}

      {versions && <VersionMenu versions={versions} onSelect={setSelectedVersion} />}
    </main>
  )
}

function VersionMenu({ versions, onSelect }) {
  const active = versions.filter((v) => !v.released)
  const released = versions.filter((v) => v.released)

  return (
    <>
      <section style={{ marginBottom: 32 }}>
        <h2>Active releases</h2>
        {active.length === 0 && <p>No active (unreleased) versions found.</p>}
        <VersionButtons versions={active} onSelect={onSelect} />
      </section>

      <details>
        <summary style={{ cursor: 'pointer', fontSize: 18, fontWeight: 'bold' }}>
          Past releases ({released.length})
        </summary>
        <div style={{ marginTop: 16 }}>
          <VersionButtons versions={released} onSelect={onSelect} />
        </div>
      </details>
    </>
  )
}

function VersionButtons({ versions, onSelect }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {versions.map((v) => (
        <button
          key={v.id}
          onClick={() => onSelect(v)}
          style={{
            textAlign: 'left',
            padding: '10px 14px',
            border: '1px solid #ccc',
            borderRadius: 6,
            background: v.released ? '#f5f5f5' : '#eaf6ea',
            cursor: 'pointer',
            fontSize: 15,
          }}
        >
          {v.name}
          {v.releaseDate && <span style={{ color: '#666' }}> — {v.releaseDate}</span>}
        </button>
      ))}
    </div>
  )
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
    <main style={{ padding: 24, fontFamily: 'sans-serif', maxWidth: 960, margin: '0 auto' }}>
      <button onClick={onBack} style={{ marginBottom: 16, cursor: 'pointer' }}>
        ‹ Back to versions
      </button>
      <h1>{version.name}</h1>

      {error && <p style={{ color: '#c00' }}>Error: {error}</p>}
      {!tickets && !error && <p>Loading tickets…</p>}

      {tickets && tickets.length === 0 && <p>No tickets found for this release.</p>}

      {tickets && tickets.length > 0 && (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '2px solid #ccc' }}>
              <th style={{ padding: 8 }}>Key</th>
              <th style={{ padding: 8 }}>Summary</th>
              <th style={{ padding: 8 }}>Status</th>
              <th style={{ padding: 8 }}>Assignee</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => (
              <tr
                key={ticket.key}
                style={{
                  borderBottom: '1px solid #eee',
                  background: ticket.status.toUpperCase() === TARGET_STATUS ? '#d4f8d4' : 'transparent',
                }}
              >
                <td style={{ padding: 8 }}>
                  <a href={ticket.url} target="_blank" rel="noreferrer">
                    {ticket.key}
                  </a>
                </td>
                <td style={{ padding: 8 }}>{ticket.summary}</td>
                <td style={{ padding: 8 }}>{ticket.status}</td>
                <td style={{ padding: 8 }}>{ticket.assignee}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}
