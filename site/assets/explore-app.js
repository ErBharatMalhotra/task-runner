'use strict';
const results = document.getElementById('results');
const first = document.getElementById('first'), second = document.getElementById('second');
function element(tag, text) { const e = document.createElement(tag); if (text != null) e.textContent = text; return e; }
function cityLink(c) { const a = element('a', c.name); a.href = '/city/' + encodeURIComponent(c.slug) + '/'; return a; }
function fmt(n) { return n == null ? 'Unavailable' : Number(n).toLocaleString('en-IN'); }
function distance(a,b) {
  const r = n => n * Math.PI / 180;
  const h = Math.sin(r(b.lat-a.lat)/2)**2 + Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(r(b.lon-a.lon)/2)**2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
}
if (first && second) {
  fetch('/explore/data.json').then(r => {if (!r.ok) throw Error(); return r.json();}).then(rows => {
    rows.sort((a,b) => a.name.localeCompare(b.name));
    for (const c of rows) for (const select of [first,second]) {
      const opt = element('option', c.name + ' · ' + c.state); opt.value = c.slug; select.append(opt);
    }
    const via = document.getElementById('via');
    if (via) for (const c of rows) {
      const opt = element('option',c.name + ' · ' + c.state); opt.value = c.slug; via.append(opt);
    }
    if (rows.length > 1) second.selectedIndex = 1;
    document.getElementById('run').addEventListener('click', () => {
      results.replaceChildren();
      const a = rows.find(c => c.slug === first.value), b = rows.find(c => c.slug === second.value);
      if (!a || !b || a === b) { results.append(element('p','Choose two different cities.')); return; }
      if (location.pathname.includes('/travel/')) {
        const stop = via && via.value ? rows.find(c=>c.slug===via.value) : null;
        if (stop && (stop===a || stop===b)) { results.append(element('p','Choose a different optional stop.')); return; }
        const route = stop ? [a,stop,b] : [a,b];
        const valid = route.every(c=>[c.lat,c.lon].every(n=>n!=null && Number.isFinite(n)));
        results.append(element('h2','Journey estimate'));
        if (valid) {
          let total = 0; const list = element('ul');
          for (let i=1;i<route.length;i++) {
            const km = distance(route[i-1],route[i]); total += km;
            list.append(element('li',route[i-1].name + ' to ' + route[i].name + ': ' + Math.round(km).toLocaleString('en-IN') + ' km'));
          }
          results.append(list,element('p',Math.round(total).toLocaleString('en-IN') + ' km total straight-line distance. Road and rail routes may be longer.'));
        } else results.append(element('p','Coordinates are unavailable for one of these cities.'));
        route.forEach((c,i)=>{if(i) results.append(element('span',' · ')); results.append(cityLink(c));});
      } else {
        const table = element('table'), head = element('tr');
        for (const t of ['Field',a.name,b.name]) head.append(element('th',t));
        table.append(head);
        for (const [label,key] of [['State','state'],['District','district'],['Population','population'],['Literacy (%)','literacy'],['PIN','pin']]) {
          const row = element('tr'); row.append(element('th',label));
          for (const c of [a,b]) row.append(element('td', key === 'population' ? fmt(c[key]) : c[key] == null || c[key] === '' ? 'Unavailable' : String(c[key])));
          table.append(row);
        }
        const wrap = element('div'); wrap.className = 'scroll'; wrap.append(table); results.append(wrap,cityLink(a),element('span',' · '),cityLink(b));
      }
    });
  }).catch(() => results.append(element('p','City data could not be loaded. Please refresh.')));
}
const query = document.getElementById('query');
if (query) fetch('/explore/tools.json').then(r => {if (!r.ok) throw Error(); return r.json();}).then(tools => {
  const show = () => {
    const terms = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const matches = tools.filter(t => terms.every(q => (t.title + ' ' + t.keywords).toLowerCase().includes(q)));
    const list = element('ul');
    for (const t of matches) {
      const li = element('li'), a = element('a',t.title);
      a.href = t.url; li.append(a); list.append(li);
    }
    results.replaceChildren(element('p', matches.length + ' tools found'),list);
  };
  query.addEventListener('input',show); show();
}).catch(() => results.append(element('p','Tool directory could not be loaded.')));
