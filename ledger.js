/* Patents & Business | reviewed evidence pairs */
const Ledger = (() => {
  'use strict';
  const format = 'patent-ledger/1';
  const columns = 'id,type,company_id,company,hq,market,document,family,event_date,available,title,source,passage'.split(',');
  const reviewFields = ['patent', 'disclosure', 'reviewed', 'reason'];
  const limit = 2 * 1024 * 1024;
  const canRead = text => new TextEncoder().encode(text).length <= limit;
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const date = value => /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

  function csv(text) {
    const rows = [];
    let row = [], field = '', quote = false, closed = false;
    // An extra newline flushes a final unterminated row. Quoted newlines stay intact.
    for (let i = 0; i <= text.length; i++) {
      const ch = text[i] ?? '\n';
      if (quote) {
        if (ch !== '"') field += ch;
        else if (text[i + 1] === '"') { field += '"'; i++; }
        else { quote = false; closed = true; }
      } else if (ch === ',' || ch === '\n' || ch === '\r') {
        row.push(field);
        check(row.length <= columns.length, 'Too many CSV columns.');
        field = ''; closed = false;
        if (ch !== ',') {
          if (row.length > 1 || row[0]) rows.push(row);
          check(rows.length <= 2501, 'Limit of 2,500 facts.');
          row = [];
          if (ch === '\r' && text[i + 1] === '\n') i++;
        }
      } else {
        check(!closed, 'Unexpected text after a quoted field.');
        if (ch === '"') { check(!field, 'Unexpected quote.'); quote = true; }
        else field += ch;
      }
    }
    check(!quote, 'Unclosed CSV quote.');
    const header = rows.shift();
    check(header && columns.every(k => header.includes(k)), 'Use the template headings exactly.');
    return rows.map((values, i) => {
      check(values.length === header.length, 'Wrong column count at CSV record ' + (i + 2));
      return Object.fromEntries(header.map((k, j) => [k, values[j]]));
    });
  }

  function shape(obj, fields, where) {
    check(obj && typeof obj === 'object' && !Array.isArray(obj) &&
      Object.keys(obj).length === fields.length && fields.every(k => Object.hasOwn(obj, k)),
      where + ' needs exactly these fields — ' + fields.join(', '));
  }
  function strings(obj, fields, where) {
    shape(obj, fields, where);
    for (const key of fields) {
      const value = obj[key];
      const max = key === 'passage' ? 4000 : key === 'source' ? 1200 : 600;
      check(typeof value === 'string' && value.length <= max && !value.includes('\u0000') &&
        (key === 'family' || value.trim()), where + ' has an empty or invalid ' + key);
    }
  }
  function validate(project) {
    shape(project, ['format', 'fictional', 'facts', 'links'], 'Project');
    check(project.format === format && typeof project.fictional === 'boolean', 'Unknown project format.');
    const { facts, links } = project;
    check(Array.isArray(facts) && facts.length && facts.length <= 2500, 'Use 1–2,500 facts.');
    check(Array.isArray(links) && links.length <= 5000, 'Limit of 5,000 links.');
    const byId = new Map(), pairs = new Set();
    const identifier = /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/;
    facts.forEach((r, i) => {
      const label = 'Fact ' + (i + 1);
      strings(r, columns, label);
      check(identifier.test(r.id) && identifier.test(r.company_id), label + ' needs stable IDs.');
      check(!byId.has(r.id), 'Duplicate ID ' + r.id);
      check(['patent', '10-K', '20-F', 'report'].includes(r.type), label + ' has unknown type.');
      check(r.type === 'patent' ? identifier.test(r.family) : r.family === '', label + ' needs a family for patent events only.');
      check(/^[A-Z]{2}$/.test(r.hq) && /^[A-Z]{2}$/.test(r.market), label + ' needs two-letter uppercase country or office codes.');
      check(date(r.event_date) && date(r.available) && r.available >= r.event_date, label + ' has invalid or reversed dates.');
      byId.set(r.id, r);
    });
    links.forEach((link, i) => {
      const label = 'Review ' + (i + 1);
      strings(link, reviewFields, label);
      const p = byId.get(link.patent), d = byId.get(link.disclosure);
      check(p?.type === 'patent' && d && d.type !== 'patent' && p.company_id === d.company_id,
        label + ' must join one patent and one disclosure with the same company ID.');
      check(date(link.reviewed) && link.reviewed >= p.available && link.reviewed >= d.available, label + ' predates the evidence or has an invalid date.');
      const key = p.id + '/' + d.id;
      check(!pairs.has(key), 'This pair is already reviewed.');
      pairs.add(key);
    });
    check(canRead(JSON.stringify(project)), 'Project exceeds 2 MiB when saved.');
    return project;
  }
  function read(text) {
    check(canRead(text), 'File exceeds 2 MiB.');
    text = text.replace(/^\uFEFF/, '');
    return validate(text.trimStart().startsWith('{') ? JSON.parse(text) :
      { format, fictional: false, facts: csv(text), links: [] });
  }
  function asOf(project, cutoff, company = '', office = '', country = '') {
    const facts = project.facts.filter(r => (!cutoff || r.available <= cutoff) &&
      (!company || r.company_id === company) &&
      (r.type === 'patent' ? !office || r.market === office : !country || r.market === country))
      .sort((a, b) => b.available.localeCompare(a.available) || a.id.localeCompare(b.id));
    const ids = new Set(facts.map(r => r.id));
    const links = project.links.filter(l => (!cutoff || l.reviewed <= cutoff) && ids.has(l.patent) && ids.has(l.disclosure));
    return { patents: facts.filter(r => r.type === 'patent'), disclosures: facts.filter(r => r.type !== 'patent'), links };
  }
  return { format, columns, limit, validate, read, asOf };
})();
if (typeof module !== 'undefined') module.exports = Ledger;
