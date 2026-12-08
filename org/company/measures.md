# What we measure

Every number the company quotes comes from the product's metric functions or from the record. We never quote a number from memory.

## The metric functions

- **getSprintCount():** sprints completed, not counting Sprint 0.
- **getFeatureCount():** features shipped, from the feature manifest. Features are never deleted, only deprecated.
- **getVelocity():** tickets per sprint, averaged over the last four sprints.
- **getEngagement():** visits, counted without identity: one per page view, with its path and time.
- **getNorthStar():** (sprints + 1) × (features + 1). It rises with every sprint that ships work.
- **getTestsPassing():** the share of the product's tests that pass.

## From the record

- **Actions:** entries in the feature store, by collection, which tell us which features people use.
- **Pages:** how many pages the product has, how deep it goes and how many elements are on them, from each release's ledger.
- **Composition:** how many checks each sprint took to come into balance, and what moved to the next sprint.
- **Spend:** what each sprint cost to plan, design and build. We keep it small.

## How we use them

Each PRD names its success metrics against these functions. Each era's goals set targets against them, and each retrospective reports what actually happened. A number that moved is explained in the memo of the sprint that moved it.

## What we do not measure

Who anyone is. We keep no accounts, no addresses and no profiles, and a visit cannot be traced to a person.
