# OpenFootball public data mirror

This folder is a small, versioned mirror of OpenFootball's public JSON fixtures and results for the current season directories configured in the updater.

- Upstream: https://github.com/openfootball/football.json
- License: CC0 1.0 Universal
- License text: https://github.com/openfootball/football.json/blob/master/LICENSE.md
- Scope: schedules and results only
- Update: scheduled GitHub Actions workflow once daily, with a manual workflow trigger
- No local PC, database server or paid API is required

The source repository says its latest-season JSON datasets are regenerated daily from Football.TXT. The upstream text datasets are not all automatically updated daily, so this mirror checks for upstream changes daily but does not invent or promise new results when the upstream has not changed.

## Public data manifest

After the first successful sync, manifest.json lists every mirrored file, source blob SHA, SHA-256, byte size and match count.

## Important limitations

This is not a live-score feed. It does not contain event data, xG, lineups, player statistics, injuries, odds or tactical observations. Dates and scores are served as published by the upstream dataset.

Files are kept as source JSON without silently changing club names, scores or match dates.
