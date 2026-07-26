export interface CorpusManifest {
  version: string;
  locale: 'km';
  license: 'MIT';
  reviewStatus: 'pending' | 'approved';
  reviews: CorpusReviewRecord[];
  methodology: string;
}

export type CorpusReviewRole = 'khmer-language' | 'nida-usability';
export type CorpusReviewDecision = 'pending' | 'approved' | 'changes-requested';

export interface CorpusReviewRecord {
  reviewerId: string;
  role: CorpusReviewRole;
  decision: CorpusReviewDecision;
  reviewedAt: `${number}-${number}-${number}` | null;
  evidencePath: string;
}

export interface CorpusEntry<Category extends string = string> {
  id: string;
  category: Category;
  text: string;
}

export const CORPUS_MANIFEST: CorpusManifest = {
  version: '2.0.0',
  locale: 'km',
  license: 'MIT',
  reviewStatus: 'pending',
  reviews: [
    {
      reviewerId: 'khmer-reviewer-01',
      role: 'khmer-language',
      decision: 'pending',
      reviewedAt: null,
      evidencePath: 'docs/reviews/evidence/corpus-language-v2.json',
    },
    {
      reviewerId: 'nida-reviewer-01',
      role: 'nida-usability',
      decision: 'pending',
      reviewedAt: null,
      evidencePath: 'docs/reviews/evidence/nida-usability-v2.json',
    },
  ],
  methodology: 'A pinned COENG TA/DA model provides a reproducible corpus preflight; independent Khmer language and NiDA usability reviews remain required for release.',
};
