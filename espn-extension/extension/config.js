// The only sites that may talk to this extension. Keep in sync with
// "externally_connectable" in manifest.json.
export const ALLOWED_ORIGINS = ['https://fbanon.com', 'https://www.fbanon.com'];

// The only ESPN leagues it may act on. Add the real FBA league here once a
// baseball trade has been tested: { game: 'flb', season: 2027, leagueId: 123456 }
export const LEAGUES = [
  { game: 'fba', season: 2027, leagueId: 609447951 }, // Extension Test League
];

export const CONFIRM_TIMEOUT_MS = 2 * 60 * 1000;
