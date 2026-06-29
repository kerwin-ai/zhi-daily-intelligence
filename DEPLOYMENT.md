# Deployment Notes

## Recommended production stack

- Frontend/server: Next.js or a Node server deployed behind HTTPS
- Database/auth: Supabase PostgreSQL and Supabase Auth
- Scheduler: Vercel cron, Supabase scheduled functions, GitHub Actions, or a workflow engine
- AI: configurable LLM provider
- News: approved RSS, official APIs or licensed news-data providers
- Markets: licensed financial-data provider with timestamps and delay labels
- Email: transactional email provider

## Production steps

1. Run `migrations/001_initial_schema.sql` in Supabase or PostgreSQL.
2. Replace local JSON storage with repository methods backed by PostgreSQL.
3. Replace the demo news provider with approved provider adapters.
4. Replace demo financial placeholders with licensed market data.
5. Configure the LLM provider with the prompts in `prompts/`.
6. Configure scheduler for 7:00 AM Asia/Kuala_Lumpur.
7. Configure alert quiet hours and delivery channels.
8. Set `DATA_MODE=live`.
9. Rotate `SESSION_SECRET` and remove demo credentials.
10. Enforce HTTPS, secure cookies, rate limits and audit logging.

## Cost and licensing items to confirm

- News API or publisher feed terms
- Market-data licence, redistribution rights and delay requirements
- LLM provider cost and data-retention policy
- Email/SMS/notification provider cost
- Supabase project region, backup and retention policy
