const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const parse = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'parser.js'), 'utf8') + '\nparseCSV');
const plain = x => JSON.parse(JSON.stringify(x));

test('preserves Unicode, leading zeroes and whitespace without coercion', () => {
  assert.deepEqual(plain(parse('name,id\n東京,001\nनमस्ते, 02 ')), [['name','id'],['東京','001'],['नमस्ते',' 02 ']]);
});
test('retains trailing empty cells and explicitly quoted empty rows', () => {
  assert.deepEqual(plain(parse('a,b,c\n1,2,\n,,\n')), [['a','b','c'],['1','2',''],['','','']]);
  assert.deepEqual(plain(parse('a\n""\n')), [['a'],['']]);
});
test('handles lone carriage returns and mixed record endings', () => {
  assert.deepEqual(plain(parse('a,b\r1,2\r\n3,4\n5,6')), [['a','b'],['1','2'],['3','4'],['5','6']]);
});
test('preserves CRLF inside a quoted field', () => {
  assert.deepEqual(plain(parse('a,b\r\n1,"line 1\r\nline 2"')), [['a','b'],['1','line 1\r\nline 2']]);
});
test('rejects characters after a closing quote and quotes in bare text', () => {
  assert.throws(() => parse('a\n"x"z'), /after a quoted value/);
  assert.throws(() => parse('a\nx"y'), /Unexpected quotation/);
});
test('handles a moderately sized synthetic CSV without dropping rows', () => {
  const rows = Array.from({length:5000}, (_,i) => i + ',value ' + i);
  const result = parse('id,value\n' + rows.join('\n'));
  assert.equal(result.length, 5001);
  assert.deepEqual(plain(result[5000]), ['4999','value 4999']);
});
