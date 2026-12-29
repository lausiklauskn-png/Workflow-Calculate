// Die Maske der Familienakte (vendor/maske/, byte-gleich mit Pin) für „Mit KI lesen“ und „Zuordnung mit KI“ (29.12.2026).
// Modul 25 kennt nur, was man ihm nennt (Absender, Kundenstamm) und feste Muster; andere Personen im Text schlug die App nur vor. Hier werden sie verdeckt.
// Die App läuft in klassischen Skripten, die Maske ist ein Modul: darum dieser Anschluss. Fehlt sie, geht nichts hinaus (assets/kern/ki-anfrage.js).
import { maskieren, leckSuchen, listeMitTrenner, MARKE } from "../vendor/maske/maske.mjs";

const WC = globalThis.WC = globalThis.WC || {};
// Spaltenüberschriften, die die Quelle manchmal für einen Namen hält („Kunden-Nr.“ hinter einem Tabulator): Dann fehlte ihr die Spalte, und die Nummer darunter bliebe lesbar.
const KOPFWORT = ["Kundennummer", "Kundennr", "Kundennr.", "Kunden-Nr", "Kunden-Nr."];
const KEIN_NAME = /^(?:kein|mein|dein|sein|ihr|unser|euer|ein|jed|dies|all|viel|manch|welch|der|die|das|dem|den|des)(?:e|en|em|er|es)?(?!\p{L})/iu;
const istPerson = (k) => /^⟦(?:NAME|PERSON)-/.test(k), eigen = (k) => /^⟦(?:NAME|KUNDENNR|TELEFON|STRASSE|ORT|BETRAG|MAIL|IBAN|DATUM|RECHNUNG|SCHLUESSEL)-/.test(k);
const ohneMarke = (t) => (t.startsWith(MARKE) ? t.slice(MARKE.length).replace(/^\n/, "") : t);

/** „Anschrift: ‹aa›“: Verdeckt die Maske einen fertigen Platzhalter noch einmal, stünde einer im anderen und käme nicht zurück. Der innere bleibt, was daneben
 *  steht, bekommt einen eigenen. */
function entschachteln(text, map) {
  const m = { ...map }; let t = text;
  for (const [k, w] of Object.entries(map)) {
    if (!/‹[a-z]{2}›/.test(w)) continue;
    delete m[k]; const art = /^⟦(\w+)-/.exec(k)[1]; let nr = Math.max(0, ...Object.keys({ ...map, ...m }).map((x) => (new RegExp(`^⟦${art}-(\\d+)⟧$`).exec(x) || [])[1] | 0));
    t = t.split(k).join(w.split(/(‹[a-z]{2}›)/).map((s) => {
      if (/^‹/.test(s) || !/[\p{L}\p{N}]/u.test(s)) return s;
      const [, vor, kern, nach] = /^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u.exec(s), da = Object.keys(m).find((x) => m[x] === kern && x.startsWith("⟦" + art + "-")) || `⟦${art}-${++nr}⟧`; m[da] = kern; return vor + da + nach;
    }).join(""));
  }
  return { text: t, map: m };
}

/** Hinter „Familienstand:“ oder „Anschrift:“ schreibt die Maske manchmal nur „(verdeckt)“, ohne Platzhalter: Das käme nie zurück. Hier bekommt der Wert einen
 *  eigenen Platzhalter ⟦ANGABE-1⟧, und ein fertiger Platzhalter bleibt stehen. Ist der Wert nicht zu finden, geht nichts hinaus. */
function verdecktMerken(vorher, text, map) {
  const W = "(verdeckt)"; if (!text.includes(W)) return { text, map };
  const alt = vorher.split("\n"), neu = text.split("\n"), m = { ...map }; if (alt.length !== neu.length) throw new Error("nicht zuzuordnen");
  let nr = Math.max(0, ...Object.keys(m).map((x) => (/^⟦ANGABE-(\d+)⟧$/.exec(x) || [])[1] | 0));
  return { text: neu.map((z, i) => { let ab = 0, schutz = 0;
    for (let p; (p = z.indexOf(W, ab)) >= 0 && schutz++ < 50;) {
      const feld = (/[^:|;\t]*[:|;\t][ \t]*$/.exec(z.slice(0, p)) || [""])[0], start = feld ? alt[i].indexOf(feld) : -1, danach = z.slice(p + W.length), ende = danach ? alt[i].lastIndexOf(danach) : alt[i].length;
      if (start < 0 || ende < start + feld.length) throw new Error("nicht zuzuordnen");
      const wert = alt[i].slice(start + feld.length, ende); if (wert === W) { ab = p + W.length; continue; }
      let hin = wert; if (/[\p{L}\p{N}]/u.test(wert.replace(/‹[a-z]{2}›/g, ""))) { hin = Object.keys(m).find((x) => m[x] === wert && x.startsWith("⟦ANGABE-")) || `⟦ANGABE-${++nr}⟧`; m[hin] = wert; }
      z = z.slice(0, p) + hin + danach; ab = p + hin.length;
    }
    return z; }).join("\n"), map: m };
}

/** Jede Tabelle für sich: „Name | Größe“ und darunter „Menge | Name“ sind zwei. Eine Überschrift mit Namensspalte beginnt eine neue; Leerzeilen in der Tabelle zählen nicht. */
function tabellen(text) {
  const aus = [[]];
  for (const z of text.split("\n")) { if (/(?<!\p{L})(?:Name|Vorname|Nachname|Spieler|Teilnehmer)(?!\p{L})/iu.test(z) && !/\d/.test(z)) aus.push([]); if (z.trim()) aus[aus.length - 1].push(z); }
  return [text, ...aus.map((t) => t.join("\n"))];
}

/** Verdeckt einen Text. werte = bekannte Namen, muster = eigene Muster für Modul 25, waren = Wörter aus dem Katalog, die nie als Name gelten.
 *  Platzhalter, die schon im Text stehen, bleiben, wie sie sind. @returns {{text:string, map:object, leck:string|null}} */
WC.maske = function (P, text, { werte = [], muster = [], waren = [] } = {}) {
  // Fertige Platzhalter gehen als ‹aa› durch die Maske: Einen Text mit mehreren Platzhaltern hält sie für schon verdeckt und ließe alles andere stehen.
  if (/‹[a-z]{2}›/.test(text)) throw new Error("Zeichen vergeben");
  const da = [], zu = (t) => t.replace(/⟦[^⟦⟧]*⟧/g, (x) => {
    let i = da.indexOf(x); if (i < 0) i = da.push(x) - 1; if (i > 675) throw new Error("zu viele Platzhalter");
    return "‹" + String.fromCharCode(97 + Math.floor(i / 26), 97 + i % 26) + "›";
  }), auf = (t) => t.replace(/‹([a-z])([a-z])›/g, (x, d, e) => da[(d.charCodeAt(0) - 97) * 26 + e.charCodeAt(0) - 97] || x), roh = zu(String(text));
  const warenKlein = new Set(waren.map((w) => w.toLowerCase())), klein = (w) => w.toLowerCase().replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, "");
  // „Anfrage Aufkleber“ sieht aus wie Vor- und Nachname: Gilt jedes Wort als Ware oder Belegwort, ist es keiner.
  const bekannt = (w) => warenKlein.has(klein(w)) || BELEGWORT.has(klein(w)), nurWare = (n) => n.split(/\s+/).every((w) => bekannt(w) || w.split("-").every(bekannt));
  const maske = (t, personen, map) => { const ein = zu(t), r = maskieren(P, ein, { personen, stellen: [], nieVerdecken: [...KOPFWORT, ...nie] }, map); if (r.schonPseudonymisiert) throw new Error("nicht verdeckt"); const v = verdecktMerken(ein, ohneMarke(r.text), r.map); return entschachteln(v.text, v.map); };
  let nie = [];
  // „Name | Größe | Menge“ ist hier eine Liste für Trikots; die Quelle hält „Größe“ für ein Zeichen, dass Waren aufgezählt werden.
  const liste = tabellen(roh.replace(/^(?=.*(?<!\p{L})(?:Name|Vorname|Nachname|Spieler|Teilnehmer)(?!\p{L})).*$/gimu, (z) => z.replace(/(?<!\p{L})Vorname\s+(?:Nachn|N)ame(?!\p{L})/giu, "Name").replace(/(?:Shirt-?|Trikot-?|Konfektions-?)?(?:Größe|Grösse|Groesse|Gr\.)(?!\p{L})/giu, "Klasse").replace(/(?<!\p{L})(?:Menge|Anzahl|Stück|Stk\.?|Farbe|Aufdruck|Rückennummer)(?!\p{L})/giu, "Gruppe"))).flatMap((t) => listeMitTrenner(t)).filter((n) => /\s/.test(n) && !nurWare(n)), erst = maske(roh, liste, {}).map; nie = [...new Set(Object.keys(erst).filter(istPerson).map((k) => erst[k]).filter(nurWare))];
  const namen = Object.keys(erst).filter(istPerson).map((k) => erst[k]).filter((n) => /\s/.test(n) && !KEIN_NAME.test(n) && !nie.includes(n));
  // Heißt ein Kunde „Otto“ und steht im Text „Herr Otto Quendelin“, ist das eine andere Person: erst der ganze Name.
  const laenger = namen.filter((n) => werte.some((w) => n.length > w.length && (" " + n.toLowerCase() + " ").includes(" " + w.toLowerCase() + " ")));
  // Steht „⟦NAME-1⟧“ schon wörtlich in der Anfrage, ist diese Nummer vergeben: Sonst bekäme ein echter Name dieselbe, und zurück stünde er an beiden Stellen.
  const fremd = Object.fromEntries(da.filter((x) => /^⟦[A-Z][A-Z0-9_]*-\d+⟧$/.test(x)).map((x) => [x, "\u2063" + x + "\u2063"]));
  const values = [...werte, ...laenger], a = P.pseudonymize(roh, { values, types: ["MAIL"], map: { ...fremd } });   // Mail mit, sonst bliebe bei „mara@…“ und Kundin „Mara“ der Rest lesbar
  const sicht = Object.fromEntries(Object.keys(a.map).map((k) => [k, "\u2063" + k + "\u2063"]));   // der Platz ist belegt, der Wert für die Maske unsichtbar
  const b = maske(a.text, namen, sicht), map = { ...b.map, ...a.map };
  const c = P.pseudonymize(b.text, { values, customPatterns: muster, map });
  const streng = Object.fromEntries(Object.entries(c.map).filter(([k, w]) => eigen(k) && (!istPerson(k) || values.includes(w)))), ganz = Object.fromEntries(Object.entries(c.map).filter(([k, w]) => istPerson(k) && namen.includes(w)));
  for (const k of Object.keys(fremd)) delete c.map[k];
  return { text: auf(c.text), map: c.map, leck: P.findLeak(c.text, streng) || leckSuchen(c.text, ganz) || null };
};
const BELEGWORT = new Set("anfrage angebot bestellung preisanfrage auftrag nachbestellung zeile betreff logo druck stück stk farbe farben format menge preis liefertermin banner banners flyer poloshirt poloshirts plakat plakate visitenkarte visitenkarten beschriftung blau rot grün gelb schwarz weiß weiss grau silber gold rund eckig kugelschreiber schilder tassen t-shirt t-shirts".split(" "));
