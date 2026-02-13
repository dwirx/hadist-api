import { NotFoundError } from './errors';
import { paginate } from './paginate';
import { getDataStore } from './data-store';
import type { GlobalHadith } from './types';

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

const MAX_LIMIT = 100;
const MAX_QUERY_LENGTH = 200;

type GlobalHadithFilters = {
  page?: number;
  limit?: number;
  q?: string;
  narrator?: string;
};

const rankHit = (item: GlobalHadith, needle: string) => {
  if (item.idLower.startsWith(needle)) {
    return 0;
  }
  if (item.idLower.includes(needle)) {
    return 1;
  }
  return 2;
};

export const getAllHadith = async (filters: GlobalHadithFilters = {}) => {
  const store = await getDataStore();
  const page = filters.page ?? 1;
  const limit = Math.min(filters.limit ?? 20, MAX_LIMIT);
  const narrator = filters.narrator?.trim();
  const q = (filters.q ?? '').trim().slice(0, MAX_QUERY_LENGTH);
  const needle = q.toLowerCase();

  if (narrator) {
    const exists = store.narrators.some((item) => item.slug === narrator);
    if (!exists) {
      throw new NotFoundError();
    }
  }

  let items = store.allHadith;
  if (narrator) {
    items = items.filter((item) => item.narratorSlug === narrator);
  }
  if (needle.length > 0) {
    items = items.filter(
      (item) => item.idLower.includes(needle) || item.arabLower.includes(needle)
    );
    items = [...items].sort((a, b) => {
      const scoreDiff = rankHit(a, needle) - rankHit(b, needle);
      if (scoreDiff !== 0) {
        return scoreDiff;
      }
      const slugDiff = a.narratorSlug.localeCompare(b.narratorSlug);
      if (slugDiff !== 0) {
        return slugDiff;
      }
      return a.number - b.number;
    });
  }

  const totalItems = items.length;
  if (totalItems === 0) {
    return {
      meta: {
        page,
        limit,
        totalItems: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: page > 1,
      },
      filters: {
        q,
        narrator: narrator ?? '',
      },
      data: [],
    };
  }

  const pagination = paginate(totalItems, page, limit);
  if (page > pagination.totalPages) {
    throw new NotFoundError();
  }

  const data = items.slice(pagination.startIndex, pagination.endIndex + 1).map(
    (item) => ({
      narrator: {
        slug: item.narratorSlug,
        name: item.narratorName,
      },
      number: item.number,
      arab: item.arab,
      id: item.id,
    })
  );

  return {
    meta: {
      page,
      limit,
      totalItems,
      totalPages: pagination.totalPages,
      hasNext: page < pagination.totalPages,
      hasPrev: page > 1,
    },
    filters: {
      q,
      narrator: narrator ?? '',
    },
    data,
  };
};
