-- Zhi Daily Intelligence initial PostgreSQL/Supabase schema.
-- Enable pgcrypto for gen_random_uuid() on Supabase.
create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text not null,
  role text not null default 'user',
  password_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  country text not null default 'Malaysia',
  timezone text not null default 'Asia/Kuala_Lumpur',
  role_title text,
  companies text[] not null default '{}',
  industries text[] not null default '{}',
  interests text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists source_categories (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  priority integer not null default 50,
  created_at timestamptz not null default now()
);

create table if not exists sources (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references source_categories(id),
  name text not null,
  url text not null,
  feed_url text,
  type text not null check (type in ('official', 'media', 'provider', 'demo')),
  country text,
  language text not null default 'en',
  authority_score integer not null default 70 check (authority_score between 0 and 100),
  enabled boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists raw_articles (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references sources(id),
  provider_article_id text,
  title text not null,
  url text not null,
  summary text,
  body_excerpt text,
  author text,
  published_at timestamptz,
  retrieved_at timestamptz not null default now(),
  language text default 'en',
  is_demo boolean not null default false,
  metadata jsonb not null default '{}',
  unique(source_id, url)
);

create table if not exists news_events (
  id uuid primary key default gen_random_uuid(),
  headline text not null,
  category text not null,
  region text not null,
  location text,
  published_at timestamptz,
  event_at timestamptz,
  confidence text not null check (confidence in ('High', 'Medium', 'Developing')),
  status text not null default 'Verified',
  urgency text not null check (urgency in ('Act Now', 'Watch Closely', 'For Awareness')),
  risk_level text not null check (risk_level in ('Critical', 'High', 'Medium', 'Low')),
  relevance_score numeric(5,2) not null default 0,
  sentiment text,
  summary text,
  facts jsonb not null default '[]',
  tags text[] not null default '{}',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists event_sources (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references news_events(id) on delete cascade,
  article_id uuid references raw_articles(id) on delete set null,
  source_id uuid references sources(id) on delete set null,
  source_url text not null,
  publication_time timestamptz,
  claim_role text not null default 'secondary',
  confidence_notes text,
  created_at timestamptz not null default now()
);

create table if not exists ai_analysis (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references news_events(id) on delete cascade,
  model text,
  generated_at timestamptz not null default now(),
  facts text,
  what_happened text,
  why_it_happened text,
  why_now text,
  immediate_impact text,
  second_order_effect text,
  malaysia_impact text,
  kerwin_impact text,
  opportunity text,
  risk text,
  recommended_action text,
  guardrail_notes jsonb not null default '[]',
  audit jsonb not null default '{}'
);

create table if not exists daily_briefings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  briefing_date date not null,
  language text not null default 'en',
  level text not null check (level in ('essential', 'standard', 'comprehensive')),
  title text not null,
  verified_date text not null,
  current_malaysia_time text not null,
  last_updated timestamptz not null,
  overall_business_sentiment text,
  overall_risk_level text,
  sections jsonb not null default '{}',
  translations jsonb not null default '{}',
  data_mode text not null default 'demo',
  created_at timestamptz not null default now()
);

create table if not exists briefing_items (
  id uuid primary key default gen_random_uuid(),
  briefing_id uuid not null references daily_briefings(id) on delete cascade,
  event_id uuid not null references news_events(id) on delete cascade,
  rank integer not null,
  category text,
  urgency text
);

create table if not exists watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  topic text not null,
  priority text not null default 'standard',
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  event_id uuid not null references news_events(id) on delete cascade,
  note text,
  created_at timestamptz not null default now(),
  unique(user_id, event_id)
);

create table if not exists alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  event_id uuid references news_events(id) on delete cascade,
  level text not null check (level in ('Critical', 'High', 'Medium', 'Low')),
  title text not null,
  what_happened text,
  why_received text,
  potential_effect text,
  recommended_response text,
  source text,
  confidence text,
  quiet_hours_held boolean not null default false,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  email_enabled boolean not null default false,
  in_app_enabled boolean not null default true,
  levels text[] not null default array['Critical', 'High', 'Medium'],
  quiet_hours_start text not null default '22:00',
  quiet_hours_end text not null default '07:00',
  timezone text not null default 'Asia/Kuala_Lumpur',
  updated_at timestamptz not null default now()
);

create table if not exists financial_market_data (
  id uuid primary key default gen_random_uuid(),
  symbol text not null,
  value text not null,
  change text,
  asset_class text,
  source text,
  market_timestamp timestamptz,
  delayed boolean not null default true,
  is_demo boolean not null default false,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists economic_calendar (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  region text,
  event_date date not null,
  urgency text,
  source text,
  is_demo boolean not null default false,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists processing_logs (
  id uuid primary key default gen_random_uuid(),
  status text not null,
  provider text,
  message text not null,
  context jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists source_reliability_records (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references sources(id) on delete cascade,
  event_id uuid references news_events(id) on delete set null,
  reliability_score numeric(5,2),
  issue_type text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_raw_articles_published_at on raw_articles(published_at desc);
create index if not exists idx_news_events_relevance on news_events(relevance_score desc, published_at desc);
create index if not exists idx_news_events_category_region on news_events(category, region);
create index if not exists idx_daily_briefings_date on daily_briefings(briefing_date desc, level, language);
create index if not exists idx_alerts_user_read on alerts(user_id, read, created_at desc);
create index if not exists idx_watchlists_user_enabled on watchlists(user_id, enabled);
