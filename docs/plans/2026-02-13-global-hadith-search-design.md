# Global Hadith Search Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a modern global hadith endpoint that supports cross-narrator pagination and search across `id` + `arab` with optional narrator filter.

**Architecture:** Keep legacy endpoints unchanged and add `GET /hadith/all`. Build a startup-time global index from loaded narrator JSON files, then filter/rank/paginate per request. Return modern shape `{ meta, filters, data }` while preserving legacy 404 payload for invalid route/filter states.

**Tech Stack:** Bun, Elysia, Zod, bun:test

---

### Task 1: Add contract tests first (RED)

**Files:**
- Modify: `test/api.contract.test.ts`

**Step 1: Write failing tests**
- Add tests for `GET /hadith/all` default response shape.
- Add tests for `q` search over `id` and `arab`.
- Add tests for `narrator` filter and unknown narrator returning legacy 404.

**Step 2: Run tests to verify failure**
Run: `bun test test/api.contract.test.ts`
Expected: FAIL because endpoint is not implemented.

### Task 2: Implement minimal global index and query (GREEN)

**Files:**
- Modify: `src/types.ts`
- Modify: `src/data-store.ts`
- Modify: `src/hadith-service.ts`
- Modify: `src/app.ts`

**Step 1: Extend data store**
- Add normalized global index with narrator metadata.

**Step 2: Implement global search service**
- Add filter + search + rank + paginate logic.

**Step 3: Register route**
- Add `GET /hadith/all` with zod validation.

**Step 4: Run tests**
Run: `bun test test/api.contract.test.ts`
Expected: PASS for new and existing behavior.

### Task 3: Refactor and verify

**Files:**
- Modify: `README.md`

**Step 1: Document endpoint**
- Add usage and response shape for `/hadith/all`.

**Step 2: Full verification**
Run: `bun test`
Expected: all tests PASS.

**Step 3: Commit**
```bash
git add docs/plans/2026-02-13-global-hadith-search-design.md test/api.contract.test.ts src/types.ts src/data-store.ts src/hadith-service.ts src/app.ts README.md
git commit -m "feat: add global hadith search endpoint"
```
