# Public API contract

Run `task api:update` once after creating the module (or after an intentional API change). Review and commit `index.api.md`. Run `task api:check` to detect unreviewed signature changes. API Extractor compares the emitted public declarations; it is not an automatic semver classifier. The generated comparison and JSON model live in `.artifacts/`.
