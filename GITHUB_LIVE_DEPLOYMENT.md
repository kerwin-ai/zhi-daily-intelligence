# GitHub and Live Deployment Checklist

## Current status

- The app supports live RSS news mode.
- Local live starter: `start-zhi-live.cmd`
- Render deployment config: `render.yaml`
- Generated data and secrets are ignored by Git.
- Local Git branch: `main`

## Put the project on GitHub

1. Create an empty GitHub repository.
   - Suggested name: `zhi-daily-intelligence`
   - Start as private until credentials and public-read behavior are finalized.
   - Do not add a README or `.gitignore` on GitHub because this repo already has them.

2. Add the GitHub remote locally:

```powershell
cd 'C:\Users\user\OneDrive\Documents\[PA] Daily News'
& 'C:\Users\user\.cache\codex-runtimes\codex-primary-runtime\dependencies\native\git\cmd\git.exe' remote add origin https://github.com/YOUR-USERNAME/zhi-daily-intelligence.git
```

3. Push the app:

```powershell
& 'C:\Users\user\.cache\codex-runtimes\codex-primary-runtime\dependencies\native\git\cmd\git.exe' push -u origin main
```

## Make it publicly accessible

1. Open Render.
2. Create a new Blueprint or Web Service from the GitHub repository.
3. Render will read `render.yaml`.
4. Set these required environment variables:

```text
DEMO_USER_EMAIL=your-login-email
DEMO_USER_PASSWORD=your-strong-password
```

5. Confirm these are set:

```text
DATA_MODE=live
APP_TIMEZONE=Asia/Kuala_Lumpur
NEWS_API_PROVIDER=rss
```

6. Deploy and open the Render URL.

## Public safety note

The app is public-reachable once deployed, but it still has login and admin controls. Do not share the admin login publicly. For a true public read-only version, add a guest mode or disable admin routes before broad release.
