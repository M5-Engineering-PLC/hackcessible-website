# Applications backend: Google Sheet and Apps Script

Applications from `/apply` go: browser → `/api/apply` (Vercel, validates) → this Apps Script → the Google Sheet plus a PDF per applicant.

Drive locations (in Munene's Drive, under Projects › Hackcessible):

- Folder **Cohort 2027 applications**
  - Sheet **Hackcessible Cohort 2027 applications**: one row per applicant, with a Status dropdown, a Reviewer notes column, and filters.
  - Folder **Applicant profiles (PDF)**: one PDF per applicant, linked from the row.

## One-time setup (about 10 minutes)

1. Open the sheet. Go to **Extensions › Apps Script**, delete the sample code and paste in `Code.gs`. Save.
2. In the function menu choose **setup**, then click **Run**. Approve the permissions (Sheets, Drive, and Mail if you want notifications).
   - setup formats the sheet and creates a shared secret.
   - Copy the secret from **View › Logs**.
3. Click **Deploy › New deployment**. Choose the type **Web app**, set **Execute as: Me** and **Who has access: Anyone**, then click **Deploy**. Copy the web app URL, which ends in `/exec`.
4. In Vercel, go to project **hackcessible › Settings › Environment Variables** and add two variables for Production and Preview:
   - `APPLY_WEBHOOK_URL`: the `/exec` URL
   - `APPLY_WEBHOOK_SECRET`: the secret from step 2
5. Redeploy. Submit a test application on the preview and check that a row and a PDF appear.
6. Optional: to get an email for each application, add the Script Property `NOTIFY_EMAIL` (**Project Settings › Script Properties**).

"Anyone" only means the URL can be called. The script ignores any request without the secret, and the secret lives only in Vercel and in Script Properties.

If you change `Code.gs`, use **Deploy › Manage deployments › Edit › New version**. That keeps the same URL.
