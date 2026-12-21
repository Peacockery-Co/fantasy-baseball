// The only sites that may talk to this extension. Keep in sync with
// "externally_connectable" in manifest.json.
export const ALLOWED_ORIGINS = ['https://fbanon.com', 'https://www.fbanon.com'];

// The only ESPN leagues it may read. Trades are sent only where `trading` is true.
// Turn it on for the FBA league once a baseball trade has been tested.
export const LEAGUES = [
  { game: 'fba', season: 2027, leagueId: 609447951, trading: true }, // Extension Test League
  { game: 'flb', season: 2026, leagueId: 18245, trading: false }, // Fantasy Baseballers Anonymous
];

export const CONFIRM_TIMEOUT_MS = 2 * 60 * 1000;
