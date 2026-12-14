# Cohort 2027 launch

The homepage leads with the application, the Nairobi dates and eligibility. The four programme figures come from the December Cohort 2027 material in the M5 internal repository. The homepage uses the live Hackcessible design tokens, responsive typesetting and the 2026 cohort photograph.

## Application journey

Applicants complete four short sections, review and edit their answers, then confirm consent and submit. The university buttons fill the same field that accepts any institution. The browser supports standard contact autofill. A temporary draft keeps ordinary answers in the current tab. Applicants can explicitly save their full draft in the same browser and can clear it at any time. The form sends data to the existing endpoint only on submission.

The layout uses the clear campaign hierarchy of [Fine Acts](https://www.awwwards.com/sites/fine-acts), preparation guidance from the [Common App](https://www.commonapp.org/apply/first-year-students/) and a review step informed by the [GOV.UK Design System](https://design-system.service.gov.uk/patterns/check-answers/). The short heading entrance draws on the staggered entrance in [Lusion v3](https://www.awwwards.com/sites/lusion-v3). Browser navigation owns route changes and history, with a brief crossfade where supported and a stable page under reduced motion.

## Film

Both original promo cuts remain under `assets/video/`. The homepage uses a 31-second programme excerpt from V2 with a light exposure, contrast and saturation adjustment. It omits the logistical segment, which describes a different team count from the current plan. The complete application information stays in text. The portrait film loads when a visitor opens the player. Its source audio, captions and a readable transcript are available, and closing the player returns the visitor to the film link.

## Mailbox and search

The public site is on **hackcessible.co.ke**. Its authoritative DNS uses Vercel. The proposed public address is **hello@hackcessible.co.ke**, with **apply@hackcessible.co.ke** as an alias if the same team handles both. The current public contact is **nbi.cime@aku.edu**.

1. In your mail provider, add `hackcessible.co.ke` and create the mailbox or shared inbox with the appropriate team access. Add the verification TXT record in Vercel DNS.
2. Add the provider’s MX records to route incoming mail. Add SPF, enable DKIM and publish DMARC. Keep one SPF record covering your real senders. [Google Workspace setup](https://knowledge.workspace.google.com/admin/gmail/activate-gmail-with-google-workspace-your-company)
3. Confirm incoming and outgoing mail with an outside mailbox and check that SPF, DKIM and DMARC pass. Then update the shared footer, Contact and Apply pages, application fallback and homepage organisation metadata together.
4. After release, verify the domain in Google Search Console, submit `https://www.hackcessible.co.ke/sitemap.xml`, and inspect the home and application URLs. Watch coverage and queries for Hackcessible Kenya. [Search Console setup](https://developers.google.com/search/docs/monitor-debug/search-console-start)

## Launch verification

- Confirm a preview application reaches the configured Google Sheet and its profile PDF appears in Drive. Use a controlled test address with the programme team’s permission.
- Confirm Preview and Production use the intended Apps Script deployment and Vercel environment variables. The browser retry path preserves answers when storage is unavailable.
- Check Google Apps Script execution time and error rates during the launch. PDF generation and Sheets remain subject to the owner account’s [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas).
