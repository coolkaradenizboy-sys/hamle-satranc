-- Süreli online maç ve oyuncu puanı. kurulum.sql'den sonra bir kez çalıştırılır.
-- Süreyi sunucu tutar. Sıradaki oyuncunun saati, rakibin hamlesini gördüğü anda işlemeye başlar (en geç 3 saniye sonra),
-- böylece yavaş bağlantı kimsenin süresinden yemez. Saatler iki taraf da ilk hamlesini yapınca çalışır.
-- Puanı da sunucu verir: biten süreli maç "mac" tablosuna düşer, "puan" işlevi hamleleri baştan oynatıp sonucu doğrular.

alter table public.oyuncu add column puan int not null default 800, add column oyun int not null default 0;
alter table public.oda
  add column sure int not null default 0, add column ek int not null default 0,          -- milisaniye; 0 süresiz
  add column kalan_b int not null default 0, add column kalan_s int not null default 0,  -- sıranın başındaki kalan süre
  add column hamle_an timestamptz, add column basla timestamptz,                         -- son hamle, sıradakinin onu gördüğü an
  add column puan_b int, add column puan_s int, add column fark_b int, add column fark_s int;

create table public.mac (
  id bigint generated always as identity primary key,
  kod text not null, no int not null,
  beyaz uuid not null references auth.users(id) on delete cascade,
  siyah uuid not null references auth.users(id) on delete cascade,
  hamleler text[] not null, son jsonb not null,
  olusma timestamptz not null default now()
);
create index mac_oda on public.mac (kod, no);
create index mac_beyaz on public.mac (beyaz);
create index mac_siyah on public.mac (siyah);
alter table public.mac enable row level security;
revoke all on public.mac from public, anon, authenticated;

create or replace function public.ben() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'ad', ad, 'puan', puan, 'oyun', oyun) from public.oyuncu where id = auth.uid();
$$;

-- sıradaki oyuncunun bu hamlede harcadığı süre
create function public.oda_gecen(o public.oda) returns int
language sql stable set search_path = '' as $$
  select case when o.sure = 0 or o.durum <> 'oyun' or cardinality(o.hamleler) < 2 then 0
    else least(2000000000, greatest(0, floor(extract(epoch from (now() - least(coalesce(o.basla, now()), o.hamle_an + interval '3 seconds'))) * 1000)))::int end;
$$;
create or replace function public.oda_json(o public.oda) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('v', 1, 'kurucu', o.kurucu, 'beyaz', coalesce(o.beyaz::text, ''), 'siyah', coalesce(o.siyah::text, ''),
    'adB', o.ad_b, 'adS', o.ad_s, 'avB', o.av_b, 'avS', o.av_s, 'h', to_jsonb(o.hamleler), 'son', o.son, 'teklif', o.teklif,
    'no', o.no, 'durum', o.durum, 'surum', o.surum, 't', floor(extract(epoch from o.acilis) * 1000),
    'sure', o.sure, 'ek', o.ek, 'kb', o.kalan_b, 'ks', o.kalan_s, 'gec', public.oda_gecen(o),
    'pb', o.puan_b, 'ps', o.puan_s, 'fb', o.fark_b, 'fs', o.fark_s);
$$;

drop function public.oda_kur(text, boolean, text);
create function public.oda_kur(p_kod text, p_siyah boolean, p_av text, p_sure int default 0, p_ek int default 0) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.oda; b public.oyuncu; ben uuid := auth.uid();
begin
  select * into b from public.oyuncu where id = ben;
  if b.id is null then raise exception 'giris'; end if;
  if p_sure not in (0, 60000, 180000, 300000, 600000, 900000, 1800000) or p_ek not in (0, 2000, 10000) then raise exception 'sure'; end if;
  if not public.sinir_say('oda:' || ben, 30, 3600) then raise exception 'sinir'; end if;
  delete from public.oda where guncel < now() - interval '14 days' or (kurucu = ben and durum = 'bekliyor');
  insert into public.oda (kod, kurucu, beyaz, siyah, ad_b, ad_s, av_b, av_s, sure, ek, kalan_b, kalan_s, puan_b, puan_s) values (p_kod, ben,
    case when p_siyah then null else ben end, case when p_siyah then ben end,
    case when p_siyah then '' else b.ad end, case when p_siyah then b.ad else '' end,
    case when p_siyah then '' else public.avatar_temiz(p_av) end, case when p_siyah then public.avatar_temiz(p_av) else '' end,
    p_sure, p_ek, p_sure, p_sure, case when p_siyah then null else b.puan end, case when p_siyah then b.puan end)
  on conflict (kod) do nothing returning * into o;
  if o.kod is null then raise exception 'dolu'; end if;
  return public.oda_json(o);
end $$;

create or replace function public.oda_oku(p_kod text, p_surum bigint default 0) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.oda;
begin
  if auth.uid() is null then raise exception 'giris'; end if;
  select * into o from public.oda where kod = p_kod;
  if not found then return null; end if;
  if o.durum = 'bekliyor' and o.kurucu = auth.uid() and o.guncel < now() - interval '40 seconds' then
    update public.oda set guncel = now() where kod = p_kod;  -- bekleyen kişi hâlâ burada
  end if;
  if o.sure > 0 and o.durum = 'oyun' and o.basla is null and cardinality(o.hamleler) >= 2
     and auth.uid() = (case when cardinality(o.hamleler) % 2 = 0 then o.beyaz else o.siyah end) then
    update public.oda set basla = now() where kod = p_kod and surum = o.surum and basla is null;  -- sıradaki oyuncu hamleyi gördü
    select * into o from public.oda where kod = p_kod;
  end if;
  if o.surum = p_surum then return jsonb_build_object('ayni', true); end if;
  return public.oda_json(o);
end $$;

create or replace function public.oda_katil(p_kod text, p_av text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.oda; b public.oyuncu; ben uuid := auth.uid();
begin
  select * into b from public.oyuncu where id = ben;
  if b.id is null then raise exception 'giris'; end if;
  select * into o from public.oda where kod = p_kod for update;
  if not found then raise exception 'yok'; end if;
  if o.durum = 'bekliyor' and o.kurucu <> ben then
    if o.beyaz is null then
      update public.oda set beyaz = ben, ad_b = b.ad, puan_b = b.puan, av_b = public.avatar_temiz(p_av), durum = 'oyun', surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
    else
      update public.oda set siyah = ben, ad_s = b.ad, puan_s = b.puan, av_s = public.avatar_temiz(p_av), durum = 'oyun', surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
    end if;
  end if;
  return public.oda_json(o);
end $$;

create or replace function public.oda_hamle(p_kod text, p_no int, p_sira int, p_hamle text, p_son text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.oda := public.oda_benim(p_kod); n int := cardinality(o.hamleler); c int := n % 2; s jsonb; kal int := 0;
begin
  if o.no = p_no and n = p_sira + 1 and o.hamleler[n] = p_hamle then return public.oda_json(o); end if;  -- aynı istek ikinci kez geldi
  if o.durum <> 'oyun' or o.no <> p_no or n <> p_sira or n >= 800 then raise exception 'sira'; end if;
  if auth.uid() is distinct from (case when c = 0 then o.beyaz else o.siyah end) then raise exception 'sira'; end if;
  if p_hamle !~ '^[a-h][1-8][a-h][1-8][nbrq]?$' then raise exception 'hamle'; end if;
  if p_son = 'mat' then s := jsonb_build_object('s', 'mat', 'k', 1 - c);
  elsif p_son in ('pat', 'yetersiz', 'elli', 'tekrar') then s := jsonb_build_object('s', p_son, 'k', 0.5);
  elsif p_son is not null then raise exception 'hamle'; end if;
  if o.sure > 0 then
    kal := (case when c = 0 then o.kalan_b else o.kalan_s end) - public.oda_gecen(o);
    if kal <= 0 then  -- süre hamleden önce bitmiş, hamle sayılmaz
      update public.oda set son = jsonb_build_object('s', 'sure', 'k', c), durum = 'bitti', teklif = -1, surum = surum + 1, guncel = now(),
        kalan_b = case when c = 0 then 0 else kalan_b end, kalan_s = case when c = 1 then 0 else kalan_s end where kod = p_kod returning * into o;
      return public.oda_json(o);
    end if;
    if n >= 2 then kal := kal + o.ek; end if;
  end if;
  update public.oda set hamleler = hamleler || p_hamle, teklif = -1, son = s, durum = case when s is null then 'oyun' else 'bitti' end,
    kalan_b = case when c = 0 then kal else kalan_b end, kalan_s = case when c = 1 then kal else kalan_s end, hamle_an = now(), basla = null,
    surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
  return public.oda_json(o);
end $$;

create or replace function public.oda_is(p_kod text, p_is text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.oda := public.oda_benim(p_kod); r int := case when auth.uid() = o.siyah then 1 else 0 end; c int := cardinality(o.hamleler) % 2; g int := public.oda_gecen(o);
begin
  if p_is = 'rovans' then
    if o.durum <> 'bitti' then raise exception 'sira'; end if;
    update public.oda set beyaz = o.siyah, siyah = o.beyaz, ad_b = o.ad_s, ad_s = o.ad_b, av_b = o.av_s, av_s = o.av_b, hamleler = '{}',
      kalan_b = o.sure, kalan_s = o.sure, hamle_an = null, basla = null, fark_b = null, fark_s = null,
      puan_b = (select puan from public.oyuncu where id = o.siyah), puan_s = (select puan from public.oyuncu where id = o.beyaz),
      son = null, teklif = -1, no = o.no + 1, durum = 'oyun', surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
    return public.oda_json(o);
  end if;
  if o.durum <> 'oyun' then raise exception 'sira'; end if;
  if p_is = 'ret' or (p_is = 'teklif' and o.teklif = -1) then
    update public.oda set teklif = case when p_is = 'ret' then -1 else r end, surum = surum + 1, guncel = now() where kod = p_kod returning * into o;
    return public.oda_json(o);
  end if;
  if p_is in ('sure', 'sureb') and o.sure > 0 and cardinality(o.hamleler) >= 2 then  -- sureb: süre bitti ama rakibin mat edecek taşı yok
    if (case when c = 0 then o.kalan_b else o.kalan_s end) > g then raise exception 'erken'; end if;
    o.son := jsonb_build_object('s', 'sure', 'k', case when p_is = 'sure' then c else 0.5 end);
  elsif p_is = 'pes' then o.son := jsonb_build_object('s', 'pes', 'k', r);
  elsif p_is = 'anlas' and o.teklif = 1 - r then o.son := '{"s":"anlasma","k":0.5}';
  else raise exception 'sira'; end if;
  update public.oda set son = o.son, durum = 'bitti', teklif = -1, surum = surum + 1, guncel = now(),
    kalan_b = case when c = 0 then greatest(0, kalan_b - g) else kalan_b end, kalan_s = case when c = 1 then greatest(0, kalan_s - g) else kalan_s end
    where kod = p_kod returning * into o;
  return public.oda_json(o);
end $$;

/* ---------- puan ---------- */
create function public.mac_kaydet() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.mac where olusma < now() - interval '7 days';
  insert into public.mac (kod, no, beyaz, siyah, hamleler, son) values (new.kod, new.no, new.beyaz, new.siyah, new.hamleler, new.son);
  return null;
end $$;
create trigger oda_bitti after update on public.oda for each row
  when (old.durum = 'oyun' and new.durum = 'bitti' and new.sure > 0 and cardinality(new.hamleler) >= 2) execute function public.mac_kaydet();

create function public.mac_al(p_kod text, p_no int) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'h', to_jsonb(hamleler), 'son', son) from public.mac where kod = p_kod and no = p_no order by id desc limit 1;
$$;
-- p_k: beyazın aldığı puan (1, 0.5, 0). Aynı maç iki kez işlenmez, işlenen kayıt silinir.
create function public.mac_puanla(p_id bigint, p_k numeric) returns boolean
language plpgsql security definer set search_path = '' as $$
declare m public.mac; b public.oyuncu; s public.oyuncu; bek numeric; fb int; fs int;
begin
  delete from public.mac where id = p_id returning * into m;
  if not found or p_k not in (0, 0.5, 1) then return false; end if;
  perform 1 from public.oyuncu where id in (m.beyaz, m.siyah) order by id for update;
  select * into b from public.oyuncu where id = m.beyaz;
  select * into s from public.oyuncu where id = m.siyah;
  bek := 1 / (1 + power(10::numeric, (s.puan - b.puan) / 400.0));
  fb := greatest(100 - b.puan, round((case when b.oyun < 20 then 40 else 20 end) * (p_k - bek)));
  fs := greatest(100 - s.puan, round((case when s.oyun < 20 then 40 else 20 end) * (bek - p_k)));
  update public.oyuncu set puan = puan + fb, oyun = oyun + 1 where id = b.id;
  update public.oyuncu set puan = puan + fs, oyun = oyun + 1 where id = s.id;
  update public.oda set fark_b = fb, fark_s = fs, puan_b = b.puan, puan_s = s.puan, son = jsonb_set(son, '{k}', to_jsonb(p_k)), surum = surum + 1
    where kod = m.kod and no = m.no and durum = 'bitti' and beyaz = m.beyaz and siyah = m.siyah;
  return true;
end $$;

/* ---------- kim neyi çağırabilir ---------- */
revoke execute on function public.oda_kur(text, boolean, text, int, int), public.oda_gecen(public.oda), public.mac_kaydet(), public.mac_al(text, int), public.mac_puanla(bigint, numeric) from public, anon, authenticated;
grant execute on function public.oda_kur(text, boolean, text, int, int) to authenticated;
grant execute on function public.mac_al(text, int), public.mac_puanla(bigint, numeric) to service_role;
