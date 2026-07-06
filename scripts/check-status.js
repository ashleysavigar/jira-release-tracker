import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { fetchOpenReleaseTickets } from '../lib/jira.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SNAPSHOT_PATH = path.join(__dirname, '..', 'data', 'last-status.json')
const TARGET_STATUS = 'DEPLOYED FOR TESTING'

function loadSnapshot() {
  try {
    return JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'))
  } catch {
    return {}
  }
}

function saveSnapshot(snapshot) {
  fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2) + '\n')
}

async function notifySlack(ticket) {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL
  if (!webhookUrl) {
    console.warn('SLACK_WEBHOOK_URL not set, skipping notification for', ticket.key)
    return
  }

  const release = ticket.fixVersions.length > 0 ? ticket.fixVersions.join(', ') : 'No release set'
  const text = `:rocket: *${ticket.key}* is now *${TARGET_STATUS}*\n${ticket.summary}\nRelease: ${release}\n${ticket.url}`

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })

  if (!res.ok) {
    throw new Error(`Slack webhook failed: ${res.status} ${await res.text()}`)
  }
}

async function main() {
  const isFirstRun = !fs.existsSync(SNAPSHOT_PATH)
  const previousStatuses = loadSnapshot()
  const tickets = await fetchOpenReleaseTickets()

  const newStatuses = {}
  const changedToTarget = []

  for (const ticket of tickets) {
    newStatuses[ticket.key] = ticket.status
    const previousStatus = previousStatuses[ticket.key]
    const isTarget = (status) => (status || '').toUpperCase() === TARGET_STATUS
    const justChanged = isTarget(ticket.status) && !isTarget(previousStatus)
    if (!isFirstRun && justChanged) {
      changedToTarget.push(ticket)
    }
  }

  for (const ticket of changedToTarget) {
    console.log(`Notifying Slack: ${ticket.key} -> ${TARGET_STATUS}`)
    await notifySlack(ticket)
  }

  saveSnapshot(newStatuses)

  if (isFirstRun) {
    console.log(`First run: seeded snapshot with ${tickets.length} tickets, no notifications sent.`)
  } else {
    console.log(`Checked ${tickets.length} tickets, ${changedToTarget.length} newly moved to ${TARGET_STATUS}.`)
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
