import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The excuse: a group chat that cannot settle on a venue, and a speaker
// loyal enough to show up at every version of the plan. The twist is
// saved for the final three words, the cause is recognisably modern,
// and nobody is blamed but the chat itself — which the listener is
// probably in. Tightened from a 90-character draft to 86.
const entry =
  "Sorry I'm late — our group chat moved the venue three times, and I attended all three.";

function validate(text: string): { chars: number; words: number } {
  const chars = [...text].length;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (chars < 1 || chars > 160) {
    throw new Error(`entry must be 1-160 characters, got ${chars}`);
  }
  if (text.trim().length === 0) {
    throw new Error("entry must not be blank");
  }
  if (text !== text.trim()) {
    throw new Error("entry must not have leading or trailing whitespace");
  }
  if (/[\r\n]/.test(text)) {
    throw new Error("entry must be a single line");
  }
  if (/\s{2,}/.test(text)) {
    throw new Error("entry must not contain repeated whitespace");
  }
  if (!/[.!?]$/.test(text)) {
    throw new Error("entry must end with sentence punctuation");
  }
  const sentenceEnds = text.match(/[.!?](?=\s|$)/g) ?? [];
  if (sentenceEnds.length !== 1) {
    throw new Error(
      `entry must be exactly one sentence, got ${sentenceEnds.length}`,
    );
  }
  return { chars, words };
}

function assertEntryLine(text: string): void {
  // Hard gate for the contest rules: one line, 1-160 characters.
  // Runs after validate() so a bad edit to the final line fails loudly
  // here instead of shipping a disqualified entry.txt.
  const chars = [...text].length;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (/[\r\n]/.test(text)) {
    throw new Error("assertEntryLine: entry must be a single line");
  }
  if (chars < 1 || chars > 160) {
    throw new Error(
      `assertEntryLine: entry must be 1-160 characters, got ${chars}`,
    );
  }
  if (words < 1) {
    throw new Error("assertEntryLine: entry must contain at least one word");
  }
  if (text !== text.trim()) {
    throw new Error(
      "assertEntryLine: entry must not have leading or trailing whitespace",
    );
  }
  console.log(`assertEntryLine ok: ${chars} characters, ${words} words`);
}

function auditEntryShape(text: string): string {
  // Second pair of eyes, written for this repair pass: the gate counts
  // characters, but a late excuse also has to land in one reading.
  // These checks mirror how a judge skims the line, not the rulebook.
  const findings: string[] = [];
  const clauses = text.split(/[,;:]/).map((part) => part.trim());
  if (clauses.length < 2) {
    findings.push("no pause before the punchline");
  }
  const longestClause = Math.max(...clauses.map((part) => part.length));
  if (longestClause > 70) {
    findings.push(`longest clause runs ${longestClause} characters`);
  }
  const apologyOpens = /^sorry\b/i.test(text);
  if (!apologyOpens) {
    findings.push("does not open with the apology");
  }
  const blameCount = (text.match(/\byou\b/gi) ?? []).length;
  if (blameCount > 0) {
    findings.push(`blames the listener ${blameCount} time(s)`);
  }
  const digitCount = (text.match(/\d/g) ?? []).length;
  if (digitCount > 0) {
    findings.push("spells a number as digits instead of words");
  }
  if (findings.length > 0) {
    throw new Error(`auditEntryShape: ${findings.join("; ")}`);
  }
  return `auditEntryShape ok: ${clauses.length} clauses, longest ${longestClause} characters`;
}

function resolveOutputDir(): string {
  const preferred = process.env.MAKEFUN_OUTPUT_DIR;
  if (preferred) {
    mkdirSync(preferred, { recursive: true });
    return preferred;
  }
  try {
    mkdirSync("/output", { recursive: true });
    return "/output";
  } catch {
    const fallback = join(process.cwd(), "out");
    mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

// Run the guards before anything is written: a failed check here is
// cheaper than a disqualified entry.txt at the gate.
const { chars, words } = validate(entry);
assertEntryLine(entry);
console.log(auditEntryShape(entry));
// The excuse only works spoken in one breath, so refuse anything that
// would need a second sentence to explain itself.
if (words > 30) {
  throw new Error(`one breath only: ${words} words is a speech, not an excuse`);
}
const outDir = resolveOutputDir();
const outPath = join(outDir, "entry.txt");
writeFileSync(outPath, entry, "utf8");
console.log(entry);
console.log(
  `${chars} characters, ${words} words, ${Buffer.byteLength(entry, "utf8")} bytes -> ${outPath}`,
);
