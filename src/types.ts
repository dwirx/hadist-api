export type Narrator = {
  name: string;
  slug: string;
  total: number;
};

export type Hadith = {
  number: number;
  arab: string;
  id: string;
};

export type PackageInfo = {
  name?: string;
  license?: string;
  author?: string;
  repository?: unknown;
};
