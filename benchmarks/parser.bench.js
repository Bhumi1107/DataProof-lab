// Run from the repository root: node benchmarks/parser.bench.js
// Measures parsing only, not upload, profiling or browser rendering.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');

const source = fs.readFileSync(path.join(__dirname, '..', 'parser.js'), 'utf8');
const parse = vm.runInNewContext(source + '\nparseCSV');
const sizes = [1000, 10000, 100000];
const repetitions = 7;

function generateCSV(count) {
  const records = ['id,name,score,note'];
  for (let i = 0; i < count; i++) {
    records.push(`${i},"Student, ${i}",${i % 100},"line 1\nline 2"`);
  }
  return records.join('\n');
}

function verify(rows, count) {
  assert.equal(rows.length, count + 1);
  assert.equal(rows[0].join(','), 'id,name,score,note');
  for (let i = 0; i < count; i++) {
    const row = rows[i + 1];
    assert.equal(row.length, 4);
    assert.equal(row[0], String(i));
    assert.equal(row[1], `Student, ${i}`);
    assert.equal(row[2], String(i % 100));
    assert.equal(row[3], 'line 1\nline 2');
  }
}

function benchmark(count) {
  const csv = generateCSV(count);
  verify(parse(csv), count); // warm-up, outside timing
  const times = [];
  for (let i = 0; i < repetitions; i++) {
    const start = performance.now();
    const rows = parse(csv);
    times.push(performance.now() - start);
    verify(rows, count); // correctness checks outside timing
  }
  times.sort((a, b) => a - b);
  return { rows: count, bytes: Buffer.byteLength(csv), runs: repetitions,
    median_ms: Number(times[3].toFixed(2)), min_ms: Number(times[0].toFixed(2)),
    max_ms: Number(times[6].toFixed(2)) };
}

console.log(JSON.stringify({ node: process.version, platform: process.platform,
  arch: process.arch, results: sizes.map(benchmark) }, null, 2));
