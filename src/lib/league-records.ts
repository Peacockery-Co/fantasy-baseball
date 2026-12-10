export const LEAGUE_RECORD_SOURCE = {
  name: "Fantasy Baseballers Anonymous",
  url: "https://fantasybaseballersanonymous.weebly.com/league-records.html",
} as const;

export type LeagueRecord = {
  id: string;
  category: string;
  mark: string;
  season: number;
  when?: string;
  team: string;
  manager: string;
  player?: string;
  line?: string;
};

export type LeagueRecordSection = {
  id: string;
  title: string;
  records: LeagueRecord[];
  notes: string[];
};

const singleSeasonNote =
  "Only records from the 12-team expansion forward are included.";

export const leagueRecordSections: LeagueRecordSection[] = [
  {
    id: "single-season-matchup",
    title: "Single-season matchup records",
    notes: [],
    records: [
      {
        id: "most-wins",
        category: "Highest matchup win total",
        mark: "171 wins",
        season: 2019,
        team: "Colome Badd",
        manager: "Michael Cook",
      },
      {
        id: "most-losses",
        category: "Highest matchup loss total",
        mark: "159 losses",
        season: 2023,
        team: "Open Urias",
        manager: "Trevor Ferguson",
      },
      {
        id: "highest-win-pct",
        category: "Highest win percentage",
        mark: "73.3%",
        season: 2019,
        team: "Colome Badd",
        manager: "Michael Cook",
      },
      {
        id: "lowest-win-pct",
        category: "Lowest win percentage",
        mark: "31.6%",
        season: 2022,
        team: "Open Urias",
        manager: "Trevor Ferguson",
      },
      {
        id: "win-streak",
        category: "Longest matchup win streak",
        mark: "10 weeks",
        season: 2019,
        when: "Weeks 6–15",
        team: "Colome Badd",
        manager: "Michael Cook",
      },
    ],
  },
  {
    id: "single-season-hitting",
    title: "Single-season hitting",
    notes: [],
    records: [
      {
        id: "season-runs",
        category: "Most runs",
        mark: "1,227",
        season: 2019,
        team: "Colome Badd",
        manager: "Michael Cook",
      },
      {
        id: "season-hrs",
        category: "Most home runs",
        mark: "429",
        season: 2019,
        team: "Colome Badd",
        manager: "Michael Cook",
      },
      {
        id: "season-rbi",
        category: "Most RBIs",
        mark: "1,261",
        season: 2019,
        team: "Colome Badd",
        manager: "Michael Cook",
      },
      {
        id: "season-sb",
        category: "Most stolen bases",
        mark: "233",
        season: 2026,
        team: "Pete Crow-Armstrong Ferguson",
        manager: "Trevor Ferguson",
      },
      {
        id: "season-obp",
        category: "Highest on-base percentage",
        mark: ".3589",
        season: 2019,
        team: "Big League Choo",
        manager: "Richard Reding",
      },
      {
        id: "season-slg",
        category: "Highest slugging percentage",
        mark: ".5126",
        season: 2019,
        team: "Colome Badd",
        manager: "Michael Cook",
      },
    ],
  },
  {
    id: "single-season-pitching",
    title: "Single-season pitching",
    notes: [singleSeasonNote],
    records: [
      {
        id: "season-ks",
        category: "Most strikeouts",
        mark: "2,108",
        season: 2019,
        team: "Kathy's Pujols A Winker",
        manager: "Aaron Kasten",
      },
      {
        id: "season-qs",
        category: "Most quality starts",
        mark: "201",
        season: 2015,
        team: "Hate Us Cause Yeonis",
        manager: "Brian Kelley",
      },
      {
        id: "season-pitcher-wins",
        category: "Most wins",
        mark: "142",
        season: 2015,
        team: "Hate Us Cause Yeonis",
        manager: "Brian Kelley",
      },
      {
        id: "season-saves",
        category: "Most saves",
        mark: "169",
        season: 2017,
        team: "Cashner Ousside Howboudat",
        manager: "James Sanders",
      },
      {
        id: "season-era",
        category: "Lowest ERA",
        mark: "3.286",
        season: 2015,
        team: "Hate Us Cause Yeonis",
        manager: "Brain Kelley",
      },
      {
        id: "season-whip",
        category: "Lowest WHIP",
        mark: "1.127",
        season: 2025,
        team: "Pop That Kikuchi",
        manager: "Chris Douglas",
      },
    ],
  },
  {
    id: "player-rater",
    title: "Single-season player rater",
    notes: [],
    records: [
      {
        id: "rater-hitter",
        category: "Hitter",
        mark: "28.87",
        season: 2022,
        player: "Aaron Judge",
        line: "133 R, 62 HRs, 131 RBI, 16 SB, .425 OBP, .686 SLG",
        team: "Colome Badd",
        manager: "Michael Cook",
      },
      {
        id: "rater-pitcher",
        category: "Pitcher",
        mark: "20.73",
        season: 2019,
        player: "Justin Verlander",
        line: "223 IP, 300 K, 26 QS, 21 W, 2.62 ERA, 0.80 WHIP",
        team: "Colome Badd",
        manager: "Michael Cook",
      },
    ],
  },
  {
    id: "weekly",
    title: "Weekly matchup records",
    notes: [
      "Opening week, the All-Star break, and two-week playoff matchups are excluded.",
      "Only stats from the 2015 season (the 12-team expansion) forward are included.",
    ],
    records: [
      {
        id: "week-runs",
        category: "Most runs",
        mark: "72",
        season: 2019,
        when: "Week 11",
        team: "#PuigYourFriend",
        manager: "James Sanders",
      },
      {
        id: "week-hrs",
        category: "Most home runs",
        mark: "30",
        season: 2016,
        when: "Week 15",
        team: "No Profarlactic For My Dickey",
        manager: "Aaron Kasten",
      },
      {
        id: "week-rbi",
        category: "Most RBIs",
        mark: "79",
        season: 2016,
        when: "Week 9",
        team: "No Profarlactic For My Dickey",
        manager: "Aaron Kasten",
      },
      {
        id: "week-sb",
        category: "Most stolen bases",
        mark: "18",
        season: 2016,
        when: "Week 15",
        team: "Degrominating Your Face Hole",
        manager: "Brian Kelley",
      },
      {
        id: "week-obp",
        category: "Highest on-base percentage",
        mark: ".4249",
        season: 2017,
        when: "Week 11",
        team: "I'm Really Bad At This Thing",
        manager: "Trevor Ferguson",
      },
      {
        id: "week-slg",
        category: "Highest slugging percentage",
        mark: ".6870",
        season: 2019,
        when: "Week 11",
        team: "#PuigYourFriend",
        manager: "James Sanders",
      },
      {
        id: "week-ks",
        category: "Most strikeouts",
        mark: "114",
        season: 2023,
        when: "Week 17",
        team: "Colome Badd",
        manager: "Michael Cook",
      },
      {
        id: "week-qs",
        category: "Most quality starts",
        mark: "12",
        season: 2015,
        when: "Week 10",
        team: "Hate Us Cause Yoenis",
        manager: "Brian Kelley",
      },
      {
        id: "week-wins-8",
        category: "Most wins (tie)",
        mark: "11",
        season: 2017,
        when: "Week 8",
        team: "Beni and the Jedd",
        manager: "Bill Rawlings",
      },
      {
        id: "week-wins-13",
        category: "Most wins (tie)",
        mark: "11",
        season: 2017,
        when: "Week 13",
        team: "Cashner Ousside Howboudat",
        manager: "James Sanders",
      },
      {
        id: "week-wins-16",
        category: "Most wins (tie)",
        mark: "11",
        season: 2017,
        when: "Week 16",
        team: "Capitalist Puigs",
        manager: "Michael Cook",
      },
      {
        id: "week-saves-17",
        category: "Most saves (tie)",
        mark: "12",
        season: 2017,
        when: "Weeks 17, 20",
        team: "Cashner Ousside Howboutdat",
        manager: "James Sanders",
      },
      {
        id: "week-saves-13",
        category: "Most saves (tie)",
        mark: "12",
        season: 2018,
        when: "Week 13",
        team: "Snorting LoCain at a Gleyber",
        manager: "John Hammond",
      },
      {
        id: "week-era",
        category: "Lowest ERA",
        mark: "1.08",
        season: 2018,
        when: "Week 20",
        team: "Colome Badd",
        manager: "Michael Cook",
      },
      {
        id: "week-whip",
        category: "Lowest WHIP",
        mark: "0.754",
        season: 2025,
        when: "Week 2",
        team: "Pop that Kikuchi",
        manager: "Chris Douglas",
      },
    ],
  },
];
