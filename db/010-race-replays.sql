begin;
update public.postcards as p
set course_geometry = p.course_geometry || jsonb_build_object('replay', video.url)
from (values
  ('singapore', 'https://www.youtube.com/watch?v=myZ3jQZATRo'),
  ('seoul', 'https://www.youtube.com/watch?v=OpkE6huOQ7k')
) as video(slug,url)
where p.slug = video.slug;
commit;
