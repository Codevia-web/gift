-- ============================================================
-- إعداد قاعدة بيانات الهدايا (متعددة اليوزرز) - شغّله مرة واحدة
-- Supabase → SQL Editor → New query → الصق → Run
-- مابيلمسش أي جدول موجود (زي love_gifts)
-- ============================================================

-- 1) جدول الهدايا: كل صف = يوزر واحد (اسمه هو آخر اللينك)
create table if not exists public.gifts (
  slug       text primary key check (slug ~ '^[a-z0-9][a-z0-9_-]{1,38}$'),
  owner_id   uuid references auth.users(id) on delete set null,
  config     jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.gifts enable row level security;

-- أي حد يقرا الهدية (اللينك هو المفتاح)
drop policy if exists "gifts_read" on public.gifts;
create policy "gifts_read" on public.gifts for select to anon, authenticated using (true);

-- صاحب الهدية بس هو اللي يعدّل هديته
drop policy if exists "gifts_update_own" on public.gifts;
create policy "gifts_update_own" on public.gifts for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- صلاحيات الأعمدة: الزائر يقرا slug/config بس، والصاحب يعدّل config بس
revoke all on public.gifts from anon, authenticated;
grant select (slug, config, updated_at) on public.gifts to anon;
grant select on public.gifts to authenticated;
grant update (config) on public.gifts to authenticated;

create or replace function public.gifts_touch() returns trigger language plpgsql
set search_path = public as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists gifts_touch on public.gifts;
create trigger gifts_touch before update on public.gifts for each row execute function public.gifts_touch();

-- 2) مخزن الصور والأصوات (عام للقراءة، والرفع لصاحب الهدية بس جوه فولدر باسمه)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gift-media', 'gift-media', true, 26214400, array['image/*', 'audio/*'])
on conflict (id) do nothing;

drop policy if exists "gift_media_insert" on storage.objects;
create policy "gift_media_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'gift-media'
    and (storage.foldername(name))[1] in (select slug from public.gifts where owner_id = (select auth.uid())));

drop policy if exists "gift_media_delete" on storage.objects;
create policy "gift_media_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'gift-media'
    and (storage.foldername(name))[1] in (select slug from public.gifts where owner_id = (select auth.uid())));

-- ============================================================
-- إضافة يوزر جديد (كل ما تبيع هدية):
--  أ) Authentication → Users → Add user → Create new user
--       Email    = اسم-الهدية@gift.codevia.app     (مثال: sara-7k2f@gift.codevia.app)
--       Password = الباسورد اللي هتديه للعميل
--       علّم على Auto Confirm User
--  ب) شغّل السطر ده (غيّر الاسم):
--       insert into public.gifts (slug, owner_id)
--       select 'sara-7k2f', id from auth.users where email = 'sara-7k2f@gift.codevia.app';
--  اللينك بيبقى: https://codevia-web.github.io/gift/?u=sara-7k2f
--
-- مهم: Authentication → Sign In / Providers → اقفل "Allow new users to sign up"
-- ============================================================
