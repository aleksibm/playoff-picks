# The Playoff Pick

Two independent NHL games with a shared account: Playoff Pick predictions and a six-player Fantasy competition. Each game has its own entries, points and leaderboard. The app runs locally by default and supports public HTTPS hosting behind a reverse proxy.

For your Linux hosting laptop and **picks.aleksi.net through Cloudflare Tunnel**, follow **[HOSTING.md](HOSTING.md)**. The security review and its verification limits are in **[SECURITY-REVIEW.md](SECURITY-REVIEW.md)**. Transfer the prepared source ZIP; keep private account data separate.

## Open the app

On this Mac, double-click **Start Playoff Pick.command**, then visit **http://127.0.0.1:8765/**. Keep its terminal window open while using the app; press Control-C to stop it.

Use the latest security-patched Node.js 24 LTS. The Mac launcher finds an installed Node.js or this computer's bundled Codex runtime. No npm packages are needed. On Linux, run `sh deployment/start.sh` for a local preview; use the systemd service in the hosting guide for public hosting.

Alternatively, run `node server.mjs` in this folder.

Opening an HTML file directly cannot provide account storage or the shared leaderboard. The previous **Playoff Pick.html** and **Playoff Pick.zip** are retained as the earlier offline version; use the server for the updated app.

## Accounts and predictions

- Create a username and a password of at least 7 characters, or log back in. Existing accounts keep their current passwords.
- Guests use **Choose your teams** to create an account, or **Log in** to return to an existing account. The team picker appears after sign-in, and draft picks automatically save to the account.
- Pick 16 teams: eight per conference, with at least three and at most five from each division.
- Submit the completed prediction to join the leaderboard. The prediction is permanently locked for this season.
- The leaderboard and other players' picks unlock only after submitting your own complete prediction. Guests, unfinished picks, and complete but unsubmitted drafts cannot view entries. The backend enforces this for leaderboard requests; shared-prediction links follow the same rule in the UI.
- Each account has one leaderboard entry for the 2026–27 season.
- Logging out does not remove the account or its prediction.

## Fantasy at `/fantasy`

- Choose **1 goalie, 2 defensemen and 3 attackers**, starting with **US$40 million**. Attackers can be centers or either wing. There are no mandatory price tiers. After entry, sales credit the player's current market price and purchases deduct the current price. Unspent cash is durable and does not rise when held players appreciate. A team's value can grow beyond $40 million. Draft edits only preview trades; confirmation settles all sales and purchases atomically. Every transaction records the market version, prices and cash before/after. A changed market quote requires a new review.
- Starting prices use the agreed 2025–26 backtest, recalibrated at US$14,602.405052240538 per fantasy point to preserve the previous total starting market value, with a minimum player price of **US$100,000**. Rookies and other current NHL roster players without a prior valuation enter at **US$100,000**, with zero prior-season points. Prices update each Monday at noon Helsinki time. The target blends 50% of the last 100 regular-season appearances, 25% of this season, and 25% of the last 25 appearances. Each component uses fantasy points per appearance projected to 82 skater appearances or 55 goalie appearances, converted at the existing dollar rate. Rolling windows overlap and include current-season games; no rolling appearance may be more than three calendar years old at the Monday-noon pricing cutoff. Shorter histories use the available eligible appearances. Historical appearances are backfilled across seasons using the same scoring rules and saved in fantasy-price-history.json; browser requests never fetch history. Prices wait for verified historical coverage, rather than substituting a previous-season total. Each move is capped at ±5% of the previous weekly price, rounded inward to whole dollars, and cannot fall below $100,000. On startup, verified saved prices below the floor are raised to $100,000 and assigned a new market version; other verified market prices and existing cash balances are preserved. Prices wait for five appearances, and players with pending GSAx keep their verified price. Failed or stale stats never move prices. Missed weeks catch up with one capped adjustment.
- Player availability uses all 32 current NHL team rosters and the NHL active-player index, refreshed daily at noon Helsinki time with startup catch-up. New identities must appear on a current roster. Known NHL players remain eligible while the NHL marks them active and affiliated with a current team, including injured players and temporary minor-league assignments. Retired or unaffiliated players disappear from new picks and the value board. Existing owners can retain or sell them; their identities, prices, cash, lineup history and earned points are preserved. Failed or incomplete source updates retain the last verified pool. The shipped `fantasy-roster.json` supplies an initial verified pool; `node refresh-roster.mjs` refreshes that distributable snapshot. Browser reads never fetch the NHL sources.
- Drafts save to the account. Entering the first team uses no transfers. After entry, **each replacement costs one of two transfers per Helsinki calendar month**. Unused transfers expire; the next month always starts with two. The server validates the budget, position counts, monthly limit and revision atomically.
- Fantasy uses the existing account and cookie, but stores independent draft, active lineup, cash and lineup history records. Entering Fantasy does not enter or unlock Playoff Pick. Guests see a signup prompt, then the picker appears after login. A submitted Fantasy team is required to reveal the Fantasy leaderboard and other managers' rosters; guest and unsubmitted API responses contain no entries. The large introductory banner has been removed.
- Only **completed 2026–27 regular-season games that start after entry** score. Transfers apply to games starting after confirmation. Previously earned points remain with the team, including contributions by transferred-out players. Game start and transfer timestamps are compared as instants, including milliseconds.
- The personal points breakdown starts collapsed and shows what each current or former player earned for your team, with the eligible games behind each total. Each market player also has a complete current-season game log, including games before you selected them; these season totals are separate from points earned for your team. Zero and negative games are included, and pending GSAx remains marked provisional. Both views read the existing daily score snapshot without extra upstream requests. The player popup also shows current market value and the actual dollar and percentage change from the latest weekly price update. It also shows last week’s NHL points (goals plus assists) and fantasy points for the previous Monday–Sunday in Helsinki time, with the dates displayed. Pending GSAx is marked provisional; unavailable raw stats are not reported as zero NHL points. Previous prices are saved with the market snapshot; older snapshots without that history show the change as unavailable until the next update.
- Each game log shows goals, assists, shots and other recorded stats alongside the game's total fantasy points. Goalie logs include saves, goals conceded, shutouts and signed GSAx; pending GSAx stays explicitly pending. Cached raw stats let scoring-rule changes be applied consistently to past appearances. Older scoring caches without sufficient stats await a verified refresh. Compact raw stats are stored with verified game scores and shared by public and personal logs.
- The team sheet uses a fixed-proportion half rink at all screen widths. Opening a manager in the league table shows the same 3-attacker, 2-defenseman, 1-goalie formation, with player game-log links. Other teams remain hidden until the viewer has submitted their own team.
- The half-rink team sheet puts attackers across the front, defensemen behind them, and the goalie in the crease. The player market opens only through **Edit team** in the cash panel. Closing the editor preserves planned changes; confirmation settles transfers and returns to the team view. The market supports search, position and budget filters, and price/current-points sorting.
- The player rankings card beside your team shows the top ten selectable players by total fantasy points. Choose this week, last week, this month, or year to date. Weekly periods run Monday–Sunday in Europe/Helsinki; month and year totals start at local midnight on the first of the month or 1 January and end at the current instant. All periods use the available **2026–27 regular-season** snapshot, so year to date does not include games from the previous NHL season. These periods are separate from the Monday-noon price update. Only actual completed appearances count, provisional GSAx is marked, and a stale or unavailable snapshot is identified rather than substituting another period.

### Fantasy scoring

Scoring version 2026-10-27 recalculates verified cached appearances from their stored raw statistics, including past lineup contributions. An older cache without those statistics awaits a verified refresh instead of mixing scoring scales. Historical 2025–26 valuations use the same rules. The dollars-per-point rate is recalibrated to preserve the original total starting market value, including the $100,000 floor; the $40M team budget stays the same. Existing verified live prices and cash are preserved, and weekly changes remain capped at 5%. To reproduce the catalog adjustment from the original catalog and verified historical results, run `node revalue-fantasy.mjs path/to/legacy-rankings.json`; a catalog already using the current scoring version is left unchanged.

Non-power-play goals earn 9 and assists 6. Power-play goals and assists earn two-thirds of those values. A game-winning goal earns 11.25 total goal points in any situation. Defensemen receive 1.5 times goal and assist points, including the game-winner award. All other categories have the same value for every skater: faceoffs +0.5 won/−0.5 lost; shots, hits, blocks and takeaways +0.25 each; giveaways zero; and team wins +3 for skaters who appeared.

Each 2-minute minor or 4-minute double minor deducts 5/3; a 5-minute major deducts 10/3; misconducts and match ejections deduct 5. Separate penalties stack. Unassigned team or coach penalties are not charged to a player serving a bench penalty.

Goalies earn 0.625 per save and lose 3.75 per goal conceded. An official individual shutout multiplies that game's save points by 1.5. Goals saved above expected (GSAx) add or deduct 5 per expected goal prevented. Goalies also receive forward-rate goals/assists, the same penalty deductions, and +5 for appearing in a team win, including relief appearances. Shootout attempts do not score.

Fantasy statistics are scheduled **daily at 12:00 Europe/Helsinki**, alongside the independent standings refresh, with startup catch-up after downtime. Browser requests read the cached snapshot and do not fetch upstream statistics. The Fantasy page refreshes its displayed statistics once per day, or when the user explicitly refreshes the table. Focus reconciles account state and cached prices. Weekly prices are changed only by the backend using a verified, current statistics snapshot.

Each upstream request gets up to three retries after transient connection errors, timeouts, HTTP 408, 429 or 5xx responses. Delays start at 1, 2 and 4 seconds. A Retry-After value can extend a delay to 30 seconds. Longer delays skip the quick retries. Invalid data, rejected redirects and other HTTP errors go directly to the feed failure handler. Telegram reports a failure only if the request still fails or the update cannot be verified or saved.

The running service schedules up to three more refreshes at 5, 15 and 30 minutes from the first failed update. Success cancels the remaining retries. Score and MoneyPuck failures share a refresh because scoring uses both sources. Standings, rosters, price history, weekly price writes and salaries have separate retry timers. See **Update alerts** for the schedule in Helsinki time. These timers are in memory and stop on shutdown. Normal startup catch-up still applies.

Refresh attempts write private structured logs with the underlying failure reason, nested network error codes, affected feed, incident ID, and last verified update. Open **Update alerts** on the local admin page to configure Telegram: create a dedicated bot with BotFather, paste its token, send `/start` to the bot, select **Find my chat**, enable alerts, save, and send a test message. No environment-file changes are needed. The token is saved only in the private data directory and is never returned by the admin API. Setup and test routes are available exclusively on the local admin listener, with the same Origin and CSRF checks as account management.

Alerts cover failed standings, fantasy scores, player rosters, historical price data, salary refreshes, and weekly price writes. A MoneyPuck failure sends a separate alert while available NHL scores remain usable. An independent one-minute watchdog checks for missed or stuck daily updates after a 30-minute grace period, including a 30-minute startup allowance. Alerts identify observed errors; a missed timer is reported as a possible cause, not a proven diagnosis. Repeat failures are limited to one notification per feed every six hours when another failure is observed; verified recovery sends a recovery notification. Telegram delivery failures retry with exponential backoff (one minute up to one hour, or Telegram's longer rate-limit delay), with pending alerts and deduplication persisted across restarts. The monitor runs on the app server, so a powered-off host or complete network outage cannot send an immediate alert; delivery resumes when the server and connection return.

Private monitoring files are `telegram-alerts.json` (credentials), `update-status.json` (incidents and pending messages), and `update-events.jsonl` plus two rotated archives (up to about 1 MiB each). They are included in private-data backups and excluded from source control. The dashboard shows recent activity and delivery errors. Linux also captures the JSON log entries in `journalctl -u playoff-picks`. Monitoring failures do not replace verified data or interrupt the score refresh.

Sources are official NHL per-game reports and event feeds, plus [MoneyPuck.com's published goalie game data](https://moneypuck.com/data.htm). MoneyPuck data is used with attribution for this noncommercial game. Missing model data is explicitly marked provisional in player totals, team scores and the leaderboard. Unverified feeds never replace a verified snapshot. NHL event manpower placeholders are reconciled with official per-game power-play totals.

Fantasy uses SQLite schema version 4 while preserving existing accounts, sessions and prediction records. Back up the private data directory before deploying. The new backend is required: deploying `dist/` alone cannot save teams or enforce transfers. Optional settings: `PLAYOFF_PICK_FETCH_FANTASY=0` disables upstream Fantasy statistics, and `PLAYOFF_PICK_FETCH_ROSTER=0` disables upstream player-availability updates for isolated previews.

For an interactive test run, `node preview-fantasy.mjs` starts port 8770 using only `.local-data/fantasy-preview`. It adds three demo managers without changing existing accounts, teams, sessions or cash, and generates fictional scored games with detailed stats. A visible test-data banner identifies these scores. Synthetic scores live in `demo-fantasy-scores.json`, leaving the original NHL cache untouched, and cannot update market prices. This mode rejects public production origins; `node server.mjs` continues to use verified NHL data.

## Player value at `/fantasy/value`

The public value board compares the current fantasy market price with the full 2026–27 annual contract cap hit. It sorts by the signed dollar difference by default; percentage difference, lowest difference, fantasy price and contract price are also available. Filters cover position, team and player search. Unmatched contracts are excluded by default and can be included without inventing zero-dollar contracts or differences.

The initial 18 October 2026 salary snapshot matched 939 of the original 1,016 fantasy players. The live value board includes only the currently eligible pool; newly added players may have an unknown contract until a verified match exists. Contract facts are credited and linked to [PuckPedia](https://puckpedia.com/), whose [reuse statement](https://puckpedia.com/contact) permits credited, linked use. The source player URL is matched to a specific NHL ID; nickname aliases and same-name players were reviewed rather than fuzzily joined. Full contract cost includes salary retained by other teams and excludes potential performance bonuses, buried-cap relief, buyouts and total multi-year contract value. Each record keeps its player and team source links.

Salary refreshes are scheduled for **25 September and 25 October at 12:00 Europe/Helsinki**. A missed date catches up once at startup. The scheduled attempt is recorded in `contract-values.json`. Bounded retries can repeat a failed period while the service runs. Daily checks and restarts do not repeat that period. Updates use fixed public PuckPedia team URLs, bounded responses, timeouts, current-season checks, identity checks and all 32 teams. Failed or incomplete updates keep the last verified snapshot, expose the dated snapshot and refresh error, and do not substitute salary estimates. `PLAYOFF_PICK_FETCH_CONTRACTS=0` disables scheduled source requests.

**Source availability:** direct public-page requests received a Cloudflare 403 challenge during local verification. The shipped snapshot was verified through the normal public browser pages. Scheduled refreshes safely retain that snapshot if blocked; successful automatic salary updates on the hosting machine are not yet confirmed. A verified replacement `player-contracts.json` can be shipped with a newer `asOf` date and loaded on restart. Do not bypass the source's access controls.

Keep `fantasy-roster.json`, `market-prices.json`, `fantasy-price-history.json`, `contract-values.json`, the score caches and `accounts.sqlite` together when backing up the private data directory. The private roster cache retains added players after they leave the market, so their old lineup IDs and sale prices remain resolvable. Schema 3 teams migrate with their original unused cash preserved. An invalid weekly price cache blocks startup rather than resetting prices and allowing trades against fabricated values. Rolling back the backend requires restoring its matching pre-upgrade database and private-data backup.

## Playoff Pick scores

The leaderboard sums the official NHL **regular-season standings points** of the 16 selected teams. Full-season totals are used, including games before a prediction was submitted. Scores use the NHL's actual points field, including any rule-specific adjustments, rather than goals scored or playoff results.

Official standings are fetched **daily at 12:00 in Europe/Helsinki**, with Finnish daylight saving time handled automatically. The host computer must be awake and the backend running. A delayed timer fetches once when it resumes; a missed update while the app was stopped is fetched at the next startup. Startup also fetches initial data when no verified cache exists, and otherwise keeps the cache from the most recent scheduled update. The admin page shows the next scheduled update and retains its manual refresh button.

The browser refreshes the leaderboard every minute while the page is visible, reading the backend's cached points. Equal totals share a rank (1, 1, 3). NHL data must identify season 20262027 and contain all 32 current teams; another season is never substituted.

If the feed is unavailable, the last verified data is used with a warning. If there is no verified data, points and ranks are shown as unavailable, never fabricated.

Source: https://api-web.nhle.com/v1/standings/now

Scoring explanation: https://www.nhl.com/kraken/news/understanding-nhl-standings-and-points-313505214

## Local storage

Accounts, password hashes, sessions, predictions, fantasy cash balances, trade records, weekly market prices, salary snapshots, and verified score caches live under **.local-data/**. This directory is private local data and is excluded from Git and exported source archives. Keep a backup of it to preserve accounts and predictions. Stop the app before copying the whole directory for a consistent backup.

Passwords use salted scrypt hashes with bounded authentication work. Older password hashes upgrade on a successful login. Sessions use opaque tokens in HttpOnly, SameSite cookies; public hosting additionally uses HTTPS-only Secure cookies with the `__Host-` prefix. Server-side authorization, CSRF checks, and revision checks protect account-owned writes and submitted predictions.

Both Node listeners stay bound to 127.0.0.1. The supplied public setup uses `PLAYOFF_PICK_PUBLIC_ORIGIN=https://picks.aleksi.net`, `PLAYOFF_PICK_PROXY=cloudflare-tunnel`, and a named Cloudflare Tunnel. It validates the exact public Host and Origin and uses Cloudflare's edge visitor-IP header for rate limits. No inbound router ports are required. The old Sites static manifest is retained as historical project identity; publishing `dist/` alone will not provide the account backend.

No email/password-recovery service is configured. Submitted usernames, selected teams, and scores are visible to players who have submitted their own prediction; saved drafts are private to the account. Guests' drafts are stored on their own browser. Google Fonts supplies typography; team logos are served locally.

## Administration on the hosting computer

With the app running, open **http://127.0.0.1:8766/** directly on the computer running the server. The launcher starts this dashboard alongside the player site.

The dashboard shows account counts, saved drafts, locked submissions, selected teams and scores, and the NHL feed status. You can search accounts, inspect a prediction, reload the overview, or fetch the latest NHL standings. Select a player to change their displayed/login name, set a new password, or reset their selections. Password resets revoke all of that player's sessions. Resetting selections clears their draft or locked prediction, removes them from the leaderboard, and lets them choose again; a confirmation dialog describes this before applying it. Old prediction revisions cannot overwrite a reset. Account deletion is not offered, and password hashes and sign-in tokens are never displayed.

Administration has a separate listener bound exclusively to **127.0.0.1**. Admin pages and APIs are not served on the player site's port. Requests with foreign addresses, origins, fetch metadata, or proxy headers are rejected; manual refresh also requires a page-specific CSRF token. Anyone using the hosting computer can open the dashboard without a separate admin login.

Keep port 8766 private: never forward it through a tunnel or reverse proxy. The supplied tunnel exposes only the player site. On the Linux laptop, open the administration URL directly in its browser.

## Files

- `server.mjs`: loopback server and player API
- `hosting.mjs`: local/public origin checks, proxy validation, and bounded rate limits
- `accounts.mjs`: durable accounts, sessions, drafts, and locked predictions
- `admin.mjs`: separate host-only administration listener and access checks
- `schedule.mjs`: daily Helsinki-noon scheduling and daylight saving handling
- `standings.mjs`: verified NHL standings and leaderboard scoring
- `dist/`: responsive frontend and team/picking engine
- `dist/logos/`: locally stored official NHL team logos; source URLs are recorded in its README
- `tests/`: picking, account, scoring, and HTTP integration tests
- `deployment/`: Linux service, Cloudflare Tunnel, preflight, startup, and backup templates

Run checks with `node --test tests/*.test.mjs`.

Settings: `PLAYOFF_PICK_PUBLIC_ORIGIN` for public HTTPS mode; `PLAYOFF_PICK_PROXY=cloudflare-tunnel` for the supplied hosting setup (`caddy` is also supported); `PLAYOFF_PICK_PORT`; `PLAYOFF_PICK_ADMIN_PORT` (default 8766; must differ from the player port); `PLAYOFF_PICK_DATA_DIR`; and `PLAYOFF_PICK_FETCH_STANDINGS=0` to disable external standings requests. `NODE_ENV=production` refuses startup without an HTTPS public origin. Both listening addresses are fixed to loopback.
