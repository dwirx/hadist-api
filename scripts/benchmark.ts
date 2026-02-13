import { createApp } from '../src/app';
import type { PackageInfo } from '../src/types';

const packageInfo = (await Bun.file(new URL('../package.json', import.meta.url)).json()) as PackageInfo;

const app = createApp({
  baseUrl: 'http://localhost:3000',
  packageInfo,
});

const benchmark = async (name: string, path: string, iterations: number) => {
  const start = performance.now();

  for (let i = 0; i < iterations; i++) {
    const res = await app.handle(new Request(`http://localhost:3000${path}`));
    if (res.status !== 200) {
      throw new Error(`Benchmark failed for ${name}: status ${res.status}`);
    }
    await res.arrayBuffer();
  }

  const durationMs = performance.now() - start;
  const rps = (iterations / durationMs) * 1000;

  return {
    name,
    iterations,
    durationMs,
    rps,
  };
};

const iterations = Number(Bun.env.BENCH_ITERATIONS ?? 2000);

const results = await Promise.all([
  benchmark('GET /hadith', '/hadith', iterations),
  benchmark('GET /hadith/abu-dawud?page=1&limit=20', '/hadith/abu-dawud?page=1&limit=20', iterations),
  benchmark('GET /hadith/abu-dawud/1', '/hadith/abu-dawud/1', iterations),
]);

console.log(`Benchmark iterations per endpoint: ${iterations}`);
for (const result of results) {
  console.log(
    `${result.name} -> ${result.rps.toFixed(2)} req/s (${result.durationMs.toFixed(2)} ms total)`
  );
}
