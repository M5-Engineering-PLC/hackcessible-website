# Applications backend: Google Sheet and Apps Script

Applications from `/apply` go: browser → `/api/apply` (Vercel, validates) → this Apps Script → the Google Sheet plus a PDF per applicant.

Drive locations (in Munene's Drive, under Projects › Hackcessible):

- Folder **Cohort 2027 applications**
  - Sheet **Hackcessible Cohort 2027 applications**: one row per applicant, with a Status dropdown, a Reviewer notes column, and filters.
  - Folder **Applicant profiles (PDF)**: one PDF per applicant, linked from the row.

## One-time setup

1. Open the [cohort application spreadsheet](https://docs.google.com/spreadsheets/d/1ZAs-JuXSj5gKiVRadXxX3ZYuiueOg7bwg2ZzX4jLVvU/edit?gid=1021745746#gid=1021745746). Use **Extensions > Apps Script**, replace the starter code with `Code.gs` from this directory and save it. The script targets the existing tab by ID and checks its headers before applying setup.
2. Select **setup**, click **Run** and authorize access with the account that will own the deployment. That account needs access to the workbook and PDF folder. In **Project Settings > Script properties**, locate `SHARED_SECRET`.
3. Choose **Deploy > New deployment > Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone** so the Vercel server can reach it. Copy the web app URL ending in `/exec`. Keep the Sheet private. The deployed endpoint checks the shared secret before it reads or writes.
4. In Vercel project **hackcessible**, add `APPLY_WEBHOOK_URL` and `APPLY_WEBHOOK_SECRET` to **Production**. Enter the `/exec` URL and the matching value from Script properties. Keep the secret in the dashboard or use Codex's secure secret form.
5. Redeploy. A GET request to `/api/apply` should return `{"configured":true}`. To verify the actual connection without writing an application, send an authenticated JSON POST with `probe: true` and `secret` directly to the Apps Script endpoint from a secure environment. Expect `{"ok":true}`.
6. On a test deployment wired to a test Sheet, verify that a complete application adds one row and that the applicant sees a reference. The production Sheet is the authoritative record. PDF and team notification failures are logged separately after the row is saved.

Use **Deploy > Manage deployments > Edit > New version** for later Apps Script updates to retain the existing URL.
