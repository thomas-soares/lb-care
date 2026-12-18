import { describe, expect, it } from 'vitest';
import {
  findCoverageViolations,
  getProductionSourceFiles,
} from './check-changed-coverage.mjs';

const baseline = { lines: 10.05, branches: 9.77 };

function makeSummary(fileLines = 85, fileBranches = 80, branchCount = 5) {
  return {
    total: {
      lines: { pct: baseline.lines },
      branches: { pct: baseline.branches },
    },
    'C:/workspace/lb-care/src/features/sample/feature.ts': {
      lines: { pct: fileLines },
      branches: { total: branchCount, pct: fileBranches },
    },
  };
}

describe('changed-file coverage policy', () => {
  it('accepts changed production files that meet the 80% targets', () => {
    expect(
      findCoverageViolations(
        makeSummary(),
        ['src/features/sample/feature.ts'],
        baseline,
      ),
    ).toEqual([]);
  });

  it('rejects changed files below 80% line coverage', () => {
    expect(
      findCoverageViolations(
        makeSummary(79.99),
        ['src/features/sample/feature.ts'],
        baseline,
      ),
    ).toContain(
      'src/features/sample/feature.ts has 79.99% line coverage; 80% is required.',
    );
  });

  it('rejects changed files below 80% branch coverage when they contain branches', () => {
    expect(
      findCoverageViolations(
        makeSummary(85, 79.99),
        ['src/features/sample/feature.ts'],
        baseline,
      ),
    ).toContain(
      'src/features/sample/feature.ts has 79.99% branch coverage; 80% is required.',
    );
  });

  it('does not require branch coverage when a changed file has no branches', () => {
    expect(
      findCoverageViolations(
        makeSummary(85, 0, 0),
        ['src/features/sample/feature.ts'],
        baseline,
      ),
    ).toEqual([]);
  });

  it('rejects any decrease below the recorded project baseline', () => {
    const summary = makeSummary();
    summary.total.lines.pct = 10.04;

    expect(findCoverageViolations(summary, [], baseline)).toContain(
      'Project line coverage dropped below its recorded 10.05% baseline.',
    );
  });

  it('fails when changed production code has no coverage report entry', () => {
    expect(
      findCoverageViolations(makeSummary(), ['src/new-feature.ts'], baseline),
    ).toContain('src/new-feature.ts has no coverage report entry.');
  });

  it('selects production TypeScript files and ignores tests, stories, and generated types', () => {
    expect(
      getProductionSourceFiles([
        'src/app/page.tsx',
        'src/app/page.test.tsx',
        'src/app/page.stories.tsx',
        'src/lib/database.types.d.ts',
        'docs/coverage.md',
      ]),
    ).toEqual(['src/app/page.tsx']);
  });
});
