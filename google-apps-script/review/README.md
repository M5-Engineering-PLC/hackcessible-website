# Review desk: the store behind /admin

`/admin` lets the team sign in with Google, score each Cohort 2027 application, and see the ranking and the 30 places.

Browser → `/api/admin/call` (Vercel) → this Apps Script → its own private spreadsheet. It reads the applications sheet and never writes to it. It is a separate Apps Script project, so nothing here can affect the apply form or its receipts.

## What reviewers see

- Each form needs two reviewers. Until both have scored it, the script leaves out the name, gender, university, contacts, availability, access needs and the first reviewer's scores. It also takes names, universities, links and addresses out of the answers.
- Test entries and team members' own forms are set aside. Nobody can open or score their own.
- Weights live on the `Settings` tab and can be changed on the page.

## Claude's blind scores

Claude scores every form too, as a second opinion. Its score has its own list on the Ranking tab. It never counts as one of the two reviews, never opens a form, and never moves the team's ranking.

1. `checkForNew` runs on a timer. For each new form it adds a row to a second private spreadsheet: a random code and the hidden answers. No name, gender, university, course, contacts or reference. Which code belongs to whom stays on the `Blind` tab.
2. It then calls Claude's scheduled task once for that form. The call carries no information about anyone.
3. The task reads the rows without a score, and fills in 1 to 5 for each part (halves allowed, blank when the form didn't ask) with a short reason. In the `Summary` column it writes one plain sentence, under 220 characters, on what the person did. That sentence is the front of their card, so it never praises, scores or names anyone. The page turns those into points out of each weight, so changing a weight changes the points.
4. On the next check, the answers of rows that have both a score and a sentence are cleared. Delete a sentence to have it written again. Until there is one, the card says so and still opens.

To switch it on: add `Claude.gs` as a second script file and run `setupClaude`. Make an empty private spreadsheet that both this script's account and Claude's Google Sheets connector can open, and put its id on the `Settings` tab beside `claude_sheet_id`. Add a time-driven trigger for `checkForNew`, every 5 minutes. For the call, put the scheduled task's id beside `claude_task_id`, and its token in **Project Settings > Script properties** as `PING_TOKEN`. The token is a secret: it belongs nowhere else. Without it, everything still works on the task's own schedule.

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
