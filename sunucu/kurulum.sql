-- Hamle Satranç: hesap, ilerleme ve online oda tabloları.
-- Hiçbir tabloya dışarıdan doğrudan erişilmez: satır güvenliği açık ve kural yok.
-- Oyuncular yalnızca aşağıdaki işlevleri çağırabilir, her işlev kim çağırdığına (auth.uid) bakar.

create table public.oyuncu (
  id uuid primary key references auth.users(id) on delete cascade,
  ad text not null check (char_length(ad) between 3 and 16),
  anahtar text not null unique check (anahtar ~ '^[a-z0-9_]{3,16}$'),  -- harfleri sadeleşmiş ad: Çağrı ile cagri aynı sayılır
  ozet text not null,                                                   -- kurtarma kodunun özeti, kodun kendisi tutulmaz
  olusma timestamptz not null default now()
);
create table public.ilerleme (
  id uuid not null references auth.users(id) on delete cascade,
  tur text not null check (tur in ('profil', 'calisma')),
  veri jsonb not null check (jsonb_typeof(veri) = 'object' and octet_length(veri::text) <= 200000),
  guncel timestamptz not null default now(),
  primary key (id, tur)
);
create table public.oda (
  kod text primary key check (kod ~ '^[A-Z0-9]{4}$'),
  kurucu uuid not null references auth.users(id) on delete cascade,
  beyaz uuid references auth.users(id) on delete cascade,
  siyah uuid references auth.users(id) on delete cascade,
  ad_b text not null default '', ad_s text not null default '',
  av_b text not null default '', av_s text not null default '',
  hamleler text[] not null default '{}',
  son jsonb,
  teklif smallint not null default -1,
  no int not null default 0,
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'oyun', 'bitti')),
  surum bigint not null default 1,
  acilis timestamptz not null default now(),
  guncel timestamptz not null default now()
);
create index oda_bekleyen on public.oda (guncel desc) where durum = 'bekliyor';
create index oda_kurucu on public.oda (kurucu);
create index oda_beyaz on public.oda (beyaz);
create index oda_siyah on public.oda (siyah);
create table public.sinir (anahtar text primary key, bas timestamptz not null default now(), n int not null default 1);

alter table public.oyuncu enable row level security;
alter table public.ilerleme enable row level security;
alter table public.oda enable row level security;
alter table public.sinir enable row level security;
revoke all on public.oyuncu, public.ilerleme, public.oda, public.sinir from public, anon, authenticated;

/* ---------- yalnızca sunucu (hesap işlevi) ---------- */
create function public.sinir_say(p_anahtar text, p_azami int, p_saniye int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  delete from public.sinir where bas < now() - interval '1 day';
  insert into public.sinir as s (anahtar) values (p_anahtar)
  on conflict (anahtar) do update set
    n = case when s.bas < now() - make_interval(secs => p_saniye) then 1 else s.n + 1 end,
    bas = case when s.bas < now() - make_interval(secs => p_saniye) then now() else s.bas end
  returning n into v;
  return v <= p_azami;
end $$;
create function public.oyuncu_ekle(p_id uuid, p_ad text, p_anahtar text, p_ozet text) returns void
language sql security definer set search_path = '' as $$
  insert into public.oyuncu (id, ad, anahtar, ozet) values (p_id, p_ad, p_anahtar, p_ozet);
$$;
create function public.oyuncu_bul(p_anahtar text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'ozet', ozet) from public.oyuncu where anahtar = p_anahtar;
$$;
create function public.oyuncu_ozet(p_id uuid, p_ozet text) returns void
language sql security definer set search_path = '' as $$
  update public.oyuncu set ozet = p_ozet where id = p_id;
$$;

/* ---------- oyuncunun kendi hesabı ---------- */
create function public.ben() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'ad', ad) from public.oyuncu where id = auth.uid();
$$;
create function public.ilerleme_oku(p_tur text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select veri from public.ilerleme where id = auth.uid() and tur = p_tur;
$$;
create function public.ilerleme_yaz(p_tur text, p_veri jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'giris'; end if;
  insert into public.ilerleme (id, tur, veri) values (auth.uid(), p_tur, p_veri)
  on conflict (id, tur) do update set veri = excluded.veri, guncel = now();
end $$;
create function public.hesap_sil() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'giris'; end if;
  delete from auth.users where id = auth.uid();
end $$;

/* ---------- online oda ---------- */
create function public.oda_json(o public.oda) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('v', 1, 'kurucu', o.kurucu, 'beyaz', coalesce(o.beyaz::text, ''), 'siyah', coalesce(o.siyah::text, ''),
    'adB', o.ad_b, 'adS', o.ad_s, 'avB', o.av_b, 'avS', o.av_s, 'h', to_jsonb(o.hamleler), 'son', o.son, 'teklif', o.teklif,
    'no', o.no, 'durum', o.durum, 'surum', o.surum, 't', floor(extract(epoch from o.acilis) * 1000));
$$;
create function public.avatar_temiz(p text) returns text
language sql immutable set search_path = '' as $$
  select case when p ~ '^[a-z]{2,12}\.[1-6]\.[0-7]$' then p else '' end;
$$;
-- odayı kilitleyip getirir; çağıran oyuncu değilse hata verir
create function public.oda_benim(p_kod text) returns public.oda
language plpgsql security definer set search_path = '' as $$
declare o public.oda;
begin
  select * into o from public.oda where kod = p_kod for update;
  if not found then raise exception 'yok'; end if;
  if auth.uid() is null or auth.uid() not in (coalesce(o.beyaz, o.kurucu), coalesce(o.siyah, o.kurucu)) then raise exception 'izin'; end if;
  return o;
end $$;

create function public.oda_kur(p_kod text, p_siyah boolean, p_av text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.oda; v_ad text; ben uuid := auth.uid();
begin
  select ad into v_ad from public.oyuncu where id = ben;
  if v_ad is null then raise exception 'giris'; end if;
  if not public.sinir_say('oda:' || ben, 30, 3600) then raise exception 'sinir'; end if;
  delete from public.oda where guncel < now() - interval '14 days' or (kurucu = ben and durum = 'bekliyor');
  insert into public.oda (kod, kurucu, beyaz, siyah, ad_b, ad_s, av_b, av_s) values (p_kod, ben,
    case when p_siyah then null else ben end, case when p_siyah then ben end,
    case when p_siyah then '' else v_ad end, case when p_siyah then v_ad else '' end,
    case when p_siyah then '' else public.avatar_temiz(p_av) end, case when p_siyah then public.avatar_temiz(p_av) else '' end)
  on conflict (kod) do nothing returning * into o;
  if o.kod is null then raise exception 'dolu'; end if;
  return public.oda_json(o);
end $$;
create function public.oda_oku(p_kod text, p_surum bigint default 0) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.oda;
begin
  if auth.uid() is null then raise exception 'giris'; end if;
  select * into o from public.oda where kod = p_kod;
  if not found then return null; end if;
  if o.durum = 'bekliyor' and o.kurucu = auth.uid() and o.guncel < now() - interval '40 seconds' then
    update public.oda set guncel = now() where kod = p_kod;  -- bekleyen kişi hâlâ burada
  end if;
  if o.surum = p_surum then return jsonb_build_object('ayni', true); end if;
  return public.oda_json(o);
end $$;
create function public.oda_listesi() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x.j), '[]'::jsonb) from (
    select public.oda_json(o) || jsonb_build_object('kod', o.kod) as j from public.oda o
    where auth.uid() is not null and o.durum = 'bekliyor' and o.kurucu <> auth.uid() and o.guncel > now() - interval '3 minutes'
    order by o.acilis desc limit 20) x;
$$;
create function public.oda_katil(p_kod text, p_av text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.oda; v_ad text; ben uuid := auth.uid();
begin
  select ad into v_ad from public.oyuncu where id = ben;
  if v_ad is null then raise exception 'giris'; end if;
  select * into o from public.oda where kod = p_kod for update;
  if not found then raise exception 'yok'; end if;
  if o.durum = 'bekliyor' and o.kurucu <> ben then
    if o.beyaz is null then
      update public.oda set beyaz = ben, ad_b = v_ad, av_b = public.avatar_temiz(p_av), durum = 'oyun', surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
    else
      update public.oda set siyah = ben, ad_s = v_ad, av_s = public.avatar_temiz(p_av), durum = 'oyun', surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
    end if;
  end if;
  return public.oda_json(o);
end $$;
create function public.oda_hamle(p_kod text, p_no int, p_sira int, p_hamle text, p_son text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.oda := public.oda_benim(p_kod); n int := cardinality(o.hamleler); s jsonb;
begin
  if o.no = p_no and n = p_sira + 1 and o.hamleler[n] = p_hamle then return public.oda_json(o); end if;  -- aynı istek ikinci kez geldi
  if o.durum <> 'oyun' or o.no <> p_no or n <> p_sira or n >= 800 then raise exception 'sira'; end if;
  if auth.uid() is distinct from (case when n % 2 = 0 then o.beyaz else o.siyah end) then raise exception 'sira'; end if;
  if p_hamle !~ '^[a-h][1-8][a-h][1-8][nbrq]?$' then raise exception 'hamle'; end if;
  if p_son = 'mat' then s := jsonb_build_object('s', 'mat', 'k', 1 - n % 2);
  elsif p_son in ('pat', 'yetersiz', 'elli', 'tekrar') then s := jsonb_build_object('s', p_son, 'k', 0.5);
  elsif p_son is not null then raise exception 'hamle'; end if;
  update public.oda set hamleler = hamleler || p_hamle, teklif = -1, son = s, durum = case when s is null then 'oyun' else 'bitti' end,
    surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
  return public.oda_json(o);
end $$;
create function public.oda_is(p_kod text, p_is text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.oda := public.oda_benim(p_kod); r int := case when auth.uid() = o.siyah then 1 else 0 end;
begin
  if p_is = 'rovans' then
    if o.durum <> 'bitti' then raise exception 'sira'; end if;
    update public.oda set beyaz = o.siyah, siyah = o.beyaz, ad_b = o.ad_s, ad_s = o.ad_b, av_b = o.av_s, av_s = o.av_b, hamleler = '{}',
      son = null, teklif = -1, no = o.no + 1, durum = 'oyun', surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
    return public.oda_json(o);
  end if;
  if o.durum <> 'oyun' then raise exception 'sira'; end if;
  if p_is = 'pes' then
    update public.oda set son = jsonb_build_object('s', 'pes', 'k', r), durum = 'bitti', teklif = -1, surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
  elsif p_is = 'teklif' and o.teklif = -1 then
    update public.oda set teklif = r, surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
  elsif p_is = 'ret' then
    update public.oda set teklif = -1, surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
  elsif p_is = 'anlas' and o.teklif = 1 - r then
    update public.oda set son = '{"s":"anlasma","k":0.5}', durum = 'bitti', teklif = -1, surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
  else raise exception 'sira'; end if;
  return public.oda_json(o);
end $$;
create function public.oda_sil(p_kod text) returns void
language sql security definer set search_path = '' as $$
  delete from public.oda where kod = p_kod and kurucu = auth.uid() and durum = 'bekliyor';
$$;

/* ---------- kim neyi çağırabilir ---------- */
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.sinir_say(text, int, int), public.oyuncu_ekle(uuid, text, text, text), public.oyuncu_bul(text), public.oyuncu_ozet(uuid, text) to service_role;
grant execute on function public.ben(), public.ilerleme_oku(text), public.ilerleme_yaz(text, jsonb), public.hesap_sil(), public.oda_kur(text, boolean, text),
  public.oda_oku(text, bigint), public.oda_listesi(), public.oda_katil(text, text), public.oda_hamle(text, int, int, text, text), public.oda_is(text, text), public.oda_sil(text) to authenticated;
