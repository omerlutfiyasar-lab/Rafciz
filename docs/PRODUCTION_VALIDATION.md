# Furnecto production validation

This branch is reserved for validating the existing product before release. Do not treat this checklist as evidence that any test has passed.

## Release gates
- [ ] Identify canonical application source and deployment target.
- [ ] Install dependencies and run typecheck, lint, build, and automated tests.
- [ ] Validate cabinet external/internal dimensions with 18 mm sides, 100 mm plinth and applicable 4 mm or 8 mm back configurations.
- [ ] Validate door gaps (3 mm), drawer slides and hardware clearances.
- [ ] Validate cutting list units, kerf, edge banding, sheet nesting and reproducible outputs.
- [ ] Verify persistence, mobile panel navigation, 2D/3D rendering and room placement.
- [ ] Verify TR/EN translations and recovery from failures.
- [ ] Verify authentication, trial expiration, subscription enforcement and payment callbacks in test mode.
- [ ] Run end-to-end smoke tests before any production rollout.

## Safety
No live payment activation or production deployment until release gates pass. Keep existing production branch unchanged until reviewed.
