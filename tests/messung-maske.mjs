/* Zufallsreihe zu „Mit KI lesen“: lauter verschiedene erfundene Anfragen (29.12.2026). Sollwert aus dem Erzeuger: Personen, Anschriften, Telefon und Mail dürfen
   nicht lesbar hinausgehen; Menge und Produkt müssen lesbar bleiben, sonst kann die KI nichts zuordnen; keine Anfrage darf ohne Not angehalten werden.
     node tests/messung-maske.mjs [Anzahl] [Startzahl]     OHNE=1 rechnet nur mit Modul 25 (Stand vor dem 29.12.2026) · Rückgabe 0 = alles 0 · 1 = rot */
import { createRequire } from "node:module";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
const WURZEL = join(dirname(fileURLToPath(import.meta.url)), ".."), require = createRequire(import.meta.url), laut = console.log; console.log = () => {};
const kern = /const KERN = (\[[\s\S]*?\]);/.exec(readFileSync(join(WURZEL, "tests/kern.mjs"), "utf8"))[1]; for (const f of JSON.parse(kern)) require(join(WURZEL, f));
await import(pathToFileURL(join(WURZEL, "assets/maske-laden.mjs")).href); console.log = laut;
const WC = globalThis.WC, KI = WC.kiAnfrage, AN = WC.anfrage, N = Number(process.argv[2]) || 500, START = Number(process.argv[3]) || 1;
if (process.env.OHNE) WC.maske = (P, t, o) => { const r = P.pseudonymize(t, { values: o.werte, customPatterns: o.muster }); return { text: r.text, map: r.map, leck: P.findLeak(r.text, r.map) }; };
let saat = START * 7919; const zufall = () => { saat = (saat + 0x6D2B79F5) | 0; let t = Math.imul(saat ^ (saat >>> 15), 1 | saat); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const eins = (l) => l[Math.floor(zufall() * l.length)], ganz = (a, b) => a + Math.floor(zufall() * (b - a + 1));
const VOR = "Zoraya Henrik Swantje Ayşe Jorin Levke Oke Tjark Silke Mara Ole Fenna Hauke Ilva Bente Momme".split(" "), VN = "Quen Achter Oster Moos Korn Birken Sand Fenn Pustel Lüt Deich Harms Wester Kratz".split(" "), HN = "delin kirch loh kamp feld brink moor bach horst husen dorp mann".split(" ");
const person = () => ({ v: eins(VOR), n: eins(VN) + eins(HN) }), STRASSE = "Lindenweg Birkenstraße Mühlenweg Deichstraße Hafenkamp Kirchgang".split(" "), ORT = "Kiel Husum Beispielstadt Nordheim Flensburg".split(" ");
const WARE = ["Tassen", "T-Shirts", "Aufkleber", "Schilder", "Kugelschreiber", "Banner", "Poloshirts", "Flyer"], FARBE = ["weiß", "schwarz", "Blau", "Rot"];
const satz = (m, w) => eins([`Wir brauchen ${m} ${w} in ${eins(FARBE)}.`, `Bitte ein Angebot über ${m} Stück ${w}.`, `${m} ${w}, einseitig bedruckt`, `${w}: ${m} Stk.`, `Anfrage ${w}, Menge ${m}`, `${m} x ${w} ${ganz(5, 90)} x ${ganz(5, 90)} cm`]);
const RAND = [
  (p) => [`Rückfragen bitte an Frau ${p.v} ${p.n}.`, [p.v, p.n]], (p) => [`Abholung durch Herrn ${p.n}.`, [p.n]], (p) => [`Ansprechpartner: ${p.v} ${p.n}`, [p.v, p.n]], (p) => { const t = eins([" | ", "; ", " – ", "\t"]), k = eins([["Größe"], ["Shirtgröße", "Menge"], ["Menge", "Größe"], ["Rückennummer", "Größe"]]); return [[eins(["Name", "Spieler", "Vorname Name"]), ...k].join(t) + "\n" + [`${p.v} ${p.n}`, ...k.map((x) => (/röße/.test(x) ? "XL" : "2"))].join(t), [p.v, p.n]]; },
  (p) => { const t = eins([" | ", "; ", " – ", "\t"]), nr = String(ganz(10000000, 99999999)), k = eins(["Kundennummer", "Kunden-Nr.", "Kundennr"]); return [`Name${t}${k}\n${p.v} ${p.n}${t}${nr}`, [p.v, p.n, nr]]; },
  (p) => [`Mit freundlichen Grüßen\n${p.v} ${p.n}`, [p.v, p.n]], (p) => [`Sehr geehrte Frau ${p.n},`, [p.n]], (p) => [`Tel. 04321 ${ganz(100000, 999999)}, ${p.v.toLowerCase().replace(/[^a-z]/g, "")}@beispiel.example`, ["04321", "beispiel.example"]],
  () => { const s = eins(STRASSE), h = ganz(1, 99), plz = ganz(20000, 25999), o = eins(ORT); return [`Lieferung an ${s} ${h}, ${plz} ${o}`, [`${s} ${h}`, String(plz)]]; },
];
const gesehen = new Set(); let n = 0, lesbar = 0, halt = 0, ware = 0, rueck = 0; const zeigen = [], zeige = (x) => { if (zeigen.length < 10) zeigen.push(x); };
while (n < N) {
  const kunden = [{ id: "K-1", name: zufall() < 0.2 ? eins(VOR) : `Werkstatt ${person().n}` }, { id: "K-2", name: `${eins(VOR)} ${person().n}` }], zeilen = [], geheim = [], paare = [];
  for (let i = ganz(1, 3); i--;) { const m = ganz(2, 900), w = eins(WARE); paare.push([m, w]); zeilen.push(satz(m, w)); }
  for (let i = ganz(1, 4); i--;) { const [t, g] = eins(RAND)(person()); zeilen.splice(ganz(0, zeilen.length), 0, t); geheim.push(...g); }
  if (zufall() < 0.4) { zeilen.push(`${eins(["Kunde ", "Kunde: ", "Rechnungsempfänger: ", "Ansprechpartner: Frau ", "Name: ", "Lieferanschrift: ", "Anschrift: "])}${kunden[1].name}`); geheim.push(...kunden[1].name.split(" ")); }
  const roh = zeilen.join(eins(["\n", "\n\n"])); if (gesehen.has(roh)) continue; gesehen.add(roh); n++;
  const v = KI.vorbereiten(roh, AN.lesen(roh, WC.START, kunden), kunden, {});
  if (v.fehler || v.leck) { halt++; zeige("ANGEHALTEN " + (v.fehler || v.leck) + " | " + JSON.stringify(roh)); continue; }
  const text = v.text.replace(/⟦[^⟧]*⟧/g, ""), g = [...new Set(geheim)].filter((x) => new RegExp("(?<![\\p{L}\\p{N}])" + x + "(?![\\p{L}\\p{N}])", "u").test(text));
  if (g.length) { lesbar++; zeige("LESBAR " + g.join(", ") + " | " + JSON.stringify(v.text)); }
  if (paare.some(([m, w]) => !v.text.includes(String(m)) || !v.text.includes(w))) { ware++; zeige("WARE VERDECKT | " + JSON.stringify(v.text)); }
  if (globalThis.SbkimPseudonym.rehydrate(v.text, v.map) !== roh) { rueck++; zeige("RÜCKWEG | " + JSON.stringify(roh) + " | " + JSON.stringify(globalThis.SbkimPseudonym.rehydrate(v.text, v.map))); }
}
console.log(zeigen.join("\n")); console.log(`${n} verschiedene Anfragen · Person, Anschrift oder Kontakt lesbar ${lesbar} · unnötig angehalten ${halt} · Menge oder Ware verdeckt ${ware} · Rückweg nicht gleich ${rueck}`);
process.exit(lesbar || halt || ware || rueck ? 1 : 0);
