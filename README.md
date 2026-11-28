# Literature Reviewer: Vercel website and local backend

Open **https://literature-reviewer.vercel.app**. Each user must run the Literature Reviewer backend on their own computer. The address `http://127.0.0.1:8000` means the computer running that user's browser; it does not point to the website owner's computer. The website makes no localhost request until the user clicks **Connect to Local Backend**.

## Windows setup for users

1. Obtain the backend package separately from its maintainer and extract it on your computer. This frontend repository does not provide a backend download or installer.
2. Install the backend's documented prerequisites, including `uv`, and open PowerShell in the backend package's root folder. Follow the backend's instructions to set up its dependencies and the existing development database connection. The account API requires PostgreSQL persistence and its existing schema/migrations.
3. Set `DATABASE_URL` privately in the backend environment or its ignored `.env`; obtain it through the maintainer's approved channel. Do not put it in the website, Vercel settings, a public file, or a command shared with others. Set these additional backend environment values:

   ```dotenv
   ALR_DATABASE_PERSISTENCE=1
   ALR_CORS_ORIGINS=https://literature-reviewer.vercel.app
   ```

   If `ALR_CORS_ORIGINS` already contains other required origins, add the origin above to the comma-separated list instead of replacing them. Each preview or custom domain is a different origin and must be explicitly allowed separately. Never use a wildcard as a substitute. The backend's existing local-only restriction must remain enabled.
4. Start the backend from its root folder:

   ```powershell
   uv run uvicorn agentic_literature_reviewer.api.app:app --host 127.0.0.1 --port 8000 --no-access-log
   ```

   Keep PowerShell open while using the website. The backend must be started on the same computer as the browser, including when the browser is on a different computer or virtual machine.
5. Return to the website, click **Connect to Local Backend**, and allow loopback/local network access if your browser asks. Select **Continue to Login**, then register or sign in. If access was blocked, open the website's browser site settings and allow loopback or local network access, then retry. If the backend cannot be reached, check it is running, the URL and the exact CORS origin; the browser console may distinguish CORS or policy errors that the website cannot.

For local frontend development only, serve the `static` folder on localhost. The API defaults to `http://127.0.0.1:8000`; `window.REVIEW_API_BASE_URL` may select another **127.0.0.1 HTTP port only** before loading `04-api.js`. It cannot point at a remote backend.

## Shared database limitation

This is a temporary MVP: distributing a shared Neon connection credential to local backend users allows those users to extract and use that credential directly. Browser account tokens and CORS do not protect a database credential distributed to users. This setup is not a production-safe multi-user architecture. Do not expose database credentials or provider keys in frontend files, Vercel configuration, URLs or logs.

Register with an email and a password of 12 to 1,024 characters. Registration is followed by a separate login. The backend returns separate account and review-session bearer tokens and their lifetimes (currently four hours each by default). Both tokens and provider keys remain in memory only. Refreshing the browser requires login again; it does not extend an existing token. Enter the Gemini API key, and optional search keys, in Settings before starting or restoring a review.

History and saved reports are account-backed. Saved paper selections and local CSV previews remain browser-memory only. An eligible unfinished review can be restored from History using provider keys; a completed saved report does not require a review session. Some reviews cannot be restored if their checkpoint is unavailable, their state is ineligible, or they are already running. Checkpoints are local to the backend machine: shared account history does not transfer checkpoint files to another user or computer. Logout closes the backend's active review sessions and clears local account data. If server logout fails, local cleanup still occurs and the UI reports that revocation was not confirmed.

The search setting controls the per-query retrieval limit and the cap on new papers per search round; selected papers controls the target analyzed in depth. CSV reviews require a real CSV file, target column and task. External source and sample dataset controls are previews. Reports require scientific review even when structural validation passes.

`tests/api-client.html` and `tests/ui-auth.js` use synthetic data and mocked account services. `tests/local_backend_fixture.py` uses a synthetic review runner. Never put provider keys or database credentials in Git, URLs, logs, or browser storage.

## Vercel redeployment

This repository contains `vercel.json` with `static` as the output directory. After reviewing and committing the frontend changes, push the branch configured as the Vercel project's production branch. Vercel's Git integration can then build a new deployment; check the project dashboard and open `https://literature-reviewer.vercel.app` once it is ready. The local changes are not live until a new production deployment is published. Preview URLs have different origins and need their own backend CORS entries.

## Tests

`tests/connection.js`, `tests/ui-auth.js` and `tests/run-browser-tests.js` run mocked browser/API scenarios. `tests/real-local-connection.js` tests a real local health endpoint. `tests/real-browser-permission.js` serves local test assets under the production HTTPS origin via browser interception, controls actual browser permission through DevTools, and contacts a real local health endpoint. `tests/run-real-http-flow.js` uses mock account endpoints and a real local backend with a synthetic review runner. The browser scripts need an existing Playwright driver and browser; set `PLAYWRIGHT_DRIVER`, `CHROME_PATH` and optionally `EDGE_PATH` before running them with Node. Do not use the synthetic backend fixture with a production database.
