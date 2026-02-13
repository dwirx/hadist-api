import { createApp } from '../src/app';
import type { PackageInfo } from '../src/types';

const packageInfo = (await Bun.file(new URL('../package.json', import.meta.url)).json()) as PackageInfo;

const app = createApp({
  baseUrl: 'http://localhost:3000',
  packageInfo,
});

type BenchmarkCase = {
  name: string;
  path: string;
};

type BenchmarkResult = {
  name: string;
  iterations: number;
  totalDurationMs: number;
  rps: number;
  avgMs: number;
  minMs: number;
  maxMs: number;
  p95Ms: number;
};

const percentile = (sorted: number[], p: number) => {
  if (sorted.length === 0) {
    return 0;
  }
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)
  );
  return sorted[index];
};

const benchmark = async (
  benchmarkCase: BenchmarkCase,
  iterations: number,
  warmupIterations: number
): Promise<BenchmarkResult> => {
  for (let i = 0; i < warmupIterations; i++) {
    const res = await app.handle(
      new Request(`http://localhost:3000${benchmarkCase.path}`)
    );
    if (res.status !== 200) {
      throw new Error(
        `Warmup failed for ${benchmarkCase.name}: status ${res.status}`
      );
    }
    await res.arrayBuffer();
  }

  const durations: number[] = [];
  const start = performance.now();
  for (let i = 0; i < iterations; i++) {
    const oneStart = performance.now();
    const res = await app.handle(
      new Request(`http://localhost:3000${benchmarkCase.path}`)
    );
    if (res.status !== 200) {
      throw new Error(
        `Benchmark failed for ${benchmarkCase.name}: status ${res.status}`
      );
    }
    await res.arrayBuffer();
    durations.push(performance.now() - oneStart);
  }

  const totalDurationMs = performance.now() - start;
  const rps = (iterations / totalDurationMs) * 1000;
  const sorted = [...durations].sort((a, b) => a - b);
  const avgMs = durations.reduce((sum, value) => sum + value, 0) / durations.length;

  return {
    name: benchmarkCase.name,
    iterations,
    totalDurationMs,
    rps,
    avgMs,
    minMs: sorted[0] ?? 0,
    maxMs: sorted[sorted.length - 1] ?? 0,
    p95Ms: percentile(sorted, 95),
  };
};

const iterations = Number(Bun.env.BENCH_ITERATIONS ?? 2000);
const warmupIterations = Number(Bun.env.BENCH_WARMUP ?? 200);

const benchmarkCases: BenchmarkCase[] = [
  { name: 'GET /hadith', path: '/hadith' },
  {
    name: 'GET /hadith/abu-dawud?page=1&limit=20',
    path: '/hadith/abu-dawud?page=1&limit=20',
  },
  { name: 'GET /hadith/abu-dawud/1', path: '/hadith/abu-dawud/1' },
  { name: 'GET /hadith/all?page=1&limit=20', path: '/hadith/all?page=1&limit=20' },
  {
    name: 'GET /hadith/all?page=1&limit=20&narrator=muslim',
    path: '/hadith/all?page=1&limit=20&narrator=muslim',
  },
  {
    name: 'GET /hadith/all?page=1&limit=20&q=allah',
    path: '/hadith/all?page=1&limit=20&q=allah',
  },
  {
    name: 'GET /hadith/all?page=1&limit=20&q=الله',
    path: '/hadith/all?page=1&limit=20&q=%D8%A7%D9%84%D9%84%D9%87',
  },
  {
    name: 'GET /hadith/search?page=1&limit=20&q=allah&narrator=muslim',
    path: '/hadith/search?page=1&limit=20&q=allah&narrator=muslim',
  },
];

const results: BenchmarkResult[] = [];
for (const item of benchmarkCases) {
  const result = await benchmark(item, iterations, warmupIterations);
  results.push(result);
}

console.log(`Benchmark iterations per endpoint: ${iterations}`);
console.log(`Warmup iterations per endpoint: ${warmupIterations}`);
for (const result of results) {
  console.log(
    `${result.name}
  rps=${result.rps.toFixed(2)} | total=${result.totalDurationMs.toFixed(2)}ms | avg=${result.avgMs.toFixed(3)}ms | min=${result.minMs.toFixed(3)}ms | p95=${result.p95Ms.toFixed(3)}ms | max=${result.maxMs.toFixed(3)}ms`
  );
}
