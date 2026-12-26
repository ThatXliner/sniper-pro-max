-- Every "Match ended" event Umami (v3.4, Postgres) has kept for the game, as one JSON array shaped like a match record.
-- Older events only have map, mode, bots, gun, character, seconds, kills, assists, deaths and streak; the importer fills the rest with null.
--   psql -At -d umami -f tools/backfill-stats.sql > matches.json
--   bun tools/backfill-stats.ts matches.json data/stats.db
SELECT COALESCE(jsonb_agg(x.m ORDER BY x.at), '[]'::jsonb)
FROM (
  SELECT
    jsonb_build_object('id', e.event_id, 'player', e.session_id, 'at', (extract(epoch FROM e.created_at) * 1000)::bigint)
      || COALESCE(jsonb_object_agg(d.data_key, CASE WHEN d.data_type = 2 THEN to_jsonb(d.number_value) ELSE to_jsonb(d.string_value) END) FILTER (WHERE d.data_key IS NOT NULL), '{}'::jsonb) AS m,
    e.created_at AS at
  FROM website_event e
  LEFT JOIN event_data d ON d.website_event_id = e.event_id
  WHERE e.website_id = '05e0bba3-4ab8-418e-ab04-a33dfbbbb817' AND e.event_name = 'Match ended'
  GROUP BY e.event_id, e.session_id, e.created_at
) x(m, at);
