import { describe, expect, it } from 'bun:test';
import { createApp } from '../src/app';

const app = createApp({
  baseUrl: 'http://localhost:3000',
  packageInfo: {
    name: 'new-hadist-id',
    license: 'MIT',
    author: 'R.M. Reza (renomureza@gmail.com)',
    repository: {
      type: 'git',
      url: 'https://github.com/renomureza/hadis-api-id.git',
    },
  },
});

const requestJson = async (path: string) => {
  const res = await app.handle(new Request(`http://localhost:3000${path}`));
  const body = await res.json();
  return { res, body };
};

describe('API contract compatibility', () => {
  it('returns overview payload on /', async () => {
    const { res, body } = await requestJson('/');

    expect(res.status).toBe(200);
    expect(body).toEqual({
      name: 'new-hadist-id',
      license: 'MIT',
      author: 'R.M. Reza (renomureza@gmail.com)',
      repository: {
        type: 'git',
        url: 'https://github.com/renomureza/hadis-api-id.git',
      },
      endpoints: [
        'http://localhost:3000/hadith',
        'http://localhost:3000/hadith/abu-dawud?page=1&limit=20',
        'http://localhost:3000/hadith/abu-dawud/1',
        'http://localhost:3000/hadith/all?page=1&limit=20&q=&narrator=',
        'http://localhost:3000/hadith/search?page=1&limit=20&q=&narrator=',
      ],
    });
  });

  it('returns list of narrators on /hadith', async () => {
    const { res, body } = await requestJson('/hadith');

    expect(res.status).toBe(200);
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    expect(body[0]).toEqual({
      name: 'Abu Dawud',
      slug: 'abu-dawud',
      total: 4419,
    });
  });

  it('returns paginated hadith list on /hadith/:narrator', async () => {
    const { res, body } = await requestJson('/hadith/abu-dawud?page=1&limit=2');

    expect(res.status).toBe(200);
    expect(body.slug).toBe('abu-dawud');
    expect(body.pagination.currentPage).toBe(1);
    expect(body.pagination.pageSize).toBe(2);
    expect(body.items.length).toBe(2);
    expect(body.items[0].number).toBe(1);
  });

  it('returns single hadith on /hadith/:narrator/:number', async () => {
    const { res, body } = await requestJson('/hadith/abu-dawud/1');

    expect(res.status).toBe(200);
    expect(body.slug).toBe('abu-dawud');
    expect(body.number).toBe(1);
    expect(body).not.toHaveProperty('total');
  });

  it('returns global hadith feed on /hadith/all', async () => {
    const { res, body } = await requestJson('/hadith/all?page=1&limit=5');

    expect(res.status).toBe(200);
    expect(body.meta.page).toBe(1);
    expect(body.meta.limit).toBe(5);
    expect(body.meta.totalItems).toBeGreaterThan(0);
    expect(body.meta.totalPages).toBeGreaterThan(0);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBe(5);
    expect(body.data[0]).toHaveProperty('narrator.slug');
    expect(body.data[0]).toHaveProperty('narrator.name');
    expect(body.data[0]).toHaveProperty('arab');
    expect(body.data[0]).toHaveProperty('id');
    expect(body.data[0]).toHaveProperty('number');
  });

  it('supports global search on id + arab', async () => {
    const { res, body } = await requestJson(
      '/hadith/all?page=1&limit=10&q=%D8%A7%D9%84%D9%84%D9%87'
    );

    expect(res.status).toBe(200);
    expect(body.filters.q).toBe('الله');
    expect(body.data.length).toBeGreaterThan(0);
    expect(
      body.data.every((item: { id: string; arab: string }) => {
        const needle = 'الله';
        return item.id.includes(needle) || item.arab.includes(needle);
      })
    ).toBe(true);
  });

  it('supports narrator filter on global endpoint', async () => {
    const { res, body } = await requestJson(
      '/hadith/all?page=1&limit=5&narrator=muslim'
    );

    expect(res.status).toBe(200);
    expect(body.filters.narrator).toBe('muslim');
    expect(body.data.length).toBeGreaterThan(0);
    expect(
      body.data.every(
        (item: { narrator: { slug: string } }) =>
          item.narrator.slug === 'muslim'
      )
    ).toBe(true);
  });

  it('supports alias endpoint /hadith/search with same contract as /hadith/all', async () => {
    const { res, body } = await requestJson(
      '/hadith/search?page=1&limit=5&q=allah&narrator=muslim'
    );

    expect(res.status).toBe(200);
    expect(body).toHaveProperty('meta');
    expect(body).toHaveProperty('filters');
    expect(body).toHaveProperty('data');
    expect(body.filters.q).toBe('allah');
    expect(body.filters.narrator).toBe('muslim');
    expect(
      body.data.every(
        (item: { narrator: { slug: string } }) =>
          item.narrator.slug === 'muslim'
      )
    ).toBe(true);
  });

  it('returns legacy not found payload for unknown narrator filter on global endpoint', async () => {
    const { res, body } = await requestJson(
      '/hadith/all?page=1&limit=5&narrator=not-exists'
    );

    expect(res.status).toBe(404);
    expect(body).toEqual({
      code: 404,
      message: 'not found',
    });
  });

  it('returns legacy not found payload for unknown narrator', async () => {
    const { res, body } = await requestJson('/hadith/not-exists');

    expect(res.status).toBe(404);
    expect(body).toEqual({
      code: 404,
      message: 'not found',
    });
  });

  it('returns legacy not found payload for invalid query', async () => {
    const { res, body } = await requestJson('/hadith/abu-dawud?page=abc&limit=20');

    expect(res.status).toBe(404);
    expect(body).toEqual({
      code: 404,
      message: 'not found',
    });
  });

  it('returns legacy not found payload for out of range page', async () => {
    const { res, body } = await requestJson('/hadith/abu-dawud?page=999999&limit=20');

    expect(res.status).toBe(404);
    expect(body).toEqual({
      code: 404,
      message: 'not found',
    });
  });

  it('returns legacy not found payload for unknown hadith number', async () => {
    const { res, body } = await requestJson('/hadith/abu-dawud/999999');

    expect(res.status).toBe(404);
    expect(body).toEqual({
      code: 404,
      message: 'not found',
    });
  });

  it('returns legacy not found payload for invalid hadith number', async () => {
    const { res, body } = await requestJson('/hadith/abu-dawud/abc');

    expect(res.status).toBe(404);
    expect(body).toEqual({
      code: 404,
      message: 'not found',
    });
  });

  it('returns legacy not found payload for unknown route', async () => {
    const { res, body } = await requestJson('/unknown-route');

    expect(res.status).toBe(404);
    expect(body).toEqual({
      code: 404,
      message: 'not found',
    });
  });
});
