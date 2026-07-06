# CCS Release Tracker

A small standalone app to see JIRA `CCS` project tickets grouped by release, and get a Slack message the moment a ticket's status changes to `DEPLOYED FOR TESTING`.

Two independent pieces:
- **Dashboard** — a Next.js page, deployed to your own Vercel account.
- **Slack notifier** — a GitHub Actions workflow that polls JIRA every 15 minutes.

Nothing here touches any work repo — this is its own project, meant to live under your personal GitHub/Vercel accounts.

## 1. Create a JIRA API token

1. Go to https://id.atlassian.com/manage-profile/security/api-tokens
2. Click **Create API token**, give it a name (e.g. `release-tracker`), copy the value — you won't be able to see it again.
3. You'll also need the email address you log in to JIRA with.

## 2. Create a Slack incoming webhook

1. Go to https://api.slack.com/apps and create a new app (or use an existing one) "From scratch".
2. Under **Incoming Webhooks**, activate them, and click **Add New Webhook to Workspace**.
3. Pick the channel you want alerts posted to, and copy the webhook URL (looks like `https://hooks.slack.com/services/...`).

## 3. Local setup

```
npm install
cp .env.example .env.local
```

Edit `.env.local` and fill in `JIRA_BASE_URL` (already set to `https://clearcaresolutions.atlassian.net`), `JIRA_EMAIL`, and `JIRA_API_TOKEN`.

Run the dashboard:

```
npm run dev
```

Open http://localhost:3000 — you should see CCS tickets grouped by release.

Test the notifier script (also reads `.env.local`, plus `SLACK_WEBHOOK_URL` if you want to test Slack delivery):

```
npm run check-status
```

The first time you run it, it just seeds `data/last-status.json` and won't send any Slack messages — even if some tickets are already `DEPLOYED FOR TESTING`. Run it again after a ticket's status actually changes to see a Slack message.

## 4. Push to your own GitHub repo

Create a new **private** repo under your personal GitHub account (e.g. `jira-release-tracker`), then:

```
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<your-username>/jira-release-tracker.git
git push -u origin main
```

## 5. Set GitHub Actions secrets (for the Slack notifier)

In your new repo: **Settings → Secrets and variables → Actions → New repository secret**. Add:

- `JIRA_BASE_URL` = `https://clearcaresolutions.atlassian.net`
- `JIRA_EMAIL` = your JIRA login email
- `JIRA_API_TOKEN` = the token from step 1
- `SLACK_WEBHOOK_URL` = the webhook URL from step 2

The workflow (`.github/workflows/notify.yml`) runs every 15 minutes automatically. To test it immediately without waiting: go to the **Actions** tab → **Check JIRA ticket status** → **Run workflow**.

## 6. Deploy the dashboard to Vercel

1. Go to https://vercel.com, sign in with your personal GitHub account, and **Add New Project** → import the `jira-release-tracker` repo.
2. Under **Environment Variables**, add `JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_API_TOKEN` (same values as above — Vercel doesn't need the Slack webhook).
3. Deploy. Vercel gives you a URL like `jira-release-tracker.vercel.app` — that's your dashboard.

## How it works

- `lib/jira.js` — shared helper that queries JIRA's search API for `project = CCS`, used by both the dashboard and the notifier.
- `pages/api/tickets.js` + `pages/index.js` — the dashboard: fetches live from JIRA on every page load, groups by fix version.
- `scripts/check-status.js` + `.github/workflows/notify.yml` — the notifier: compares current ticket statuses against `data/last-status.json` (committed by the workflow each run) and posts to Slack when a ticket newly reaches `DEPLOYED FOR TESTING`.

## Changing the tracked status or project

Both are hardcoded for now:
- Project/JQL: `JQL` constant in `lib/jira.js`
- Trigger status: `TARGET_STATUS` constant in `scripts/check-status.js` (and the highlight color in `pages/index.js`)
