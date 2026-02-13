import { createApp } from './src/app';
import type { PackageInfo } from './src/types';

const port = Number(Bun.env.PORT ?? 1945);
const baseUrl = Bun.env.BASE_URL ?? `http://localhost:${port}`;

const packageInfo = (await Bun.file(new URL('./package.json', import.meta.url)).json()) as PackageInfo;

const app = createApp({
  baseUrl,
  packageInfo,
});

app.listen(port);
console.log(`new-hadist-id listening on ${baseUrl}`);
