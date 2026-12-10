begin;
alter table public.postcards add column if not exists event_date date;
alter table public.postcards add column if not exists start_place text;
alter table public.postcards add column if not exists finish_place text;
alter table public.postcards add column if not exists course_edition text;

update public.postcards set event_date='2027-02-21', start_place='Takebishi Stadium Kyoto',
  finish_place='Near Heian-jingu Shrine', course_edition='2027 course' where slug='kyoto';
update public.postcards set event_date='2027-01-17', start_place='Nathan Road, Tsim Sha Tsui',
  finish_place='Victoria Park, Causeway Bay', course_edition='2027 course' where slug='hong-kong';
update public.postcards set event_date='2027-07-04', start_place='Southport, Broadwater Parklands',
  finish_place='Southport, Broadwater Parklands', course_edition='2026 reference course' where slug='gold-coast';
commit;
