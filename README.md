# Synthworx

The home page at https://synthworx.com offers the Synthworx service: website inquiry testing for $149 or diagnosis, one agreed repair and a retest for $299. It explains how the service works and carries the request form. The home page, menu and footer don't link to any product. Each product keeps its own site at its existing address (for example /arrival-slip/, /caption-desk, /federal-desk/, /outcome-prompt/, /culture-register/ and /audience-cut), and Pikki Jobs stays at https://pikki.synthworx.com. The site runs Astro with a Node server on the existing synthworx-site Railway service. Push the tested site to main to deploy.

Run npm ci, npm run check, npm run build and npm test. For a local production preview set PORT, INQUIRY_DIR, REQUEST_DIR and FEEDBACK_DIR to private temporary directories before running npm start.

## Business requests

The home page form posts to /requests (`requests.mjs`). The server saves each request as a private JSON file on the synthworx-site production volume at /data/business-requests and only then shows the visitor the /received page. It then emails the request to hello@synthworx.com through Zoho Mail with the subject `New request from <business> — <name>`. A single worker retries a failed email every few minutes, including after restarts, until Zoho accepts it. Each record shows `notification.status` as pending or sent. To list or read requests:

    railway ssh -- ls -lt /data/business-requests
    railway ssh -- cat /data/business-requests/RECORD-ID.json

Reply to the sender from hello@synthworx.com. The form never adds anyone to a mailing list.

## Product feedback

Both the daily and weekly product operators use the [feedback review procedure](ops/FEEDBACK.md) to read source notes, act on verified gaps and check each other’s fixes.

Read new notes in the **Inbox** of hello@synthworx.com in [Zoho Mail](https://mail.zoho.in/). Website notes use the subject `<product name> feedback` and include the reply address when the sender supplies one. A company-sent form notification is an internal copy. Use the reply email in its body to contact the writer. Pikki and Culture Register also receive direct email from users. Outcome Prompt's one-click ratings remain in its aggregate product metrics.

Product sites link to /feedback/<product>, which preselects the destination. The main site no longer links to /feedback. The server saves notes privately on the attached Railway volume before confirming receipt, then queues a Zoho notification with retries. In the synthworx-site service, use `railway ssh -- ls -lt /data/product-feedback` to find a note by its ID. Federal Evidence Desk's own form keeps its existing records in `/data/federal-evidence-desk/feedback`, sends new notes to the same mailbox and still appears in that product's private site snapshot. To test the shared form locally, set FEEDBACK_DIR to a private temporary directory.

## Audience Cut inbox

The Audience Cut form posts to /inquiries. Each accepted inquiry is a private JSON file on the synthworx-site production volume at /data/audience-cut. The server confirms a submission only after writing and syncing the file. Review the inbox in the linked service with:

    railway ssh -- ls -lt /data/audience-cut
    railway ssh -- cat /data/audience-cut/RECORD-ID.json

Reply from hello@synthworx.com. Every new inquiry queues an immediate internal notification to hello@synthworx.com through Zoho Mail. The sender’s contact email is included in the body. The private record tracks pending or sent status. A single worker retries failures on the attached volume after restarts. Older records without a notification field are historical. Railway holds ZOHO_ACCOUNT_ID, ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET and ZOHO_REFRESH_TOKEN as runtime settings. The form does not enroll contacts in outreach. Access to the inbox requires authenticated Railway project access. For an individual deletion request, match the email and inquiry before deleting that specific record.


## Caption Desk

The caption checker and its managed service live at https://synthworx.com/caption-desk. Railway serves the public files in `public/caption-desk`. The browser processes captions locally. The same-origin `/caption-desk/api/intake` endpoint relays submitted diagnostics to the existing Caption Desk queue. Its runtime credential authorizes intake forwarding only. Operator access and buyer data stay in the separate Caption Desk system.
