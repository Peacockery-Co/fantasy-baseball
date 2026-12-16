export const LEAGUE_AWARD_SOURCE = {
  name: "Fantasy Baseballers Anonymous",
  url: "https://fantasybaseballersanonymous.weebly.com/league-awards.html",
} as const;

export type AwardWinner = {
  season: number;
  team: string;
  manager: string;
  mark: string;
  tie?: boolean;
};

export type LeagueAward = {
  id: string;
  name: string;
  subtitle: string;
  stat: string;
  statId: number;
  note?: string;
  winners: AwardWinner[];
};

export const LEAGUE_AWARD_INTRO =
  "These awards are given each season to the team with the best stats in each roto category.";

export const leagueAwards: LeagueAward[] = [
  {
    id: "babe-ruth",
    name: "The Babe Ruth Award",
    subtitle: "Highest Run Total",
    stat: "R",
    statId: 20,
    winners: [
      { season: 2013, team: "Peanut & Cracker Jacks", manager: "Brian Kelley", mark: "1160" },
      { season: 2014, team: "Un-Musial-ly Streaky", manager: "Brian Kelley", mark: "1079" },
      { season: 2015, team: "Dozier Hoes Over There ?", manager: "Coleman Mitchell", mark: "1107" },
      { season: 2016, team: "Upton Funk You Up", manager: "John Hammond", mark: "1169" },
      { season: 2017, team: "Jobu Needs A Refill", manager: "Chris Douglas", mark: "1214" },
      { season: 2018, team: "Colome Badd", manager: "Michael Cook", mark: "1215" },
      { season: 2019, team: "Colome Badd", manager: "Michael Cook", mark: "1227" },
      { season: 2021, team: "Colome Badd", manager: "Michael Cook", mark: "1191" },
      { season: 2022, team: "Colome Badd", manager: "Michael Cook", mark: "1139" },
      { season: 2023, team: "Kerry was a Racecar Driveliner", manager: "James Sanders", mark: "1213" },
      { season: 2024, team: "Colome Badd", manager: "Michael Cook", mark: "1162" },
      { season: 2025, team: "Byron Buxton's Final Opus", manager: "James Sanders", mark: "1205" },
      { season: 2026, team: "Top Gunnar: Moniak", manager: "Michael Cook", mark: "1187" },
    ],
  },
  {
    id: "roger-maris",
    name: "The Roger Maris Award",
    subtitle: "Highest Home Run Total",
    stat: "HR",
    statId: 5,
    winners: [
      { season: 2013, team: "RBI'd For Her Pleasure", manager: "Richard Reding", mark: "317" },
      { season: 2014, team: "Cano One Stop Me?", manager: "John Hammond", mark: "282" },
      { season: 2015, team: "La Flama Blanca", manager: "Carrick James", mark: "345" },
      { season: 2016, team: "No Profarlactic for My Dickey", manager: "Aaron Kasten", mark: "393" },
      { season: 2017, team: "Hakuna Machado", manager: "Richard Reding", mark: "402" },
      { season: 2018, team: "Colome Badd", manager: "Michael Cook", mark: "374" },
      { season: 2019, team: "Colome Badd", manager: "Michael Cook", mark: "429" },
      { season: 2021, team: "Colome Badd", manager: "Michael Cook", mark: "375" },
      { season: 2022, team: "Colome Badd", manager: "Michael Cook", mark: "342" },
      { season: 2023, team: "Kerry was a Racecar Driverline", manager: "James Sanders", mark: "371" },
      { season: 2024, team: "ThePlaymakers11", manager: "Stephen Leuthauser", mark: "351" },
      { season: 2025, team: "Byron Buxton's Final Opus", manager: "James Sanders", mark: "363" },
      { season: 2026, team: "Top Gunnar: Moniak", manager: "Michael Cook", mark: "363" },
    ],
  },
  {
    id: "hank-aaron",
    name: "The Hank Aaron Award",
    subtitle: "Highest RBI Total",
    stat: "RBI",
    statId: 21,
    winners: [
      { season: 2013, team: "RBI'd For Her Pleasure", manager: "Richard Reding", mark: "1130" },
      { season: 2014, team: "Papi, No Mas !", manager: "Derek Bumgarner", mark: "1045" },
      { season: 2015, team: "La Flama Blanca", manager: "Carrick James", mark: "1078" },
      { season: 2016, team: "No Profarlactic for My Dickey", manager: "Aaron Kasten", mark: "1212" },
      { season: 2017, team: "Pumpkin Puss", manager: "Carrick James", mark: "1240" },
      { season: 2018, team: "Colome Badd", manager: "Michael Cook", mark: "1204" },
      { season: 2019, team: "Colome Badd", manager: "Michael Cook", mark: "1261" },
      { season: 2021, team: "Colome Badd", manager: "Michael Cook", mark: "1179" },
      { season: 2022, team: "Colome Badd", manager: "Michael Cook", mark: "1144" },
      { season: 2023, team: "Kerry was a Racecar Driverline", manager: "James Sanders", mark: "1145" },
      { season: 2024, team: "ThePlaymakers11", manager: "Stephen Leuthauser", mark: "1130" },
      { season: 2025, team: "Byron Buxton's Final Opus", manager: "James Sanders", mark: "1144" },
      { season: 2026, team: "Okamoto Boatin'", manager: "John Hammond", mark: "1067" },
    ],
  },
  {
    id: "rickey-henderson",
    name: "The Rickey Henderson Award",
    subtitle: "Highest SB Total",
    stat: "SB",
    statId: 23,
    winners: [
      { season: 2013, team: "Nobody Fucks With DeJesus", manager: "Michael Cook", mark: "187" },
      { season: 2014, team: "Minor In Possession", manager: "Bill Rawlings", mark: "226" },
      { season: 2015, team: "s Love Goldschmidt", manager: "Michael Cook", mark: "197" },
      { season: 2016, team: "Game Blouses", manager: "Bill Rawlings", mark: "180" },
      { season: 2017, team: "Jobu Needs A Refill", manager: "Chris Douglas", mark: "179" },
      { season: 2018, team: "Consider Me Miles Davis", manager: "James Sanders", mark: "155" },
      { season: 2019, team: "8th or Better", manager: "Trevor Ferguson", mark: "171" },
      { season: 2021, team: "Want Some Bubic in my Mouth", manager: "Coleman Mitchell", mark: "137" },
      { season: 2022, team: "God Dammit Bobby", manager: "James Sanders", mark: "163" },
      { season: 2023, team: "Wander's Middle School Allstars", manager: "Aaron Kasten", mark: "207" },
      { season: 2024, team: "Byron Buxton's Opus", manager: "James Sanders", mark: "220" },
      { season: 2025, team: "Byron Buxton's Final Opus", manager: "James Sanders", mark: "219" },
      { season: 2026, team: "Pete Crow-Armstrong Ferguson", manager: "Trevor Ferguson", mark: "233" },
    ],
  },
  {
    id: "ted-williams",
    name: "The Ted Williams Award",
    subtitle: "Highest Team OBP",
    stat: "OBP",
    statId: 17,
    winners: [
      { season: 2013, team: "Peanut & Cracker Jacks", manager: "Brian Kelley", mark: ".3551" },
      { season: 2014, team: "Tulo Window, Tulo Wall!", manager: "Richard Reding", mark: ".3392" },
      { season: 2015, team: "La Flama Blanca", manager: "Carrick James", mark: ".3447" },
      { season: 2016, team: "Mouth Full of Rizzo", manager: "Richard Reding", mark: ".3547" },
      { season: 2017, team: "Hakuna Machado", manager: "Richard Reding", mark: ".3585" },
      { season: 2018, team: "Hold Me Close Ohtani Dancer", manager: "Richard Reding", mark: ".3536" },
      { season: 2019, team: "Big League Choo", manager: "Richard Reding", mark: ".3589" },
      { season: 2021, team: "The Trevor Ending Story", manager: "Richard Reding", mark: ".3506" },
      { season: 2022, team: "Colome Badd", manager: "Michael Cook", mark: ".3407" },
      { season: 2023, team: "Arraez to the Occasion", manager: "Brian Kelley", mark: ".3473" },
      { season: 2024, team: "Colome Badd", manager: "Michael Cook", mark: ".3387" },
      { season: 2025, team: "Pop That Kikuchi", manager: "Chris Douglas", mark: ".3359" },
      { season: 2026, team: "Ippei's Bookie Out West", manager: "Jacob Huffman", mark: ".3440" },
    ],
  },
  {
    id: "barry-bonds",
    name: "The Barry Bonds Award",
    subtitle: "Highest Team SLG",
    stat: "SLG",
    statId: 9,
    note: "SLG added as a category in 2014",
    winners: [
      { season: 2014, team: "Cano One Stop Me!", manager: "John Hammond", mark: ".4375" },
      { season: 2015, team: "La Flama Blanca", manager: "Carrick James", mark: ".4710" },
      { season: 2016, team: "No Profarlactic for My Dickey", manager: "Aaron Kasten", mark: ".4834" },
      { season: 2017, team: "Pumpkin Puss", manager: "Carrick James", mark: ".4868" },
      { season: 2018, team: "Hold Me Close Ohtani Dancer", manager: "Richard Reding", mark: ".4704" },
      { season: 2019, team: "Colome Badd", manager: "Michael Cook", mark: ".5126" },
      { season: 2021, team: "Colome Badd", manager: "Michael Cook", mark: ".4770" },
      { season: 2022, team: "Colome Badd", manager: "Michael Cook", mark: ".4663" },
      { season: 2023, team: "Colome Badd", manager: "Michael Cook", mark: ".4659" },
      { season: 2024, team: "ThePlaymakers11", manager: "Stephen Leuthauser", mark: ".4558" },
      { season: 2025, team: "Byron Buxton's Final Opus", manager: "James Sanders", mark: ".4546" },
      { season: 2026, team: "Top Gunnar: Moniak", manager: "Michael Cook", mark: ".4457" },
    ],
  },
  {
    id: "nolan-ryan",
    name: "The Nolan Ryan Award",
    subtitle: "Most Team Strikeouts",
    stat: "K",
    statId: 48,
    winners: [
      { season: 2013, team: "Nobody Fucks With DeJesus", manager: "Michael Cook", mark: "1722" },
      { season: 2014, team: "Tulo Window, Tulo Wall!", manager: "Richard Reding", mark: "1976" },
      { season: 2015, team: "Tulojit To Quit", manager: "Richard Reding", mark: "1984" },
      { season: 2016, team: "ManBearPuigs", manager: "Michael Cook", mark: "2043" },
      { season: 2017, team: "Hakuna Machado", manager: "Richard Reding", mark: "2058" },
      { season: 2018, team: "Snorting LoCain at a Gleyber", manager: "John Hammond", mark: "1995" },
      { season: 2019, team: "Kathy's Pujols A Winker", manager: "Aaron Kasten", mark: "2108" },
      { season: 2021, team: "Colome Badd", manager: "Michael Cook", mark: "2088" },
      { season: 2022, team: "Schoop of Lux from Swanson", manager: "Bill Rawlings", mark: "1889" },
      { season: 2023, team: "Colome Badd", manager: "Michael Cook", mark: "2046" },
      { season: 2024, team: "Colome Badd", manager: "Michael Cook", mark: "1971" },
      { season: 2025, team: "Wander's Middle School Allstars", manager: "Aaron Kasten", mark: "1961" },
      { season: 2026, team: "Woo-Turang Clan", manager: "Richard Reding", mark: "1979" },
    ],
  },
  {
    id: "tom-seaver",
    name: "The Tom Seaver Award",
    subtitle: "Most Team Quality Starts",
    stat: "QS",
    statId: 63,
    note: "QS added as a category in 2014",
    winners: [
      { season: 2014, team: "Circle Gyorko N", manager: "Trevor Ferguson", mark: "181" },
      { season: 2015, team: "Hate Us Cause Yeonis", manager: "Brian Kelley", mark: "201" },
      { season: 2016, team: "No Profarlactic for My Dickey", manager: "Aaron Kasten", mark: "170" },
      { season: 2017, team: "Hakuna Machado", manager: "Richard Reding", mark: "158" },
      { season: 2018, team: "Snorting LoCain at a Gleyber", manager: "John Hammond", mark: "165" },
      { season: 2019, team: "Kathy's Pujols A Winker", manager: "Aaron Kasten", mark: "175" },
      { season: 2021, team: "Colome Badd", manager: "Michael Cook", mark: "142" },
      { season: 2022, team: "Pop That Kikuchi", manager: "Chris Douglas", mark: "150" },
      { season: 2023, team: "Wander's Middle School Allstars", manager: "Aaron Kasten", mark: "149" },
      { season: 2024, team: "ThePlaymakers11", manager: "Stephen Leuthauser", mark: "160" },
      { season: 2025, team: "Wander's Middle School Allstars", manager: "Aaron Kasten", mark: "145" },
      { season: 2026, team: "Wander's Middle School Allstars", manager: "Aaron Kasten", mark: "146" },
    ],
  },
  {
    id: "cy-young",
    name: "The Cy Young Award",
    subtitle: "Most Team Wins",
    stat: "W",
    statId: 53,
    winners: [
      { season: 2013, team: "Craigslist Guy", manager: "", mark: "115" },
      { season: 2014, team: "Papi No Mas!", manager: "Derek Bumgarner", mark: "128" },
      { season: 2015, team: "Hate Us Cause Yeonis", manager: "Brian Kelley", mark: "142" },
      { season: 2016, team: "No Profarlactic for My Dickey", manager: "Aaron Kasten", mark: "131", tie: true },
      { season: 2016, team: "Upton Funk You Up", manager: "John Hammond", mark: "131", tie: true },
      { season: 2017, team: "Hakuna Machado", manager: "Richard Reding", mark: "133" },
      { season: 2018, team: "Colome Badd", manager: "Michael Cook", mark: "140" },
      { season: 2019, team: "Kathy's Pujols A Winker", manager: "Aaron Kasten", mark: "138" },
      { season: 2021, team: "Rusty Kuntz Gave Stubby Clapp", manager: "", mark: "124" },
      { season: 2022, team: "Schoop of Lux from Swanson", manager: "Bill Rawlings", mark: "127" },
      { season: 2023, team: "Colome Badd", manager: "Michael Cook", mark: "131" },
      { season: 2024, team: "ThePlaymakers11", manager: "Stephen Leuthauser", mark: "141" },
      { season: 2025, team: "Colome Badd", manager: "Michael Cook", mark: "132" },
      { season: 2026, team: "Golden Stowers, No May Flowers", manager: "Bill Rawlings", mark: "115" },
    ],
  },
  {
    id: "mariano-rivera",
    name: "The Mariano Rivera Award",
    subtitle: "Most Team Saves",
    stat: "SV",
    statId: 57,
    winners: [
      { season: 2013, team: "RBI'd For Her Pleasure", manager: "Richard Reding", mark: "227" },
      { season: 2014, team: "s Love Goldschmidt", manager: "Michael Cook", mark: "178" },
      { season: 2015, team: "s Love Goldschmidt", manager: "Michael Cook", mark: "154" },
      { season: 2016, team: "ManBearPuigs", manager: "Michael Cook", mark: "161" },
      { season: 2017, team: "Cashner Ousside Howboudat", manager: "James Sanders", mark: "169" },
      { season: 2018, team: "Colome Badd", manager: "Michael Cook", mark: "119" },
      { season: 2019, team: "#PuigYourFriend", manager: "James Sanders", mark: "109" },
      { season: 2021, team: "7th or Better", manager: "Trevor Ferguson", mark: "104" },
      { season: 2022, team: "Colome Badd", manager: "Michael Cook", mark: "118" },
      { season: 2023, team: "Colome Badd", manager: "Michael Cook", mark: "113" },
      { season: 2024, team: "Gallen O Gleyber", manager: "Bill Rawlings", mark: "117" },
      { season: 2025, team: "Colome Badd", manager: "Michael Cook", mark: "104" },
      { season: 2026, team: "Golden Stowers, No May Flowers", manager: "Bill Rawlings", mark: "98" },
    ],
  },
  {
    id: "bob-gibson",
    name: "The Bob Gibson Award",
    subtitle: "Lowest Team ERA",
    stat: "ERA",
    statId: 47,
    winners: [
      { season: 2013, team: "1-800-SAFE-VOTTO....NORM", manager: "Trevor Ferguson", mark: "3.131" },
      { season: 2014, team: "s Love Goldschmidt", manager: "Michael Cook", mark: "3.129" },
      { season: 2015, team: "Hate Us Cause Yeonis", manager: "Brian Kelley", mark: "3.286" },
      { season: 2016, team: "Upton Funk You Up", manager: "John Hammond", mark: "3.544" },
      { season: 2017, team: "WHIPS, Chens and Belts", manager: "Coleman Mitchell", mark: "3.562" },
      { season: 2018, team: "Snorting LoCain at a Gleyber", manager: "John Hammond", mark: "3.612" },
      { season: 2019, team: "8th Or Better", manager: "Trevor Ferguson", mark: "3.837" },
      { season: 2021, team: "The Trevor Ending Story", manager: "Richard Reding", mark: "3.663" },
      { season: 2022, team: "Colome Badd", manager: "Michael Cook", mark: "3.288" },
      { season: 2023, team: "Wander's Middle School Allstars", manager: "Aaron Kasten", mark: "3.524" },
      { season: 2024, team: "Colome Badd", manager: "Michael Cook", mark: "3.595" },
      { season: 2025, team: "Pop That Kikuchi", manager: "Chris Douglas", mark: "3.308" },
      { season: 2026, team: "Top Gunnar: Moniak", manager: "Michael Cook", mark: "3.714" },
    ],
  },
  {
    id: "addie-joss",
    name: "The Addie Joss Award",
    subtitle: "Lowest Team WHIP",
    stat: "WHIP",
    statId: 41,
    winners: [
      { season: 2013, team: "I Have The Runs", manager: "John Hammond", mark: "1.152" },
      { season: 2014, team: "Yelich Alcides Nuts, Bitch!", manager: "Coleman Mitchell", mark: "1.182" },
      { season: 2015, team: "Dozier Hoes Over There", manager: "Coleman Mitchell", mark: "1.147" },
      { season: 2016, team: "Upton Funk You Up", manager: "John Hammond", mark: "1.184" },
      { season: 2017, team: "WHIPS, Chens and Belts", manager: "Coleman Mitchell", mark: "1.205" },
      { season: 2018, team: "Colome Badd", manager: "Michael Cook", mark: "1.199" },
      { season: 2019, team: "Trust the Process", manager: "John Hammond", mark: "1.205" },
      { season: 2021, team: "Trust the Process", manager: "John Hammond", mark: "1.170" },
      { season: 2022, team: "Colome Badd", manager: "Michael Cook", mark: "1.134" },
      { season: 2023, team: "Wander's Middle School Allstars", manager: "Aaron Kasten", mark: "1.180" },
      { season: 2024, team: "Ippei's Bookie Out West", manager: "Jacob Huffman", mark: "1.171" },
      { season: 2025, team: "Pop That Kikuchi", manager: "Chris Douglas", mark: "1.127" },
      { season: 2026, team: "Top Gunnar: Moniak", manager: "Michael Cook", mark: "1.191" },
    ],
  },
];

export type LeagueAwardId = (typeof leagueAwards)[number]["id"];

export type AwardListQuery = {
  award: string;
  order: "season" | "manager";
  season: string;
  manager: string;
};

function chosen(value: string, selected: string) {
  return selected === "all" || value === selected;
}

export function seasonAwardsFor(query: AwardListQuery): LeagueAward[] {
  const selected = leagueAwards.filter((award) => query.award === "all" || award.id === query.award);
  return selected.flatMap((award) => {
    const winners = award.winners
      .filter((winner) => chosen(String(winner.season), query.season) && chosen(winner.manager, query.manager))
      .sort((a, b) =>
        query.order === "manager"
          ? (a.manager || "\uffff").localeCompare(b.manager || "\uffff") || b.season - a.season
          : b.season - a.season || a.team.localeCompare(b.team),
      );
    if (winners.length === 0 && query.award === "all") return [];
    return [{ ...award, winners }];
  });
}
