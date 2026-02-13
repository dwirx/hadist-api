import { Elysia } from 'elysia';
import { z } from 'zod';
import {
  getAllHadith,
  getHadithByNumber,
  getHadithList,
  getNarrators,
} from './hadith-service';
import { NotFoundError, legacyNotFoundPayload } from './errors';
import type { PackageInfo } from './types';

const narratorParamsSchema = z.object({
  narrator: z.string().trim().min(1),
});

const hadithParamsSchema = z.object({
  narrator: z.string().trim().min(1),
  number: z.coerce.number().int().positive(),
});

const hadithQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().default(20),
});

const hadithAllQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().default(20),
  q: z.string().trim().default(''),
  narrator: z.string().trim().default(''),
});

type AppOptions = {
  baseUrl: string;
  packageInfo: PackageInfo;
};

export const createApp = (options: AppOptions) =>
  new Elysia()
    .onError(({ code, error, set }) => {
      if (code === 'NOT_FOUND' || error instanceof NotFoundError) {
        set.status = 404;
        return legacyNotFoundPayload;
      }
    })
    .get('/', () => ({
      name: options.packageInfo.name,
      license: options.packageInfo.license,
      author: options.packageInfo.author,
      repository: options.packageInfo.repository,
      endpoints: [
        `${options.baseUrl}/hadith`,
        `${options.baseUrl}/hadith/abu-dawud?page=1&limit=20`,
        `${options.baseUrl}/hadith/abu-dawud/1`,
        `${options.baseUrl}/hadith/all?page=1&limit=20&q=&narrator=`,
        `${options.baseUrl}/hadith/search?page=1&limit=20&q=&narrator=`,
      ],
    }))
    .get('/hadith', async () => getNarrators())
    .get('/hadith/all', async ({ query }) => {
      const parsedQuery = hadithAllQuerySchema.safeParse(query);
      if (!parsedQuery.success) {
        throw new NotFoundError();
      }

      return getAllHadith(parsedQuery.data);
    })
    .get('/hadith/search', async ({ query }) => {
      const parsedQuery = hadithAllQuerySchema.safeParse(query);
      if (!parsedQuery.success) {
        throw new NotFoundError();
      }

      return getAllHadith(parsedQuery.data);
    })
    .get('/hadith/:narrator', async ({ params, query }) => {
      const parsedParams = narratorParamsSchema.safeParse(params);
      const parsedQuery = hadithQuerySchema.safeParse(query);

      if (!parsedParams.success || !parsedQuery.success) {
        throw new NotFoundError();
      }

      return getHadithList(
        parsedParams.data.narrator,
        parsedQuery.data.page,
        parsedQuery.data.limit
      );
    })
    .get('/hadith/:narrator/:number', async ({ params }) => {
      const parsedParams = hadithParamsSchema.safeParse(params);
      if (!parsedParams.success) {
        throw new NotFoundError();
      }

      return getHadithByNumber(
        parsedParams.data.narrator,
        parsedParams.data.number
      );
    });
