# new-hadist-id

API hadits Indonesia berbasis Bun dengan fokus:
- kompatibilitas endpoint legacy,
- validasi input ketat,
- performa runtime yang stabil.

Stack utama: `Bun + Elysia + Zod`.

## 1. Ringkasan Endpoint

Endpoint yang tersedia:
1. `GET /`
2. `GET /hadith`
3. `GET /hadith/:narrator?page=1&limit=20`
4. `GET /hadith/:narrator/:number`
5. `GET /hadith/all?page=1&limit=20&q=&narrator=`
6. `GET /hadith/search?page=1&limit=20&q=&narrator=` (alias dari `/hadith/all`)

Catatan kompatibilitas:
- Endpoint lama tetap dipertahankan.
- Endpoint global (`/hadith/all` dan `/hadith/search`) memakai format respons modern.

## 2. Quick Start

## Requirements
- Bun `>= 1.3`

Cek versi:

```bash
bun --version
```

Install dependency:

```bash
bun install
```

Jalankan server (development):

```bash
bun run dev
```

Jalankan server (normal):

```bash
bun run start
```

## 3. Konfigurasi Environment

Variabel environment yang didukung:
- `PORT`: default `3000`
- `BASE_URL`: default `http://localhost:${PORT}`
- `BENCH_ITERATIONS`: jumlah iterasi benchmark per endpoint, default `2000`
- `BENCH_WARMUP`: jumlah warmup benchmark per endpoint, default `200`

Contoh:

```bash
PORT=4000 BASE_URL=http://localhost:4000 bun run start
```

## 4. Struktur Project

```txt
new-hadist-id/
├─ index.ts
├─ src/
│  ├─ app.ts
│  ├─ data-store.ts
│  ├─ hadith-service.ts
│  ├─ paginate.ts
│  ├─ errors.ts
│  ├─ types.ts
│  └─ data/
├─ test/
│  └─ api.contract.test.ts
├─ scripts/
│  └─ benchmark.ts
└─ docs/
   └─ plans/
```

## 5. Detail Kontrak API

Base URL default: `http://localhost:3000`

### 5.1 `GET /`

Tujuan:
- metadata aplikasi,
- daftar endpoint yang aktif.

Contoh:

```bash
curl http://localhost:3000/
```

Status:
- `200 OK`

### 5.2 `GET /hadith`

Tujuan:
- mengambil daftar perawi.

Contoh:

```bash
curl http://localhost:3000/hadith
```

Status:
- `200 OK`

Respons (ringkas):

```json
[
  {
    "name": "Abu Dawud",
    "slug": "abu-dawud",
    "total": 4419
  }
]
```

### 5.3 `GET /hadith/:narrator?page=1&limit=20`

Tujuan:
- mengambil hadits per perawi dengan pagination legacy.

Path params:
- `narrator`: slug perawi, contoh `abu-dawud`, `muslim`, `bukhari`.

Query params:
- `page`: integer positif, default `1`
- `limit`: integer positif, default `20`

Contoh:

```bash
curl "http://localhost:3000/hadith/abu-dawud?page=1&limit=2"
```

Status:
- `200 OK`
- `404 Not Found` (narrator tidak ada / query invalid / page out of range)

### 5.4 `GET /hadith/:narrator/:number`

Tujuan:
- mengambil satu hadits spesifik berdasarkan nomor.

Path params:
- `narrator`: slug perawi
- `number`: integer positif

Contoh:

```bash
curl http://localhost:3000/hadith/abu-dawud/1
```

Status:
- `200 OK`
- `404 Not Found` (narrator atau nomor tidak ditemukan / invalid)

### 5.5 `GET /hadith/all?page=1&limit=20&q=&narrator=`

Tujuan:
- agregasi lintas semua perawi,
- pencarian global di field `id` + `arab`,
- filter perawi opsional.

Query params:
- `page`: integer positif, default `1`
- `limit`: integer positif, default `20` (dibatasi maksimum `100`)
- `q`: keyword pencarian (opsional), dicari di `id` dan `arab`
- `narrator`: slug perawi (opsional), contoh `muslim`

Contoh penggunaan:

```bash
# feed global tanpa filter
curl "http://localhost:3000/hadith/all?page=1&limit=5"

# search global (latin)
curl "http://localhost:3000/hadith/all?page=1&limit=10&q=allah"

# search global (arab)
curl "http://localhost:3000/hadith/all?page=1&limit=10&q=%D8%A7%D9%84%D9%84%D9%87"

# filter perawi + search
curl "http://localhost:3000/hadith/all?page=1&limit=10&q=allah&narrator=muslim"
```

Status:
- `200 OK`
- `404 Not Found` (query invalid atau `narrator` filter tidak dikenal)

Respons modern:

```json
{
  "meta": {
    "page": 1,
    "limit": 10,
    "totalItems": 123,
    "totalPages": 13,
    "hasNext": true,
    "hasPrev": false
  },
  "filters": {
    "q": "allah",
    "narrator": "muslim"
  },
  "data": [
    {
      "narrator": {
        "slug": "muslim",
        "name": "Muslim"
      },
      "number": 1,
      "arab": "...",
      "id": "..."
    }
  ]
}
```

### 5.6 `GET /hadith/search?...`

Endpoint alias untuk `/hadith/all`.
Kontrak request dan response identik.

Contoh:

```bash
curl "http://localhost:3000/hadith/search?page=1&limit=10&q=allah&narrator=muslim"
```

## 6. Error Contract

Untuk kasus not found/invalid, payload legacy tetap dipertahankan:

```json
{
  "code": 404,
  "message": "not found"
}
```

Contoh skenario yang mengembalikan payload di atas:
- route tidak ada,
- `narrator` tidak valid,
- `number` bukan integer positif,
- `page`/`limit` tidak valid,
- `page` melebihi total halaman,
- filter `narrator` pada endpoint global tidak dikenal.

## 7. Cara Testing

Jalankan seluruh contract test:

```bash
bun test
```

Atau jalankan file test kontrak saja:

```bash
bun test test/api.contract.test.ts
```

Cakupan test saat ini:
- kontrak endpoint legacy,
- endpoint global `/hadith/all`,
- endpoint alias `/hadith/search`,
- pencarian `id + arab`,
- filter `narrator`,
- error contract legacy.

## 8. Benchmark Performa

Jalankan benchmark internal (tanpa expose port):

```bash
bun run bench
```

Custom iterasi:

```bash
BENCH_ITERATIONS=3000 BENCH_WARMUP=300 bun run bench
```

Skenario benchmark:
- endpoint legacy (`/hadith`, `/hadith/:narrator`, `/hadith/:narrator/:number`),
- feed global `/hadith/all`,
- filter global berdasarkan narrator,
- search global keyword latin dan arab,
- alias endpoint `/hadith/search`.

Metrik yang dilaporkan:
- `rps` (request per second)
- `total` (total waktu iterasi)
- `avg`, `min`, `p95`, `max` (ms per request)

### Hasil benchmark terbaru

Tanggal run: **13 Februari 2026**  
Perintah:

```bash
BENCH_ITERATIONS=100 BENCH_WARMUP=20 bun run bench
```

Hasil:

```txt
GET /hadith
  rps=12841.58 | total=7.79ms | avg=0.076ms | min=0.015ms | p95=0.162ms | max=1.920ms
GET /hadith/abu-dawud?page=1&limit=20
  rps=1344.87 | total=74.36ms | avg=0.740ms | min=0.340ms | p95=1.682ms | max=6.341ms
GET /hadith/abu-dawud/1
  rps=8229.30 | total=12.15ms | avg=0.121ms | min=0.040ms | p95=0.273ms | max=0.393ms
GET /hadith/all?page=1&limit=20
  rps=1869.71 | total=53.48ms | avg=0.534ms | min=0.342ms | p95=0.784ms | max=1.672ms
GET /hadith/all?page=1&limit=20&narrator=muslim
  rps=479.76 | total=208.44ms | avg=2.084ms | min=1.612ms | p95=2.463ms | max=5.960ms
GET /hadith/all?page=1&limit=20&q=allah
  rps=4.92 | total=20330.57ms | avg=203.305ms | min=157.631ms | p95=222.760ms | max=278.606ms
GET /hadith/all?page=1&limit=20&q=الله
  rps=10.66 | total=9377.87ms | avg=93.778ms | min=75.391ms | p95=111.832ms | max=152.053ms
GET /hadith/search?page=1&limit=20&q=allah&narrator=muslim
  rps=30.13 | total=3318.57ms | avg=33.185ms | min=29.239ms | p95=39.062ms | max=60.893ms
```

Interpretasi cepat:
- Endpoint tanpa keyword search sangat cepat karena langsung baca dari cache/index memory.
- Query search global lintas semua data (`q=...`) paling mahal karena harus scan data besar.
- Menambahkan `narrator` pada search global membuat performa jauh lebih baik karena ruang pencarian menyempit.
- Endpoint alias `/hadith/search` punya performa konsisten dengan kontrak yang sama seperti `/hadith/all`.

## 9. Catatan Performa Implementasi

Untuk endpoint global, data dinormalisasi dan diindeks satu kali saat startup (`data-store`).
Ini menghindari biaya merge ulang data setiap request, sehingga performa lebih stabil pada traffic berulang.

## 10. Lisensi

MIT
