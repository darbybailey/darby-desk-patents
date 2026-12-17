'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./ledger.js');
const csv = [
  L.columns.join(','),
  'P1,patent,001,Fictional Demo,GB,DE,D01,F01,2020-01-01,2022-03-09,Publication,p. 1,"Foil, ""test"" layer"',
  'R1,20-F,001,Fictional Demo,GB,FR,D02,,2023-01-01,2023-04-09,Report,p. 4,"A foil\nlayer"',
  'R2,10-K,002,Fictional Demo,US,GB,D03,,2023-01-01,2023-06-01,Report,p. 3,Cloth'
].join('\r\n');
const link = {patent:'P1', disclosure:'R1', reviewed:'2023-04-20', reason:'Fictional comparison only.'};
const project = () => L.validate({...L.read(csv), links:[{...link}]});

test('UTF-8 BOM, quotes, multiline fields, leading zeros and snapshot round trip', () => {
  const p = L.read('\uFEFF' + csv + '\r\n');
  assert.equal(p.facts[0].passage, 'Foil, "test" layer');
  assert.equal(p.facts[1].passage, 'A foil\nlayer');
  assert.equal(p.facts[1].company_id, '001');
  assert.deepEqual(L.read(JSON.stringify(project())), project());
});
test('Events and reviews enter the view on their own available dates', () => {
  const p = project();
  assert.equal(L.asOf(p, '2022-03-08').patents.length, 0);
  assert.equal(L.asOf(p, '2022-03-09').patents.length, 1);
  assert.equal(L.asOf(p, '2023-04-09').disclosures.length, 1);
  assert.equal(L.asOf(p, '2023-04-19').links.length, 0);
  assert.equal(L.asOf(p, '2023-04-20').links.length, 1);
});
test('Office and operating market scope links independently of headquarters', () => {
  const p = project();
  assert.equal(L.asOf(p, '', '001', 'DE', 'FR').links.length, 1);
  assert.equal(L.asOf(p, '', '001', 'GB', 'FR').links.length, 0);
  assert.equal(L.asOf(p, '', '001', 'DE', 'GB').links.length, 0);
});
test('Matching names cannot bridge different company IDs', () => {
  const p = project();
  p.links[0].disclosure = 'R2';
  p.links[0].reviewed = '2024-01-01';
  assert.throws(() => L.validate(p), /company ID/);
});
test('Reject missing evidence, reversed roles, blank reasons, early or duplicate reviews', () => {
  for (const edit of [{patent:'missing'},{patent:'R1', disclosure:'P1'},{reason:' '},{reviewed:'2023-04-08'}]) {
    assert.throws(() => L.validate({...project(),links:[{...link,...edit}]}));
  }
  assert.throws(() => L.validate({...project(),links:[link,link]}), /already reviewed/);
});
test('Malformed data fails validation', () => {
  for (const bad of [csv.replace('R2,','P1,'),csv.replace('2020-01-01','2020-02-30'),
    csv.replace('D01,F01','D01,'),csv.replace('2020-01-01','2023-01-01'),
    csv.replace('company_id','company'),csv + ',extra', csv + '\n"open', csv + '"',
    JSON.stringify({...project(), unknown:true}), 'x'.repeat(L.limit+1)]) {
    assert.throws(() => L.read(bad));
  }
});
