# Must read — your daily reading page

A calm, mobile-first daily reading page published to GitHub Pages using the Gemini free tier. Open it on your phone and read in peace.

- Weekdays: investing, business, strategy, thinking
- Weekends: science, CS, fascinating essays
- Every other Saturday from 2 Jan 2027: a research paper
- Daily at 05:00 IST (23:30 UTC), plus manual runs at any time
- Shows the top pick with a direct **Read the essay** link, why it's worth your time, evidence, score bars, and a full list of every scored candidate

## One-time setup (GitHub)

1. Create a GitHub repository (public is fine; GitHub Pages + Actions are free).
2. Copy into the repo root:
   - `build_fixed.py`
   - `.github/workflows/daily.yml`
3. **Settings → Secrets and variables → Actions → New repository secret**
   - Name: `GEMINI_API_KEY`
   - Value: your free Gemini API key from https://aistudio.google.com/apikey
4. **Settings → Pages → Build and deployment → Source: GitHub Actions**
5. **Settings → Actions → General → Workflow permissions:** select **Read and write** (needed to commit `history.json`).
6. Commit and push, then open the **Actions** tab → **daily** → **Run workflow** to test.

Your reading page is then live at `https://<username>.github.io/<repo>/` — open it on your phone and add it to your home screen.

## Run anytime, from anywhere

- **GitHub web or mobile app:** Actions → `daily` → **Run workflow** → **Run workflow**.
- **GitHub CLI:** `gh workflow run daily.yml`
- **API:** `POST /repos/{owner}/{repo}/actions/workflows/daily.yml/dispatches` with a token that has `actions: write`.

Note: scheduled GitHub Actions runs can occasionally be delayed or dropped, and GitHub pauses scheduled workflows after ~60 days of repository activity. A free external cron (e.g. https://cron-job.org at `00:05` UTC) can POST `{"event_type":"daily"}` to `https://api.github.com/repos/<owner>/<repo>/dispatches` with `Authorization: Bearer <PAT>` to wake the workflow. The workflow listens via `repository_dispatch`. Manual trigger from the GitHub mobile app is the simplest way to force a fresh page immediately.

## Tuning and local checks

- Quality floor: `MIN_TOTAL` and `MIN_AXIS` at the top of `build_fixed.py`. Every run prints each candidate's `insight+factual` scores.
- Offline self-test (no key, no network): `python build_fixed.py --self-test`
- Local live run: `python -m pip install feedparser requests tzdata`, then `$env:GEMINI_API_KEY='your-key'; python build_fixed.py` (PowerShell).
