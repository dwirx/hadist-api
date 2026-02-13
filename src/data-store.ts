import type { GlobalHadith, Hadith, Narrator } from './types';

type DataStore = {
  narrators: Narrator[];
  hadithByNarrator: Record<string, Hadith[]>;
  allHadith: GlobalHadith[];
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
  const hadithByNarrator = Object.fromEntries(pairs);
  const allHadith = narrators.flatMap((narrator) =>
    (hadithByNarrator[narrator.slug] ?? []).map((item) => ({
      ...item,
      narratorSlug: narrator.slug,
      narratorName: narrator.name,
      idLower: item.id.toLowerCase(),
      arabLower: item.arab.toLowerCase(),
    }))
  );

  return {
    narrators,
    hadithByNarrator,
    allHadith,
  };
};

export const getDataStore = () => {
  if (!storePromise) {
    storePromise = createDataStore();
  }

  return storePromise;
};
