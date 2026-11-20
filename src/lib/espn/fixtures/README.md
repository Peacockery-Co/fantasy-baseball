# ESPN test fixtures

These JSON files are **test fixtures**, not live league exports and not responses to commit from a real account.

They follow the shape of ESPN's unofficial read API (`https://lm-api-reads.fantasy.espn.com/apis/v3/games/flb/...`) as observed for views `mSettings`, `mTeam`, `mRoster`, `mStandings`, and `mMatchupScore`. Player names, owner ids, and stat lines inside them are synthetic. Each file has a `_fixture` field saying the same thing.
