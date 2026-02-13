import { NotFoundError } from './errors';
import { paginate } from './paginate';
import { getDataStore } from './data-store';

const findNarrator = async (slug: string) => {
  const store = await getDataStore();
  return store.narrators.find((narrator) => narrator.slug === slug);
};

export const getNarrators = async () => {
  const store = await getDataStore();
  return store.narrators;
};

export const getHadithList = async (
  narratorSlug: string,
  page = 1,
  limit = 20
) => {
  const store = await getDataStore();
  const narrator = await findNarrator(narratorSlug);

  if (!narrator) {
    throw new NotFoundError();
  }

  const hadiths = store.hadithByNarrator[narrator.slug];
  if (!hadiths) {
    throw new NotFoundError();
  }

  const pagination = paginate(hadiths.length, page, limit);
  if (page > pagination.totalPages) {
    throw new NotFoundError();
  }

  return {
    ...narrator,
    pagination,
    items: hadiths.slice(pagination.startIndex, pagination.endIndex + 1),
  };
};

export const getHadithByNumber = async (
  narratorSlug: string,
  hadithNumber: number
) => {
  const store = await getDataStore();
  const narrator = await findNarrator(narratorSlug);

  if (!narrator) {
    throw new NotFoundError();
  }

  const hadith = store.hadithByNarrator[narratorSlug]?.find(
    (item) => item.number === hadithNumber
  );
  if (!hadith) {
    throw new NotFoundError();
  }

  const { total: _, ...narratorWithoutTotal } = narrator;
  return {
    ...narratorWithoutTotal,
    ...hadith,
  };
};
