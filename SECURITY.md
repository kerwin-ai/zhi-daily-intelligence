# Security and Privacy Notes

- The local MVP stores data in `data/app-data.json`. Do not use this storage mode for production secrets or sensitive client information.
- Demo credentials are for local development only. Change `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD` and `SESSION_SECRET` before sharing the app.
- Passwords are hashed with PBKDF2-SHA512. Production should use Supabase Auth or another managed identity provider with MFA.
- Session cookies are HTTP-only and signed. Production must run behind HTTPS with secure cookies enabled.
- Do not store full copyrighted articles. Store metadata, links, short factual summaries and analysis.
- Keep API keys in environment variables or a managed secret store.
- Log source and model provenance for every analysis so corrections can be audited.
- Do not provide personalised investment instructions. Keep market analysis as general business information.
