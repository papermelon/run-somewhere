begin;
alter table public.moments add column if not exists course_km numeric(6,3) check (course_km between 0 and 42.195);
alter table public.moments add column if not exists place_name text;
alter table public.moments add column if not exists artwork text;

update public.moments m set course_km = v.km, place_name = v.place, artwork = v.art
from (values
  ('kyoto',1,4.2,'Katsura riverbank','kyoto-approach'),
  ('kyoto',2,5.95,'Togetsukyo Bridge viewpoint','kyoto-run'),
  ('kyoto',3,6.55,'Turn inland toward Sagano','kyoto-exit'),
  ('hong-kong',1,32.8,'Kowloon tunnel approach','hong-kong-approach'),
  ('hong-kong',2,34.0,'Beneath Victoria Harbour','hong-kong-interior'),
  ('hong-kong',3,35.2,'Hong Kong Island exit','hong-kong-exit'),
  ('gold-coast',1,6.8,'Main Beach approach','gold-coast-approach'),
  ('gold-coast',2,7.8,'Main Beach oceanfront','gold-coast'),
  ('gold-coast',3,9.0,'Toward Surfers Paradise','gold-coast-exit')
) as v(slug,idx,km,place,art)
where m.postcard_slug=v.slug and m.position=v.idx;

update public.landmarks set meters=17400, title='Miami turnaround',
  guidance='At Riviera Street in Miami, the southern leg turns back toward Southport.'
where postcard_slug='gold-coast' and meters in (14500,17400);
update public.guides set cue='km-17400'
where postcard_slug='gold-coast' and cue='km-14500';
update public.landmarks set artwork='hong-kong-interior'
where postcard_slug='hong-kong' and meters=34000;
notify pgrst, 'reload schema';
commit;
