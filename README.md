# Run Somewhere

Try a short stretch of an overseas marathon before deciding whether to make the trip. Built for Singapore Builder Day on 10 December 2026.

The first postcard follows Kyoto’s Katsura River toward the view of Togetsukyo Bridge. Course facts come from the [organizer’s 2027 course guide](https://kyoto-marathon.com/en/info/course/). The course line is schematic.

## Provenance

The idea of previewing an overseas course came from runby.design. This repository began with an empty Git history. The schema, three Kyoto moments, interface and deployment are new work for Builder Day.

## Database

Run `db/001-kyoto.sql` in the dedicated project’s SQL Editor. The migration seeds one postcard and three ordered moments in one transaction. Row-level security and SELECT-only grants permit public reading. Dashboard administrators maintain the content.
