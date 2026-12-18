import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const LINE_TARGET = 80;
const BRANCH_TARGET = 80;

export function getProductionSourceFiles(paths) {
  return paths
    .map((filePath) => filePath.replaceAll('\\', '/'))
    .filter(
      (filePath) =>
        /^src\/.+\.tsx?$/.test(filePath) &&
        !/\.(test|stories)\.(ts|tsx)$/.test(filePath) &&
        !/\.d\.ts$/.test(filePath) &&
        !/\/types\//.test(filePath),
    );
}

function findCoverageEntry(summary, filePath) {
  const normalizedPath = filePath.replaceAll('\\', '/').toLowerCase();

  return Object.entries(summary).find(([reportedPath]) => {
    const normalizedReportedPath = reportedPath
      .replaceAll('\\', '/')
      .toLowerCase();
    return (
      normalizedReportedPath === normalizedPath ||
      normalizedReportedPath.endsWith(`/${normalizedPath}`)
    );
  })?.[1];
}

export function findCoverageViolations(summary, changedFiles, baseline) {
  const violations = [];
  const totalLineCoverage = summary.total?.lines?.pct;
  const totalBranchCoverage = summary.total?.branches?.pct;

  if (totalLineCoverage < baseline.lines) {
    violations.push(
      `Project line coverage dropped below its recorded ${baseline.lines.toFixed(2)}% baseline.`,
    );
  }

  if (totalBranchCoverage < baseline.branches) {
    violations.push(
      `Project branch coverage dropped below its recorded ${baseline.branches.toFixed(2)}% baseline.`,
    );
  }

  for (const filePath of changedFiles) {
    const entry = findCoverageEntry(summary, filePath);

    if (!entry) {
      violations.push(`${filePath} has no coverage report entry.`);
      continue;
    }

    const lineCoverage = entry.lines?.pct ?? 0;
    const branchCoverage = entry.branches?.pct ?? 0;
    const branchCount = entry.branches?.total ?? 0;

    if (lineCoverage < LINE_TARGET) {
      violations.push(
        `${filePath} has ${lineCoverage}% line coverage; ${LINE_TARGET}% is required.`,
      );
    }

    if (branchCount > 0 && branchCoverage < BRANCH_TARGET) {
      violations.push(
        `${filePath} has ${branchCoverage}% branch coverage; ${BRANCH_TARGET}% is required.`,
      );
    }
  }

  return violations;
}

async function main() {
  const coveragePath = new URL(
    '../coverage/coverage-summary.json',
    import.meta.url,
  );
  const baselinePath = new URL('../coverage-baseline.json', import.meta.url);
  const [summaryText, baselineText] = await Promise.all([
    readFile(coveragePath, 'utf8'),
    readFile(baselinePath, 'utf8'),
  ]);
  const summary = JSON.parse(summaryText);
  const baseline = JSON.parse(baselineText);
  const base = process.env.COVERAGE_BASE ?? 'origin/main';
  const changedPaths = execFileSync(
    'git',
    ['diff', '--name-only', '--diff-filter=ACMRT', base, '--'],
    { encoding: 'utf8' },
  )
    .split(/\r?\n/)
    .filter(Boolean);
  const untrackedPaths = execFileSync(
    'git',
    ['ls-files', '--others', '--exclude-standard'],
    { encoding: 'utf8' },
  )
    .split(/\r?\n/)
    .filter(Boolean);
  const changedFiles = getProductionSourceFiles([
    ...new Set([...changedPaths, ...untrackedPaths]),
  ]);
  const violations = findCoverageViolations(summary, changedFiles, baseline);

  if (violations.length > 0) {
    console.error('Coverage policy failed:');
    for (const violation of violations) console.error(`- ${violation}`);
    process.exitCode = 1;
    return;
  }

  console.log(
    `Coverage policy passed. Project baseline: ${baseline.lines}% lines and ${baseline.branches}% branches.`,
  );
  if (changedFiles.length === 0) {
    console.log(
      'No changed production TypeScript files found; the 80% changed-file gate was skipped.',
    );
  } else {
    console.log(
      `Checked ${changedFiles.length} changed production file(s) against the 80% targets.`,
    );
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main();
}
