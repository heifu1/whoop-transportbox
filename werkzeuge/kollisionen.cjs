// Prueft Kollisionen an Kopien (ohne Federklemmung und Rastmass), 3 Groessen x 3 Bewegungen
const fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');
const S = __dirname, src = path.join(S, 'cad-e15f', 'project');
const root = path.join(S, 'latch-check');
const sizes = {
 air65_beta: {}, air65_vifly: { lader_typ: 1 }, air75_beta: { whoop_typ: 1 }, air75_vifly: { whoop_typ: 1, lader_typ: 1 },
  air65_e625: { lader_typ: 2 }, air65_w63: { lader_typ: 3 }, air75_e625: { whoop_typ: 1, lader_typ: 2 }, air75_w63: { whoop_typ: 1, lader_typ: 3 },
  meteor_beta: { whoop_typ: 2, lader_typ: 0, akku_typ: 4 }, meteor_vifly: { whoop_typ: 2, lader_typ: 1, akku_typ: 4 }, meteor_e625: { whoop_typ: 2, lader_typ: 2, akku_typ: 4 }, meteor_w63: { whoop_typ: 2, lader_typ: 3, akku_typ: 4 }, meteor_o4_beta: { whoop_typ: 3, lader_typ: 0, akku_typ: 4 }, meteor_o4_vifly: { whoop_typ: 3, lader_typ: 1, akku_typ: 4 }, meteor_o4_e625: { whoop_typ: 3, lader_typ: 2, akku_typ: 4 }, meteor_o4_w63: { whoop_typ: 3, lader_typ: 3, akku_typ: 4 },
 air65_hexa: { lader_typ: 4 }, air75_hexa: { whoop_typ: 1, lader_typ: 4 }, meteor_hexa: { whoop_typ: 2, lader_typ: 4, akku_typ: 4 }, meteor_o4_hexa: { whoop_typ: 3, lader_typ: 4, akku_typ: 4 },
 air65_ohne: { lader_typ: 5 }, air75_ohne: { whoop_typ: 1, lader_typ: 5, akku_typ: 3 }, meteor_ohne: { whoop_typ: 2, lader_typ: 5, akku_typ: 8 },
 meteor_einsatz: { whoop_typ: 2, mit_einsatz: 1, akku_typ: 4 },
 klein: { akku_anzahl: 4, akku_typ: 1 }, gross: { akku_anzahl: 10, whoop_typ: 1, lader_typ: 1, akku_typ: 4 }, akku3: { akku_typ: 3 }, akku0: { akku_typ: 0 }, akku4: { akku_typ: 4 }, akku8: { akku_typ: 8, whoop_typ: 1 }
};
const runs = {
  zu: { check: 'no_collisions(sweep: [])', riegel: 0, deckel: 0 },
  deckel: { check: 'no_collisions(sweep: [scharnier])', riegel: 90, deckel: 0 },
  riegel: { check: 'no_collisions(sweep: [riegel])', riegel: 0, deckel: 0 },
};
const only = process.argv.slice(2);
const jobs = [];
for (const [sn, sv] of Object.entries(sizes)) for (const [rn, rv] of Object.entries(runs)) {
  const id = sn + '_' + rn;
  if (only.length && !only.includes(id)) continue;
  const d = path.join(root, id, 'project');
  fs.mkdirSync(d, { recursive: true });
  for (const f of fs.readdirSync(src)) if (/\.(part|asm)\.txt$|^design\.json$|^manifest\.txt$|^printer\.txt$/.test(f)) fs.copyFileSync(path.join(src, f), path.join(d, f));
  const m = path.join(d, 'main.asm.txt');
  let a = fs.readFileSync(m, 'utf8');
  const set = (n, v) => { const re = new RegExp('(param ' + n + '(?:: count)? = )[\\d.]+'); if (!re.test(a)) throw new Error(n); a = a.replace(re, '$1' + v); };
  for (const [k, v] of Object.entries(sv)) set(k, v);
  set('klemmung', '0');
  set('verschluss_offen', rv.riegel);
  set('deckel_offen', rv.deckel);
  fs.writeFileSync(m, a);
  const v = path.join(d, 'verschluss.part.txt');
  fs.writeFileSync(v, fs.readFileSync(v, 'utf8').replace('let h = m.bruecke_z - m.drehpunkt_z','let h = m.bruecke_z - m.drehpunkt_z + 0.08 mm').replace('param rast = 0.2 mm in 0.1..0.4 mm', 'param rast = -0.1 mm in -0.5..0.4 mm'));
  jobs.push({ id, d, check: rv.check });
}
const lim = Math.max(1, Math.min(4, Math.floor(os.cpus().length / 2)));
console.log('CPUs', os.cpus().length, 'parallel', lim);
const next = () => {
  const j = jobs.shift();
  if (!j) return;
  const t = Date.now();
  let out = '';
  const c = spawn(process.execPath, [path.join(S, 'cad.cjs'), path.join(S, 'cad-e15f'), j.d, '--minutes', '4', '--check', j.check]);
  c.stdout.on('data', b => out += b); c.stderr.on('data', b => out += b);
  c.on('close', code => {
    fs.writeFileSync(path.join(root, j.id + '.log'), out);
    const hit = out.split(/\r?\n/).filter(l => /collision|collide|overlap|PASS|FAIL|UNKNOWN|ERROR|about x .*(unterteil)|^"unterteil"|^"verschluss"/i.test(l)).map(l => l.slice(0, 500));
    console.log('== ' + j.id + ' ' + Math.round((Date.now() - t) / 1000) + 's exit ' + code + '\n' + hit.join('\n'));
    next();
  });
};
for (let i = 0; i < lim; i++) next();
