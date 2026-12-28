# How to design and review software milestones

**Research date** 2026-12-29 · **Application** [Web SQLite developer adoption](DEVELOPER_ADOPTION_MILESTONES.md)

A milestone answers a decision. For example, “Can a developer install the React adapter from the candidate archive and recover from a failed refresh?” The work takes time. The milestone is the point at which the reviewer can answer using recorded evidence.

## What the sources establish

The ISO references below use the published scope, abstracts and edition status. They describe the basis for planning and documentation. This guide makes no clause-by-clause conformity claim.

| Source                                                                                                                                                           | Relevant principle                                                                                                                   | How we apply it                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| [ISO/IEC/IEEE 16326:2019](https://www.iso.org/standard/75276.html), confirmed in 2026                                                                            | Software project management plans have defined content and cover technical management across the life cycle.                         | Connect the scope, expected products, dependencies, responsible roles and review decisions to one plan.                                |
| [ISO/IEC/IEEE 12207:2026](https://www.iso.org/standard/90219.html)                                                                                               | Life cycle processes can run incrementally, concurrently and iteratively. The project chooses the delivery model.                    | Allow independent documentation and engineering work. Identify the specific decision that requires both.                               |
| [ISO/IEC/IEEE 15289:2019](https://www.iso.org/standard/74909.html), confirmed in 2025                                                                            | The purpose of an information item determines its content. Projects can combine or split items to fit their work.                    | Keep API semantics in the charter, scheduling and acceptance in the plan, and actual results in dated review records. Link them by ID. |
| [GAO Schedule Assessment Guide, GAO-16-89G](https://www.gao.gov/assets/gao-16-89g.pdf), best practices 1, 2, 9 and 10                                            | Key events have zero duration. Dependencies order the work. Baseline, current forecast and actual progress serve different purposes. | Estimate the work leading to each event. Preserve approved targets when updating forecasts. Record the decision date separately.       |
| [NASA Software Engineering Handbook, SWE-037](https://swehb.nasa.gov/display/SWEHBVD/SWE-037+-+Software+Milestones), especially review preparation and follow-up | Define review points, readiness, acceptance evidence and follow-up actions proportionate to risk.                                    | Give each milestone an entry condition, a testable exit, a decision owner and a response to failure.                                   |
| [NASA SWE-052](https://swehb.nasa.gov/display/SWEHBVD/SWE-052+-+Bidirectional+Traceability)                                                                      | Maintain links among requirements, implemented behavior and checks so changes can be assessed.                                       | Follow a charter requirement to a milestone and its evidence. Every test record points back to the criterion it proves.                |
| [Scrum Guide, Increment and Definition of Done](https://scrumguides.org/scrum-guide.html#increment)                                                              | A usable increment meets shared quality expectations. A team can deliver it independently of a scheduled review meeting.             | Reuse common quality checks. Separate an implementation decision, a publication decision and proof of production behavior.             |

The first three sources are international standards. The GAO and NASA guidance comes from specific public-sector settings. The Scrum Guide describes a delivery framework. The fields, IDs, thresholds and review states below are project choices. They can be used without adopting a prescribed sprint cadence or an external approval board.

## Design a milestone

1. **Name the outcome.** Identify the user, the observable capability and the decision it unlocks. Describe excluded scope. A task such as “write examples” belongs in the work leading to the review.
2. **Set the boundary.** Link the governing requirement and name the deliverable, owner and reviewer. List only prerequisites that genuinely block acceptance. Mark work that can proceed in parallel.
3. **Write the test before estimating.** Specify the starting state, action, expected result and evidence. Include the most consequential failure path. Separate common quality checks from checks unique to this outcome.
4. **Schedule the work.** State effort units, capacity assumptions, external waits and when estimates will be revised. An unknown date stays uncommitted. Count parallel work once when calculating effort.
5. **Make the decision reproducible.** Identify the candidate, test environment and artifacts precisely. A change to a shared dependency requires an impact review of the affected evidence. Keep the old record.
6. **Check the outcome after delivery.** Separate successful installation from usability and adoption. Name the observation window and the response to a missed target. Report missing observations explicitly.

## Review record

Use one record for each decision, including repeated package versions, site deployments and framework variants. A table row in the plan can provide the stable scope, owner, entry and exit fields. Record actual results in the release or review artifact and link it from the project tracker.

| Field              | What to record                                                                                                                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity           | Milestone ID, release or variant, charter link, candidate commit and artifact identity. Record any local changes.                                                                                                                         |
| Schedule and roles | Work owner, reviewer, approved target if any, current forecast, actual review date and reason for variance.                                                                                                                               |
| Entry              | Predecessor decisions and links, outstanding dependencies and any change to scope.                                                                                                                                                        |
| Checks             | For each criterion, record expected and observed behavior, command or user task, environment, result and evidence link. Identify skipped checks.                                                                                          |
| Decision           | **Pass** when all required checks for this scope are evidenced. **Hold** for failed, missing or incompatible evidence. **Deferred** when scope is explicitly moved out of this delivery. Record who decided and exactly what may proceed. |
| Follow-up          | Affected users or releases, corrective action, owner, recheck date or trigger, rollback if needed and link to the next review.                                                                                                            |

**Worked example, hypothetical.** A note saves, its list refresh fails and the retry creates a second note. Hold the adapter that failed the recovery test. Attach the transaction log and row count. Its owner separates the refresh retry from the write and repeats the test on a new build. The independent CDN tutorial can continue.
