-- NEBULA Online Quiz System
-- Safe to run in a shared Supabase project: creates only nebula-specific tables.
-- Does not drop, truncate, or modify existing application tables.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null default 'General',
  difficulty text not null default 'Beginner',
  duration integer not null default 10 check (duration between 1 and 180),
  is_active boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  question_text text not null,
  marks integer not null default 1 check (marks > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  option_text text not null,
  is_correct boolean not null default false,
  sort_order integer not null default 0
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  status text not null default 'in_progress' check (status in ('in_progress','submitted','timed_out')),
  score numeric(8,2) not null default 0,
  total_marks numeric(8,2) not null default 0,
  percentage numeric(5,2) not null default 0,
  duration_seconds integer not null default 0
);

create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.quiz_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_option_id uuid references public.options(id) on delete set null,
  is_correct boolean not null default false,
  unique(attempt_id, question_id)
);

create index if not exists idx_nebula_questions_quiz on public.questions(quiz_id, sort_order);
create index if not exists idx_nebula_options_question on public.options(question_id, sort_order);
create index if not exists idx_nebula_attempts_user on public.quiz_attempts(user_id, submitted_at desc);
create index if not exists idx_nebula_attempts_quiz on public.quiz_attempts(quiz_id);

alter table public.profiles enable row level security;
alter table public.quizzes enable row level security;
alter table public.questions enable row level security;
alter table public.options enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.answers enable row level security;

-- Role helper reads the signed-in user's own profile.
create or replace function public.nebula_is_admin()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

drop policy if exists "nebula profile read own or admin" on public.profiles;
create policy "nebula profile read own or admin" on public.profiles
for select to authenticated using (id = auth.uid() or public.nebula_is_admin());

drop policy if exists "nebula profile insert self" on public.profiles;
create policy "nebula profile insert self" on public.profiles
for insert to authenticated with check (id = auth.uid() and role = 'student');

drop policy if exists "nebula profile update self" on public.profiles;
create policy "nebula profile update self" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role = 'student');

drop policy if exists "nebula quizzes read active or admin" on public.quizzes;
create policy "nebula quizzes read active or admin" on public.quizzes
for select to authenticated using (is_active = true or public.nebula_is_admin());

drop policy if exists "nebula quizzes admin insert" on public.quizzes;
create policy "nebula quizzes admin insert" on public.quizzes
for insert to authenticated with check (public.nebula_is_admin());

drop policy if exists "nebula quizzes admin update" on public.quizzes;
create policy "nebula quizzes admin update" on public.quizzes
for update to authenticated using (public.nebula_is_admin()) with check (public.nebula_is_admin());

drop policy if exists "nebula quizzes admin delete" on public.quizzes;
create policy "nebula quizzes admin delete" on public.quizzes
for delete to authenticated using (public.nebula_is_admin());

drop policy if exists "nebula questions read active or admin" on public.questions;
create policy "nebula questions read active or admin" on public.questions
for select to authenticated using (
  public.nebula_is_admin() or exists(select 1 from public.quizzes q where q.id=quiz_id and q.is_active=true)
);

drop policy if exists "nebula questions admin all" on public.questions;
create policy "nebula questions admin all" on public.questions
for all to authenticated using (public.nebula_is_admin()) with check (public.nebula_is_admin());

drop policy if exists "nebula options read active or admin" on public.options;
create policy "nebula options read active or admin" on public.options
for select to authenticated using (
  public.nebula_is_admin() or exists(
    select 1 from public.questions qu join public.quizzes q on q.id=qu.quiz_id
    where qu.id=question_id and q.is_active=true
  )
);

drop policy if exists "nebula options admin all" on public.options;
create policy "nebula options admin all" on public.options
for all to authenticated using (public.nebula_is_admin()) with check (public.nebula_is_admin());

drop policy if exists "nebula attempts read own or admin" on public.quiz_attempts;
create policy "nebula attempts read own or admin" on public.quiz_attempts
for select to authenticated using (user_id=auth.uid() or public.nebula_is_admin());

drop policy if exists "nebula attempts insert own" on public.quiz_attempts;
create policy "nebula attempts insert own" on public.quiz_attempts
for insert to authenticated with check (user_id=auth.uid());

drop policy if exists "nebula attempts update own or admin" on public.quiz_attempts;
create policy "nebula attempts update own or admin" on public.quiz_attempts
for update to authenticated using (user_id=auth.uid() or public.nebula_is_admin())
with check (user_id=auth.uid() or public.nebula_is_admin());

drop policy if exists "nebula answers read own or admin" on public.answers;
create policy "nebula answers read own or admin" on public.answers
for select to authenticated using (
  public.nebula_is_admin() or exists(select 1 from public.quiz_attempts a where a.id=attempt_id and a.user_id=auth.uid())
);

drop policy if exists "nebula answers insert own attempt" on public.answers;
create policy "nebula answers insert own attempt" on public.answers
for insert to authenticated with check (
  exists(select 1 from public.quiz_attempts a where a.id=attempt_id and a.user_id=auth.uid())
);

-- Automatically create a student profile for every new Auth user.
create or replace function public.nebula_handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id, full_name, role)
  values(new.id, coalesce(new.raw_user_meta_data->>'full_name',''), 'student')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists nebula_on_auth_user_created on auth.users;
create trigger nebula_on_auth_user_created
after insert on auth.users
for each row execute procedure public.nebula_handle_new_user();

-- After creating your own account, promote that profile manually in SQL Editor:
-- update public.profiles set role='admin' where id=(select id from auth.users where email='YOUR_ADMIN_EMAIL');
-- Never expose a service-role key in frontend code.
