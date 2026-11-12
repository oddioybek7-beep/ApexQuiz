// Wikidata (Vikipediya ma'lumotlar bazasi) dan ochiq ma'lumotlarni yuklab olish.
// Ishlatish: node tools/wikidata.js <chiqish_papkasi>
// Natija: <papka>/countries.json, <papka>/elements.json  (xom ma'lumot — keyin build-banks.js qayta ishlaydi)
'use strict';
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2];
if (!OUT) { console.error('chiqish papkasini bering'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });

const ENDPOINT = 'https://query.wikidata.org/sparql';
const UA = 'ApexQuizBankBuilder/1.0 (educational quiz app)';

async function sparql(query) {
  const r = await fetch(ENDPOINT + '?format=json&query=' + encodeURIComponent(query), {
    headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' },
  });
  if (!r.ok) throw new Error('Wikidata HTTP ' + r.status);
  const j = await r.json();
  return j.results.bindings.map(b => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])));
}

const QUERIES = {
  // Hozir mavjud suveren davlatlar: nomi, poytaxti, qit'asi, valyutasi, ISO kodi (bayroq uchun)
  countries: `
    SELECT ?c ?name_uz ?name_en ?iso ?cap_uz ?cap_en ?cont_uz ?cur_uz ?cur_en WHERE {
      ?c wdt:P31 wd:Q3624078; wdt:P297 ?iso.
      FILTER NOT EXISTS { ?c wdt:P576 ?end }
      OPTIONAL { ?c rdfs:label ?name_uz FILTER(LANG(?name_uz) = "uz") }
      OPTIONAL { ?c rdfs:label ?name_en FILTER(LANG(?name_en) = "en") }
      OPTIONAL { ?c p:P36 ?cs. ?cs ps:P36 ?cap. FILTER NOT EXISTS { ?cs pq:P582 ?capEnd }
                 OPTIONAL { ?cap rdfs:label ?cap_uz FILTER(LANG(?cap_uz) = "uz") }
                 OPTIONAL { ?cap rdfs:label ?cap_en FILTER(LANG(?cap_en) = "en") } }
      OPTIONAL { ?c wdt:P30 ?cont. ?cont rdfs:label ?cont_uz FILTER(LANG(?cont_uz) = "uz") }
      OPTIONAL { ?c wdt:P38 ?cur.
                 OPTIONAL { ?cur rdfs:label ?cur_uz FILTER(LANG(?cur_uz) = "uz") }
                 OPTIONAL { ?cur rdfs:label ?cur_en FILTER(LANG(?cur_en) = "en") } }
    }`,
  // Kimyoviy elementlar: nomi, belgisi, tartib raqami
  elements: `
    SELECT ?e ?name_uz ?name_en ?sym ?num WHERE {
      ?e wdt:P31 wd:Q11344; wdt:P246 ?sym; wdt:P1086 ?num.
      OPTIONAL { ?e rdfs:label ?name_uz FILTER(LANG(?name_uz) = "uz") }
      OPTIONAL { ?e rdfs:label ?name_en FILTER(LANG(?name_en) = "en") }
    }`,
};

(async () => {
  for (const [name, q] of Object.entries(QUERIES)) {
    const rows = await sparql(q);
    fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(rows, null, 1));
    console.log(`${name}: ${rows.length} qator`);
  }
})().catch(e => { console.error('XATO:', e.message); process.exit(1); });
