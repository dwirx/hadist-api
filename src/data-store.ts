import type { Hadith, Narrator } from './types';

type DataStore = {
  narrators: Narrator[];
  hadithByNarrator: Record<string, Hadith[]>;
};

let storePromise: Promise<DataStore> | null = null;

const readJson = async <T>(path: string): Promise<T> =>
  Bun.file(new URL(path, import.meta.url)).json<T>();

const createDataStore = async (): Promise<DataStore> => {
  const narrators = await readJson<Narrator[]>('./data/list.json');
  const pairs = await Promise.all(
    narrators.map(async (narrator) => {
      const hadith = await readJson<Hadith[]>(`./data/${narrator.slug}.json`);
      return [narrator.slug, hadith] as const;
    })
  );

  return {
    narrators,
    hadithByNarrator: Object.fromEntries(pairs),
  };
};

export const getDataStore = () => {
  if (!storePromise) {
    storePromise = createDataStore();
  }

  return storePromise;
};
