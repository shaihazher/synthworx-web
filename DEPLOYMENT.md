# Production

The Railway project and service are both synthworx-site. Production serves https://synthworx.com from shaihazher/synthworx-web on GitHub. The www host redirects to the apex. The separate appsynthworx.com host redirects to the home page when it reaches this service. Old main-site routes such as /products, /contact and /services redirect to the home page.

Build with npm run build. Start with npm start. After a homepage release, verify the home page, its request form and /received, and that each product site still opens at its own address. The inquiry tests exercise durable writes against a temporary directory. Only the service's /dist directory serves public files. The private contact-inbox instructions are in README.md.

The production service and its existing `/data` volume are defined in `.railway/railway.ts`. With the checkout linked to `synthworx-site` and the production environment, preview changes with `railway config plan --environment production` before applying. Verify that the plan retains the existing volume and its mount. Service variables are managed in Railway. GitHub pushes deploy application code, and `railway config apply` applies infrastructure changes.

A site rollback uses the previous Railway deployment or a Git revert. Keep the volume attached through deploys and rollbacks. DNS and the existing Zoho mail records are independent of a site release.

The former Offhours Scout storefront and all paths under `/offhours/` return HTTP 410.
