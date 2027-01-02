# Must read — your daily reading page

A calm, mobile-first daily reading page published to GitHub Pages using the Gemini free tier. Open it on your phone and read in peace.

- Weekdays (finance-first): **Mauboussin / Consilient Observer**, **Howard Marks memos**, **Damodaran**, **Of Dollars and Data**, **A Wealth of Common Sense**, **Seth Klarman** news coverage, plus **Farnam Street** for thinking — financial analysis, investing, and markets take up to 8 of the 12 candidate slots and win equal-score ties
- Weekends (non-finance only): Quanta Magazine, Aeon, Works in Progress, Stratechery — science, CS, strategy, fascinating essays
- Every other Saturday from 2 Jan 2027: a research paper from arXiv q-fin.GN, arXiv q-fin.RM, NBER, **OpenAlex** Economics/Finance papers (Google Scholar equivalent), and arXiv cs.AI
- Daily at 00:00, 05:00, 05:40 and 06:30 IST (backup schedules), all before 07:00 IST, plus manual runs at any time
- Shows the top pick with a direct **Read the essay** link, why it's worth your time, evidence, score bars, and a full list of every scored candidate
- Archive sidebar with every previous day's full page, plus an **I've read this** tick box on each page that also shows a ✓ in the sidebar
- Ticks are saved in your browser by default; optionally paste a fine-grained GitHub token (`Contents: read/write` for this repo) in **Sync read ticks** to store them in `site/read.json` on the website and share them across devices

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

## Source notes

- **Consilient Observer (Mauboussin):** Morgan Stanley's own URL (`morganstanley.com/im/en-us/individual-investor/insights/series/consilient-observer.html`) returns Akamai `403` to automated requests, so the script reads the same dated, full-text essays from Morgan Stanley's Eaton Vance mirror (`eatonvance.com/insights/series/consilient-observer.html`).
- **Google Scholar:** Scholar has no public RSS and rate-limits automated requests (`429`), so research uses the free, key-less **OpenAlex** API filtered to `primary_topic.field.id:20` (Economics, Econometrics and Finance), which indexes the same scholarly literature and supplies abstracts.
- **Seth Klarman:** Baupost letters are private. The source is Google News RSS for `"Seth Klarman"`, but Google News article links resolve to a JavaScript shell to bots, so most items fail the 300-word minimum and are skipped rather than shown as broken links. Klarman coverage will appear when a resolvable long-form article is available.

## Tuning and local checks

- Quality floor: `MIN_TOTAL`, `MIN_WORDS`, `SCORE_CAP_NO_INSIGHT` at the top of `build_fixed.py`. Every run prints each candidate's `insight+enlightenment+enjoyment+lasting_value` scores.
- Offline self-test (no key, no network): `python build_fixed.py --self-test`
- Local live run: `python -m pip install feedparser requests tzdata`, then `$env:GEMINI_API_KEY='your-key'; python build_fixed.py` (PowerShell).
