# new-hadist-id

API hadits Indonesia berbasis Bun yang dimigrasikan dari `hadis-api-id` ke stack baru: `Elysia + Zod`.

Tujuan utama migrasi ini:
- Tetap kompatibel dengan kontrak endpoint API lama.
- Meningkatkan performa runtime dengan Bun.
- Menjaga validasi input tetap ketat dan konsisten.

## Stack

- Runtime: Bun
- HTTP framework: Elysia
- Validation: Zod
- Test runner: bun test

## Compatibility

`new-hadist-id` mempertahankan endpoint lama:
- `GET /`
- `GET /hadith`
- `GET /hadith/:narrator?page=1&limit=20`
- `GET /hadith/:narrator/:number`

Untuk kasus tidak valid / tidak ditemukan, response dipertahankan mengikuti perilaku lama:

```json
{
  "code": 404,
  "message": "not found"
}
```

## Project Structure

```txt
new-hadist-id/
├─ index.ts                 # Entrypoint server
├─ src/
│  ├─ app.ts                # Registrasi route Elysia
│  ├─ data-store.ts         # Preload + cache data JSON
│  ├─ hadith-service.ts     # Business logic endpoint hadith
│  ├─ paginate.ts           # Utility pagination kompatibel versi lama
│  ├─ errors.ts             # Error domain + payload legacy
│  ├─ types.ts              # Shared types
│  └─ data/                 # Dataset hadith JSON
├─ test/
│  └─ api.contract.test.ts  # Contract test kompatibilitas API
└─ scripts/
   └─ benchmark.ts          # Benchmark endpoint via app.handle()
```

## Requirements

- Bun v1.3+ direkomendasikan

Cek versi:

```bash
bun --version
```

## Installation

```bash
bun install
```

## Environment Variables

Variabel yang didukung:

- `PORT` (default: `3000`)
- `BASE_URL` (default: `http://localhost:${PORT}`)
- `BENCH_ITERATIONS` (opsional, untuk benchmark; default: `2000`)

Contoh:

```bash
PORT=4000 BASE_URL=http://localhost:4000 bun run start
```

## Run

Mode development (hot reload):

```bash
bun run dev
```

Mode start biasa:

```bash
bun run start
```

## Scripts

```bash
bun run dev
bun run start
bun run test
bun run bench
```

## API Endpoints

### 1) `GET /`

Informasi metadata API dan daftar endpoint.

Contoh:

```bash
curl http://localhost:3000/
```

### 2) `GET /hadith`

Mengambil daftar perawi.

Contoh:

```bash
curl http://localhost:3000/hadith
```

### 3) `GET /hadith/:narrator?page=1&limit=20`

Mengambil daftar hadith per perawi dengan pagination.

Contoh:

```bash
curl "http://localhost:3000/hadith/abu-dawud?page=1&limit=2"
```

Contoh bentuk response (ringkas):

```json
{
  "name": "Abu Dawud",
  "slug": "abu-dawud",
  "total": 4419,
  "pagination": {
    "totalItems": 4419,
    "currentPage": 1,
    "pageSize": 2,
    "totalPages": 2210,
    "startPage": 1,
    "endPage": 10,
    "startIndex": 0,
    "endIndex": 1,
    "pages": [1, 2, 3]
  },
  "items": [
    {
      "number": 1,
      "arab": "...",
      "id": "..."
    }
  ]
}
```

### 4) `GET /hadith/:narrator/:number`

Mengambil satu hadith berdasarkan nomor.

Contoh:

```bash
curl http://localhost:3000/hadith/abu-dawud/1
```

## Testing

Menjalankan seluruh contract test:

```bash
bun test
```

Contract test mencakup:
- Response endpoint utama.
- Kasus not found narrator/hadith.
- Query/path invalid.
- Unknown route.

## Benchmark

Menjalankan benchmark cepat internal tanpa membuka port jaringan:

```bash
bun run bench
```

Custom iterasi:

```bash
BENCH_ITERATIONS=5000 bun run bench
```

## Notes

- Data hadith dimuat dari JSON dan dicache saat runtime agar request berikutnya lebih cepat.
- Validasi route/query dilakukan dengan Zod, tetapi untuk kompatibilitas legacy error dipetakan ke payload 404 `not found`.
