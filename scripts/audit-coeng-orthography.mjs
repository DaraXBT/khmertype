import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { applyCoengAuditExceptions } from '../lib/coeng-audit.ts';
import { SENTENCE_ENTRIES } from '../lib/sample-texts.ts';
import { VOCAB_ENTRIES } from '../lib/khmer-vocabulary.ts';

const ROOT = resolve(import.meta.dirname, '..');
const CONFIG_PATH = resolve(ROOT, 'config/coeng-audit.json');
const config = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'));
const TA = 'ត';
const DA = 'ដ';
const VALID_CONSONANTS = new Set([TA, DA]);

function fileSha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function callString(module, fn, value) {
  const inputLength = module.lengthBytesUTF8(value) + 1;
  const inputPointer = module._malloc(inputLength);
  module.stringToUTF8(value, inputPointer, inputLength);
  const outputPointer = fn(inputPointer);
  try {
    return module.UTF8ToString(outputPointer);
  } finally {
    module._free(inputPointer);
    module._ctda_free(outputPointer);
  }
}

let modulePromise;
async function loadCorrector() {
  modulePromise ??= (async () => {
    const wrapperPath = resolve(ROOT, 'scripts/vendor/coengtada/ctda.js');
    const imported = await import(pathToFileURL(wrapperPath).href);
    const createCtda = imported.default;
    assert.equal(typeof createCtda, 'function', 'Vendored corrector wrapper has no default factory.');
    const module = await createCtda();
    assert.equal(module._ctda_init(), 1, 'Vendored corrector model failed to initialize.');
    return module;
  })();
  return modulePromise;
}

async function collectFindings() {
  const module = await loadCorrector();
  const entries = [...SENTENCE_ENTRIES, ...VOCAB_ENTRIES];
  const findings = [];

  for (const entry of entries) {
    const corrected = callString(module, module._ctda_correct, entry.text);
    const predictions = JSON.parse(
      callString(module, module._ctda_predict_json, entry.text),
    );
    const acceptedCodePoints = [...entry.text];
    const predictedCodePoints = [...corrected];

    assert.equal(
      predictedCodePoints.length,
      acceptedCodePoints.length,
      `Corrector changed the codepoint length of ${entry.id}.`,
    );

    for (const [codePointIndex, probability] of predictions) {
      const accepted = acceptedCodePoints[codePointIndex];
      const predicted = predictedCodePoints[codePointIndex];
      if (accepted === predicted) continue;
      assert.ok(VALID_CONSONANTS.has(accepted), `${entry.id} has an invalid accepted site.`);
      assert.ok(VALID_CONSONANTS.has(predicted), `${entry.id} has an invalid predicted site.`);
      findings.push({
        entryId: entry.id,
        codePointIndex,
        accepted,
        predicted,
        probability,
      });
    }
  }
  return findings;
}

function formatFinding(finding) {
  return `${finding.entryId}@${finding.codePointIndex}: ` +
    `${finding.accepted} -> ${finding.predicted} (P(ដ)=${finding.probability.toFixed(4)})`;
}

test('vendored COENG corrector matches its pinned source artifacts', () => {
  assert.equal(
    config.source,
    'https://github.com/seanghay/khmer-coeng-tada-corrector',
  );
  assert.equal(config.commit, '033f214ce275838c74e282d37ac890e78eed612f');
  assert.ok(Array.isArray(config.artifacts) && config.artifacts.length === 3);
  for (const artifact of config.artifacts) {
    assert.equal(
      fileSha256(resolve(ROOT, artifact.path)),
      artifact.sha256,
      `Vendored artifact hash changed: ${artifact.path}`,
    );
  }
});

test('curated corpus matches the pinned COENG model or an exact reviewed exception', async () => {
  assert.ok(Array.isArray(config.exceptions), 'COENG audit exceptions must be an array.');
  const findings = await collectFindings();
  const { unreviewed, stale } = applyCoengAuditExceptions(findings, config.exceptions);

  assert.deepEqual(
    unreviewed,
    [],
    `Unreviewed COENG model findings:\n${unreviewed.map(formatFinding).join('\n')}`,
  );
  assert.deepEqual(
    stale,
    [],
    `Stale COENG audit exceptions:\n${stale.map((entry) => (
      `${entry.entryId}@${entry.codePointIndex}: ${entry.reason}`
    )).join('\n')}`,
  );
});
