# Contributing

Start with a small synthetic example and describe what a second implementation should read back. Include units, time origin, precision, missing-value behavior and any information lost in conversion. Avoid private library exports, commercial audio and machine-specific paths.

For a proposed format change, update SPEC.md, the schema, examples and positive and negative tests together. Run `npm ci && npm test`. Use a new draft version for incompatible changes and document migration. Keep discovery, vendor adapters and product settings outside the base format.

Contributions are accepted under the repository MIT license.
