# Owner to-do list

Things that need your accounts, passwords or decisions. Everything else has been done in code
(see [CHANGES.md](CHANGES.md)). Tick items off as you go.

## 1. Urgent: security

- [ ] **Change the old MongoDB password, or delete that database user.** The old connection
      string (user `shawal_061`) was committed to this public repo and is still in git history.
      The old cluster's hostname no longer resolves, so it may already be gone. Check in
      [MongoDB Atlas](https://cloud.mongodb.com) and delete it if unused.
- [ ] Optional: remove the leaked secrets from git history with
      [`git filter-repo`](https://github.com/newren/git-filter-repo), then force-push `main`.
      This rewrites history, so do it only if you're comfortable; changing the password matters
      more.

## 2. Allow GitHub Actions workflow changes from Claude Code

- [ ] Claude Code's GitHub login can't push files in `.github/workflows/` without the
      `workflow` scope. Run this once in the terminal, then let Claude push the remaining
      branches:
      ```bash
      gh auth refresh -h github.com -s workflow
      ```

## 3. Database

- [ ] Create a free MongoDB Atlas cluster (M0) and a database user with a strong password.
- [ ] In Atlas **Network Access**, allow `0.0.0.0/0` (Render's free plan has no fixed IP).
- [ ] Put the connection string (ending in `/Restaurant_MERN?retryWrites=true&w=majority`) in
      `backend/.env` as `MONGO_URI`.
- [ ] Load the menu: `cd backend && npm run seed`.

## 4. Hosting on Render

- [ ] Create a [Render](https://render.com) account and connect your GitHub.
- [ ] **New → Blueprint**, pick this repo. Render reads `render.yaml` and asks for `MONGO_URI`;
      paste the Atlas connection string. (`JWT_SECRET` is generated for you.)
- [ ] After the first deploy, note the app URL, e.g. `https://enchante-bistro.onrender.com`.
- [ ] In the service's **Settings → Deploy Hook**, copy the hook URL.

## 5. Connect GitHub Actions to Render

In GitHub → repo **Settings → Secrets and variables → Actions**:

- [ ] **Secrets** tab: add `RENDER_DEPLOY_HOOK_URL` = the deploy hook URL.
- [ ] **Variables** tab: add `APP_URL` = the app URL from step 4.

From then on every merge to `main` is tested, deployed, checked live, and merged branches are
deleted.

## 6. Admin account

- [ ] Sign up on the live site with your email.
- [ ] Make it an admin (run locally with `MONGO_URI` pointing at the production database):
      `cd backend && npm run make-admin -- you@example.com`

## 7. Content

- [ ] Some menu photo links (iStock) are dead. The app shows a placeholder, but you should
      replace them with your own photos: Admin → Menu → Edit → Image URL.
- [ ] Footer contact details (New York address, info@example.com, phone numbers) and social
      links are placeholders: edit `frontend/src/components/Footer.jsx` or tell Claude the
      real ones.

## 8. Decisions for later

- [ ] **Online payments:** choose a provider (e.g. Stripe or SSLCommerz for Bangladesh), create
      an account, and give Claude the test API keys to integrate it. Checkout is cash on
      delivery until then.
- [ ] Render's free plan sleeps after 15 minutes without visitors (the first visit then takes
      ~1 minute). Upgrade the plan if that matters.
