import { fetchTicketsForVersion } from '../../lib/jira.js'

export default async function handler(req, res) {
  const { versionId } = req.query

  if (!versionId) {
    res.status(400).json({ error: 'versionId query parameter is required' })
    return
  }

  try {
    const tickets = await fetchTicketsForVersion(versionId)
    res.status(200).json({ tickets })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
