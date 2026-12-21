# ESPN Fantasy trade requests

Captured from fantasy.espn.com on December 21, 2026, in a private fantasy **basketball** league. This API is unofficial and undocumented, so ESPN can change it without notice. Baseball is untested. All four actions were then sent successfully from the extension on fbanon.com.

## Endpoint

```
POST https://lm-api-writes.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/segments/0/leagues/{leagueId}/transactions/?platformVersion={build}
```

- `game`: `fba` is basketball. Baseball reads work with `flb`; baseball trades are not yet verified.
- `platformVersion`: ESPN's web build ID. Every captured request included it. Whether it is required is untested.
- Auth: the browser's own ESPN cookies (`credentials: 'include'`). Requests from the extension's own pages, using host permissions, were accepted for all four actions.

Headers sent by ESPN's site:

```
accept: application/json
content-type: application/json
x-fantasy-platform: espn-fantasy-web
x-fantasy-source: kona
```

## Fields in every body

| Field | Value |
|---|---|
| `isLeagueManager` | `false` |
| `teamId` | Team of the person acting |
| `memberId` | That person's SWID, including the curly braces |
| `scoringPeriodId` | Current value from the league read |

## Actions

| Action | Who | `type` | `executionType` | Also needs |
|---|---|---|---|---|
| Propose | Proposer | `TRADE_PROPOSAL` | `EXECUTE` | `items`, `expirationDate`, `comment` |
| Cancel | Proposer | `TRADE_PROPOSAL` | `CANCEL` | `relatedTransactionId` |
| Decline | Recipient | `TRADE_DECLINE` | `EXECUTE` | `relatedTransactionId`, `comment` |
| Accept | Recipient | `TRADE_ACCEPT` | `EXECUTE` | `relatedTransactionId` |

`relatedTransactionId` is the `id` returned by the proposal.

### Propose example

```json
{
  "isLeagueManager": false,
  "teamId": 1,
  "type": "TRADE_PROPOSAL",
  "memberId": "{SWID}",
  "scoringPeriodId": 63,
  "executionType": "EXECUTE",
  "items": [
    { "playerId": 3908809, "type": "TRADE", "fromTeamId": 2, "toTeamId": 1 },
    { "playerId": 3136193, "type": "TRADE", "fromTeamId": 1, "toTeamId": 2 }
  ],
  "expirationDate": "2026-12-23T20:06:15.459Z",
  "comment": ""
}
```

## Reading status

```
GET https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/segments/0/leagues/{leagueId}?view=mTeam&view=mRoster&view=mPendingTransactions&view=mSettings
```

- `teams[].owners` holds SWIDs. Match on it to find a member's team.
- `pendingTransactions` lists open trades, including unanswered offers, for both teams. It can be missing when there are none.
- `settings.tradeSettings` has `revisionHours` (review period), `vetoVotesRequired`, and `deadlineDate`.

An accepted trade does **not** move players right away when the league has a review period:

| Stage | How to detect it |
|---|---|
| Waiting for a response | Pending, `type` is `TRADE_PROPOSAL`, only the proposer in `teamActions` |
| Accepted, in review | Pending, `type` is `TRADE_ACCEPT`, both teams `ACCEPTED`, `processDate` set |
| Processed | Not yet observed. Confirm by checking that the rosters changed |

In the test league, `processDate` was 24 hours after acceptance, matching `revisionHours: 24`.
