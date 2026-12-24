# JRW Woodshop owner dashboard — secure setup

The owner dashboard is served at \`/owner.html\`. Its API is \`/api/owner\`. The dashboard is intentionally not linked from the public navigation and has \`noindex\` metadata. Access is enforced by a server-side signed, HttpOnly, Secure, SameSite=Strict session cookie.

## 1. Create the GitHub token

In the GitHub account that owns this repository, create a fine-grained personal access token:
- Repository access: **Only select repositories** → \`jrw\`
- Repository permissions: **Contents: Read and write**
- No Actions, administration, issues, pull requests, or other permissions are required.
- Set an expiry and store the token in a password manager. Do not commit it or paste it into chat.

The repository is currently \`JRonald49/jrw\`, default branch \`main\`.

## 2. Generate the password hash and session secret on your own computer

Install/use Node.js. Open PowerShell or Terminal and run:

\`\`\`sh
node -e "const c=require('crypto');const s=c.randomBytes(16);const h=c.scryptSync('REPLACE_WITH_YOUR_PRIVATE_PASSWORD',s,32);console.log(s.toString('hex')+':'+h.toString('hex'))"
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
\`\`\`

Replace \`REPLACE_WITH_YOUR_PRIVATE_PASSWORD\` with a strong password before running the first command. Do not use a password already used elsewhere. The first command prints the value for \`OWNER_PASSWORD_HASH\`; the second prints \`OWNER_SESSION_SECRET\`. Keep both private. Do not send either value to ChatGPT or commit them to GitHub.

## 3. Add environment variables in Vercel

Open the Vercel project that deploys this repository → **Settings → Environment Variables**. Add these values for **Production** (and Preview only if you intentionally want the owner dashboard available in preview deployments):

| Name | Value |
|---|---|
| \`OWNER_USERNAME\` | \`GRonnie2\` |
| \`OWNER_PASSWORD_HASH\` | the \`salt:hash\` output from command 1 |
| \`OWNER_SESSION_SECRET\` | the random output from command 2 |
| \`GITHUB_TOKEN\` | your fine-grained GitHub token |
| \`GITHUB_REPO\` | \`JRonald49/jrw\` |
| \`GITHUB_BRANCH\` | \`main\` |

Save the variables and redeploy the Vercel project so the serverless function receives them. Never add these variables to \`index.html\`, \`assets/app.js\`, or any other public/browser code.

## 4. Verify before routine use

1. Visit \`https://YOUR-DOMAIN/owner.html\`.
2. Sign in as \`GRonnie2\` with the password you configured.
3. Confirm the Products, Carousel, and Website information tabs load.
4. Change a harmless test description, save, and verify a GitHub commit is created and Vercel deploys it.
5. Test a photo upload and carousel reorder.
6. Sign out and verify the dashboard requires login again.

If the page reports that setup is incomplete, check that all six environment variables were saved for the correct Vercel environment and redeploy.

## Scope and limitations in this first version

- Product records are saved in \`content/products.json\`; a blank price is saved as JSON \`null\` and the storefront displays “Price upon request”.
- Carousel records are saved in \`content/carousel.json\`; images are uploaded under \`images/carousel/\`.
- Website information is saved in \`content/site.json\`. Welcome text, announcement, email, and phone are now read by the public page.
- Removing a product or carousel slide removes it from the relevant JSON list; it does not delete the image file from GitHub.
- This first version edits GitHub files directly on \`main\`; each save creates a commit and Vercel will deploy it. Add a preview/approval workflow before allowing high-impact edits.
- Login rate limiting in this version is per serverless instance and is not a substitute for an edge/WAF rate limit. For production hardening, add persistent shared rate limiting, CSRF protections beyond same-origin checks, audit logging, and consider an OAuth/managed identity provider.
- Do not use this dashboard for orders or payments. The storefront checkout remains a demo and does not collect payments.
