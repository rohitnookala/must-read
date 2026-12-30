# Must read — daily reading list and morning email

Free daily reading list published to GitHub Pages **and** delivered as a morning email, using the Gemini free tier.

- Weekdays: investing, business, strategy, thinking
- Weekends: science, CS, fascinating essays
- Every other Saturday from 2 Jan 2027: a research paper
- Daily at 05:00 IST (23:30 UTC), plus manual runs at any time
- Email contains the highlighted top pick with a direct `Read it →` link, plus a score table for every candidate

## One-time setup (GitHub)

1. Create a GitHub repository (public is fine; GitHub Pages + Actions are free).
2. Copy into the repo root:
   - `build_fixed.py`
   - `.github/workflows/daily.yml`
   - `history.json` and `site/index.html` (optional; the workflow creates them if missing)
3. **Settings → Secrets and variables → Actions:**
   - **New repository secret:** `GEMINI_API_KEY` = your free Gemini API key from https://aistudio.google.com/apikey
   - **New repository secret:** `SMTP_USER` and `SMTP_PASS` (see email options below)
   - **New repository variable:** `MAIL_TO` = the address that receives the morning digest
   - Optional variables: `MAIL_FROM` (defaults to `SMTP_USER`), `SMTP_HOST` (defaults to `smtp.gmail.com`), `SMTP_PORT` (defaults to `587`), `SMTP_TLS` (`starttls` or `ssl`, defaults to `starttls`), `PAGES_URL` (auto-derived from your repo if omitted)
4. **Settings → Pages → Build and deployment → Source: GitHub Actions**
5. **Settings → Actions → General → Workflow permissions:** select **Read and write** (needed to commit `history.json`).
6. Commit and push, then open the **Actions** tab → **daily** → **Run workflow** to test.

Your reading list is then live at `https://<username>.github.io/<repo>/` on any device, and the email arrives in your inbox.

## Email options (both free)

**Gmail:** enable 2-Step Verification, then create an **App Password** at https://myaccount.google.com/apppasswords (16-character password).
- `SMTP_USER` = your Gmail address
- `SMTP_PASS` = the 16-character App Password (not your normal password)
- `MAIL_TO` = your Gmail address (or any address)

**Resend** (free 3,000 emails/month, no 2FA App Password needed): https://resend.com → create an API key and verify a sending domain (or use the sandbox sender for testing).
- `SMTP_HOST` = `smtp.resend.com`, `SMTP_PORT` = `587`, `SMTP_TLS` = `starttls`
- `SMTP_USER` = `resend`, `SMTP_PASS` = your Resend API key (`re_...`)
- `MAIL_FROM` = a verified sender address, e.g. `Must read <digest@yourdomain.com>`
- `MAIL_TO` = your email address

If SMTP secrets are not set, the build still runs and publishes the page — it just logs `SMTP not configured; skipping email.` Email failures are logged without failing the build.

## Run anytime, from anywhere

- **GitHub web or mobile app:** Actions → `daily` → **Run workflow** → **Run workflow**.
- **GitHub CLI:** `gh workflow run daily.yml`
- **API:** `POST /repos/{owner}/{repo}/actions/workflows/daily.yml/dispatches` with a token that has `actions: write`.

Note: scheduled GitHub Actions runs can occasionally be delayed or dropped, and GitHub pauses scheduled workflows after ~60 days of repository activity. Two safety nets:

1. **Email:** every run sends the pick and scores to `MAIL_TO`, so even if you don't open the site you still get the read.
2. **Free external cron (optional):** create a free job at https://cron-job.org at `00:05` UTC (= 05:35 IST) that sends an HTTP POST to
   `https://api.github.com/repos/<owner>/<repo>/dispatches`
   with header `Authorization: Bearer <PAT>` (fine-grained token with `Contents: Read and write` + `Metadata: Read`), JSON body `{"event_type":"daily"}`. This wakes the workflow if GitHub's schedule was skipped or paused, and keeps the repo active.

Manual trigger anytime is still the most reliable way to force a fresh list immediately.

## Local test with email (PowerShell)

```powershell
python -m pip install feedparser requests tzdata
$env:GEMINI_API_KEY = 'your-key'
$env:SMTP_USER = 'you@gmail.com'
$env:SMTP_PASS = 'your-16-char-app-password'
$env:MAIL_TO = 'you@gmail.com'
python build_fixed.py
```

## Tuning and local checks

- Quality floor: `MIN_TOTAL` and `MIN_AXIS` at the top of `build_fixed.py`. Every run prints each candidate's `insight+factual` scores.
- Offline self-test (no key, no network): `python build_fixed.py --self-test`
