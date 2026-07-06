import { fetchVersions } from '../../lib/jira.js'

export default async function handler(req, res) {
  try {
    const versions = await fetchVersions()
    res.status(200).json({ versions })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
