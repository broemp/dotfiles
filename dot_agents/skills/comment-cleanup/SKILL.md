---
name: comment-cleanup
description: Review comments ADDED on the current branch (diff vs origin/main) and remove those that merely restate the code, or compact those that carry important context or non-obvious business logic. Use when the user asks to clean up, trim, review or optimize comments, or before opening a PR.
---

# Comment cleanup

Goal: only comments added by this branch are touched. Code should speak for itself; keep only comments that explain **why**.

## Workflow

1. **Find added comments** (never touch pre-existing ones, generated files, or mocks):
   ```bash
   git fetch origin
   BASE=$(git merge-base HEAD origin/main)
   git diff -U0 $BASE...HEAD -- . ':!*.gen.go' ':!**/mocks/**' ':!**/generated/**' ':!*.pb.go' ':!*_gen.go' ':!go.sum' ':!pnpm-lock.yaml'
   ```
   Include uncommitted changes too (`git diff -U0 $BASE`). Collect `+` lines containing comments (`//`, `/* */`, `#`, `{/* */}`, doc comments, SQL `--`).

2. **Classify each added comment**
   - **Remove** if it: restates what the code does, narrates steps (`// loop over items`), repeats the name of the function/type/field, is a doc comment that only paraphrases the signature, is commented-out code, is a changelog/ticket-history note (`// added for CRUGO-123`), or is a stale/TODO without owner/value.
   - **Compact** if it holds real context but is wordy: keep the *why* in one short line (max ~1-2 lines), drop filler, restate imperatively.
   - **Keep as is** if already short and explains: business rules, domain quirks, supplier/API oddities, non-obvious invariants, ordering/concurrency/perf reasons, workarounds (with link/ticket if useful), or required directives (`//nolint:...` with reason, `//go:generate`, `// Deprecated:`, `// +build`, eslint-disable with reason).
   - **Prefer a code fix over a comment**: if a comment compensates for a poor name, rename the variable/function or extract a well-named function/const instead, then drop the comment (keep renames minimal and safe; no behavior change).

3. **Go specifics**: exported identifiers may need doc comments if `.golangci.yml` enforces it (check for `revive`/`godot`/`godoclint`); then keep a one-line doc starting with the identifier name. Respect `godot` (comments end with a period) if enabled.

4. **Edit** with minimal diffs. Don't change code behavior. Don't reformat unrelated lines.

5. **Verify**: run `gofmt -l` on touched Go files, and if code (not only comments) changed, `go build ./...` on the affected packages and relevant tests. For frontend, `pnpm lint` in `dev-frontend/` if touched. Full gate remains `task dev-pre-push` (only if asked/finishing).

6. **Report** concisely: table/list of `file:line — removed | compacted | kept` with one-line reason for compactions, plus any renames done. Do not commit unless asked.

## Examples

```go
// BAD (remove)
// Get the user by ID
user, err := repo.GetUser(id)

// BAD (compact)
// We need to do this because the supplier sometimes returns prices in cents and
// sometimes in euros depending on the market, so we normalize here.
// GOOD
// Supplier returns cents for DE, euros elsewhere.

// GOOD (keep)
// Child discount applies only if booked with two adults (supplier rule).
```
