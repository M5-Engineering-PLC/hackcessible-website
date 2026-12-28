# Review desk: the store behind /admin

`/admin` lets the team sign in with Google, score each Cohort 2027 application, and see the ranking and the 30 places.

Browser → `/api/admin/call` (Vercel) → this Apps Script → its own private spreadsheet. It reads the applications sheet and never writes to it. It is a separate Apps Script project, so nothing here can affect the apply form or its receipts.

## What reviewers see

- Each form needs two reviewers. Until both have scored it, the script leaves out the name, gender, university, contacts, availability, access needs and the first reviewer's scores. It also takes names, universities, links and addresses out of the answers.
- Test entries and team members' own forms are set aside. Nobody can open or score their own.
- Weights live on the `Settings` tab and can be changed on the page.

## Setup, once

1. In a Google account that can open the applications sheet, open script.google.com and start a new project named `Hackcessible 2027 review desk`. Replace `Code.gs` with the one here. In **Project Settings**, tick **Show "appsscript.json"** and replace that file too.
2. Run `setup` and allow access. It creates the spreadsheet **Hackcessible 2027 review scores (private)**. Keep it private: opening it shows every score.
3. **Deploy > New deployment > Web app**, run as **Me**, access **Anyone**. The address opens nothing without a signed-in reviewer.
4. In Google Cloud, create an OAuth client of type **Web application** with this redirect address: `https://www.hackcessible.co.ke/api/admin/callback`. Only `openid` and `email` are asked for, and no client secret is used.
5. Put the client ID on the `Settings` tab beside `google_client_id`, and in Vercel as `GOOGLE_CLIENT_ID`. Put the web app address in Vercel as `REVIEW_SCRIPT_URL`. Neither is a secret. Redeploy.
6. On the `Reviewers` tab, list each person's name, the Google address they sign in with, and `Yes`. Changing `Yes` to `No` shuts them out at once.

For later code changes use **Deploy > Manage deployments > Edit > New version**, which keeps the address.

## Tests

`node --test tests/*.mjs` runs this script against stand-ins for Google's services, with made-up applicants.
