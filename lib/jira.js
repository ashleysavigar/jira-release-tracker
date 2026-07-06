function getConfig() {
  const baseUrl = process.env.JIRA_BASE_URL
  const email = process.env.JIRA_EMAIL
  const apiToken = process.env.JIRA_API_TOKEN

  if (!baseUrl || !email || !apiToken) {
    throw new Error('Missing JIRA_BASE_URL, JIRA_EMAIL, or JIRA_API_TOKEN environment variable')
  }

  return { baseUrl: baseUrl.replace(/\/$/, ''), email, apiToken }
}

function authHeader(email, apiToken) {
  const token = Buffer.from(`${email}:${apiToken}`).toString('base64')
  return `Basic ${token}`
}

function headersFor(email, apiToken) {
  return {
    Authorization: authHeader(email, apiToken),
    Accept: 'application/json',
  }
}

// Non-archived release versions for project CCS, most recently released first,
// with unreleased ("active") versions surfaced separately by the caller.
export async function fetchVersions() {
  const { baseUrl, email, apiToken } = getConfig()
  const res = await fetch(`${baseUrl}/rest/api/3/project/CCS/versions`, {
    headers: headersFor(email, apiToken),
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(`JIRA versions request failed: ${res.status} ${body}`)
  }

  const versions = await res.json()

  return versions
    .filter((v) => !v.archived)
    .map((v) => ({
      id: v.id,
      name: v.name,
      released: Boolean(v.released),
      releaseDate: v.releaseDate || null,
    }))
    .sort((a, b) => (b.releaseDate || '').localeCompare(a.releaseDate || ''))
}

async function runSearch(jql) {
  const { baseUrl, email, apiToken } = getConfig()
  const headers = headersFor(email, apiToken)

  const tickets = []
  let nextPageToken

  while (true) {
    const params = new URLSearchParams({
      jql,
      fields: 'summary,status,assignee,fixVersions',
      maxResults: '100',
    })
    if (nextPageToken) params.set('nextPageToken', nextPageToken)

    // JIRA Cloud removed /rest/api/3/search (HTTP 410) in favor of this token-paginated endpoint.
    const url = `${baseUrl}/rest/api/3/search/jql?${params.toString()}`
    const res = await fetch(url, { headers })

    if (!res.ok) {
      const body = await res.text()
      throw new Error(`JIRA search failed: ${res.status} ${body}`)
    }

    const data = await res.json()

    for (const issue of data.issues) {
      tickets.push({
        key: issue.key,
        summary: issue.fields.summary,
        status: issue.fields.status ? issue.fields.status.name : 'Unknown',
        assignee: issue.fields.assignee ? issue.fields.assignee.displayName : 'Unassigned',
        fixVersions: (issue.fields.fixVersions || []).map((v) => v.name),
        url: `${baseUrl}/browse/${issue.key}`,
      })
    }

    nextPageToken = data.nextPageToken
    if (!nextPageToken || data.issues.length === 0) break
  }

  return tickets
}

// Tickets for one specific release, chosen by the user on the dashboard.
export async function fetchTicketsForVersion(versionId) {
  if (!/^\d+$/.test(String(versionId))) {
    throw new Error('Invalid versionId')
  }
  return runSearch(`project = CCS AND fixVersion = ${versionId} ORDER BY key ASC`)
}

// Broader scope for the background notifier: any open ticket tied to a release,
// so a transition to DEPLOYED FOR TESTING is caught regardless of which version it's in.
export async function fetchOpenReleaseTickets() {
  return runSearch('project = CCS AND fixVersion is not EMPTY AND statusCategory != Done ORDER BY key ASC')
}
