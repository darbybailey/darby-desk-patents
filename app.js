'use strict';
const $ = id => document.getElementById(id);
const make = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
let project, patent, disclosure, dirty = false;
function say(text) { $('status').textContent = text; }
function replaceOK() {
  return (!dirty && !$('reason').value) || confirm('Replace unsaved work in this tab?');
}
function options(id, values) {
  const box = $(id);
  box.replaceChildren(new Option('All', ''));
  for (const v of [...new Set(values)].sort()) box.add(new Option(v, v));
}
function start(next) {
  project = Ledger.validate(next);
  dirty = false;
  patent = disclosure = null;
  $('badge').textContent = project.fictional ? 'Fictional example' : 'Imported project';
  options('company', project.facts.map(r => r.company_id));
  options('office', project.facts.filter(r => r.type === 'patent').map(r => r.market));
  options('country', project.facts.filter(r => r.type !== 'patent').map(r => r.market));
  $('cutoff').value = '';
  filters.forEach(field => field.dataset.saved = '');
  render();
}
function list(id, records, selected, linked, empty, choose) {
  const box = $(id);
  const nodes = records.map(r => {
    const button = make('button');
    button.setAttribute('aria-pressed', String(selected === r));
    button.append(make('span', r.available + '  /  ' + r.market + '  /  ' + (r.family || r.type), 'mono'),
      make('strong', r.title), make('span', r.company + ' · ' + r.id + (linked.has(r.id) ? ' · Reviewed' : '')));
    button.onclick = () => {
      if ($('reason').value && !confirm('Discard this unsaved reason?')) return;
      choose(r); render();
      box.querySelector('[aria-pressed=true]').focus();
    };
    return button;
  });
  box.replaceChildren(...(nodes.length ? nodes : [make('p', empty)]));
  const selectedRow = box.querySelector('[aria-pressed=true]');
  if (selectedRow) box.scrollTop = Math.max(0, selectedRow.offsetTop - box.offsetTop - 30);
}
function evidence(r) {
  const item = make('article');
  item.append(make('h3', r.title), make('p', r.company + ' · ' + r.company_id + ' · HQ ' + r.hq),
    make('p', r.document + (r.family ? ' · Family ' + r.family + ' · Office ' : ' · ' + r.type + ' · Country ') + r.market),
    make('p', 'Event ' + r.event_date + ' · Available ' + r.available),
    make('blockquote', r.passage), make('cite', r.source));
  return item;
}
function change(links, note) {
  project = Ledger.validate({ ...project, links });
  dirty = true;
  render(); say(note + ' Save the project to keep the change.');
}
function count(n, singular, plural = singular + 's') {
  return n + ' ' + (n === 1 ? singular : plural);
}
function render() {
  const cutoff = $('cutoff').value;
  const { patents, disclosures, links } = Ledger.asOf(project, cutoff, $('company').value, $('office').value, $('country').value);
  if (!patents.includes(patent)) patent = patents[0];
  const others = patent ? disclosures.filter(r => r.company_id === patent.company_id) : disclosures;
  if (!others.includes(disclosure)) disclosure = others[0];
  $('partner').textContent = patent ? 'Company ' + patent.company_id : 'All companies';
  $('counts').replaceChildren(...[
    count(new Set(patents.map(r => r.family)).size, 'family', 'families'),
    count(patents.length, 'patent event'),
    count(others.length, 'matching disclosure'),
    count(links.length, 'reviewed pair')
  ].map(s => make('span', s)));
  list('patents', patents, patent, new Set(links.map(l => l.patent)), 'No patent events in scope.', r => { patent = r; disclosure = null; });
  list('disclosures', others, disclosure, new Set(links.filter(l => l.patent === patent?.id).map(l => l.disclosure)),
    'No matching disclosure for this company ID. Try clearing filters.', r => { disclosure = r; });
  const chosen = [patent, disclosure].filter(Boolean);
  $('pair').textContent = chosen.map(r => r.id).join(' / ');
  $('evidence').replaceChildren(...chosen.map(evidence));
  const current = links.find(l => l.patent === patent?.id && l.disclosure === disclosure?.id);
  $('reviewed').replaceChildren();
  $('review').hidden = !!(current || cutoff || !patent || !disclosure);
  $('reason').value = '';
  if (current) {
    $('reviewed').append(make('p', 'Reviewed ' + current.reviewed + ' · ' + current.reason));
    if (!cutoff) {
      const remove = make('button', 'Remove link');
      remove.onclick = () => {
        if (confirm('Remove this review from the current project?')) change(project.links.filter(l => l !== current), 'Link removed.');
      };
      $('reviewed').append(remove);
    }
  } else if (!patent || !disclosure) $('reviewed').textContent = 'Choose two records with the same company ID.';
  if (cutoff) $('reviewed').append(make('p', 'Historical view. Clear the cutoff to edit links.'));
  if (patent && disclosure) {
    $('date').min = [patent.available, disclosure.available].sort()[1];
    $('date').value = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  const reviews = links.map(l => {
    const button = make('button', l.patent + ' / ' + l.disclosure + ' · ' + l.reviewed + ' — ' + l.reason);
    button.onclick = () => {
      if ($('reason').value && !confirm('Discard this unsaved reason?')) return;
      patent = patents.find(r => r.id === l.patent);
      disclosure = disclosures.find(r => r.id === l.disclosure);
      render(); $('evidence').scrollIntoView({block:'center'});
    };
    return button;
  });
  $('links').replaceChildren(...(reviews.length ? reviews : [make('p', 'No recorded links in this selection.')]));
}
$('review').onsubmit = event => {
  event.preventDefault();
  if (!patent || !disclosure || $('cutoff').value) return;
  const link = {patent:patent.id, disclosure:disclosure.id, reviewed:$('date').value, reason:$('reason').value.trim()};
  try { change([...project.links, link], 'Review recorded.'); }
  catch (error) { alert(error.message); }
};
function download(name, text, type) {
  const a = make('a');
  a.href = URL.createObjectURL(new Blob([text], {type}));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$('template').onclick = () => download('patent-facts.csv', Ledger.columns.join(',') + '\r\n', 'text/csv');
$('save').onclick = () => {
  if ($('reason').value && !confirm('The unsaved reason will be omitted. Continue?')) return;
  download('patent-ledger.json', JSON.stringify(project), 'application/json');
  say('Full project prepared. Verify your download before leaving this tab.');
  dirty = false;
};
$('demo').onclick = () => { if (replaceOK()) { start(example); say('Fictional example restored.'); } };
$('open').onclick = () => $('file').click();
$('file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  $('open').disabled = true;
  try {
    if (file.size > Ledger.limit) throw new Error('File exceeds 2 MiB.');
    const next = Ledger.read(new TextDecoder('utf-8', {fatal:true}).decode(await file.arrayBuffer()));
    if (replaceOK()) { start(next); say('Opened ' + next.facts.length + ' facts. Check source IDs before linking.'); }
  } catch (error) { say('Import rejected. ' + error.message); }
  finally { $('open').disabled = false; }
};
const filters = ['company','office','country','cutoff'].map($);
function filter(clear) {
  if ($('reason').value && !confirm('Discard this unsaved reason?')) {
    filters.forEach(field => field.value = field.dataset.saved || '');
    return;
  }
  filters.forEach(field => { if (clear) field.value = ''; field.dataset.saved = field.value; });
  render();
}
filters.forEach(field => field.onchange = () => filter(false));
$('clear').onclick = () => filter(true);
window.addEventListener('beforeunload', e => {
  if (dirty || $('reason').value) { e.preventDefault(); e.returnValue = true; }
});
start(example);
