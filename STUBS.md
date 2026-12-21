# Stubs

Resources in the contract that have no real data yet answer from typed stubs in
`src/lib/api/stubs/`. Stubs never invent records: list operations return an
empty page, reads return 404 and writes return 503 (problem+json), and every
stub response carries the `x-openapp-stub` header. Screens therefore show their
real empty, loading and error states.

- Try states in the browser: `?stub=error` or `?stub=slow` (or set
  `NEXT_PUBLIC_STUB_STATE`). Default is `empty`.
- Swap a resource to real data: add its route handlers under `src/app/api/`,
  then delete its line in `src/lib/api/stubs/registry.ts` (and its file in
  `resources/`). The UI does not change.

| Resource                  | Stub file                                                    | Operations                                                                                                                                                                                |
| ------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Audit                     | `resources/audits.ts`                                        | listAudits, createAudit, getAudit                                                                                                                                                         |
| Finding                   | `resources/findings.ts`                                      | listFindings                                                                                                                                                                              |
| Connection                | `resources/connections.ts`                                   | listConnections, connectConnection, disconnectConnection                                                                                                                                  |
| Get hired market (sample) | `resources/market.ts`                                        | listJobs, getJob, applyToJob, listTalent, getTalent, listConversations, startConversation, getConversation, sendMessage, listHireOffers, createHireOffer, respondToHireOffer, listPayouts |
| Payment                   | `resources/payments.ts`                                      | listPayments                                                                                                                                                                              |
| Agent                     | `resources/agents.ts`                                        | listAgents, getAgent                                                                                                                                                                      |
| Fit profile               | `resources/fit-profile.ts` (kept in this browser, not empty) | getFitProfile, putFitProfile                                                                                                                                                              |
| Workroom                  | `resources/workroom.ts` (kept in this browser per Goal)      | getWorkroom, saveWorkroom                                                                                                                                                                 |

Real data (no longer stubs): Trend, Win post and Opportunity read `data/explore/*.json` through `src/features/explore/` and the routes `GET /api/trends`, `/api/trends/{trendId}`, `/api/win-posts`, `/api/opportunities`, `/api/opportunities/{opportunityId}`.
