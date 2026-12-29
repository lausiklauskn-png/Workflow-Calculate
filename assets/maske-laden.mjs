// Die Maske der Familienakte (vendor/maske/, byte-gleich mit Pin) für „Mit KI lesen“ und „Zuordnung mit KI“ (29.12.2026).
// Modul 25 kennt nur, was man ihm nennt (Absender, Kundenstamm) und feste Muster; andere Personen im Text schlug die App nur vor. Hier werden sie verdeckt.
// Die App läuft in klassischen Skripten, die Maske ist ein Modul: darum dieser Anschluss. Fehlt sie, geht nichts hinaus (assets/kern/ki-anfrage.js).
import { maskieren, leckSuchen, listeMitTrenner, MARKE } from "../vendor/maske/maske.mjs";

const WC = globalThis.WC = globalThis.WC || {};
const KEIN_NAME = /^(?:kein|mein|dein|sein|ihr|unser|euer|ein|jed|dies|all|viel|manch|welch|der|die|das|dem|den|des)(?:e|en|em|er|es)?(?!\p{L})/iu;
const istPerson = (k) => /^⟦(?:NAME|PERSON)-/.test(k), eigen = (k) => /^⟦(?:NAME|KUNDENNR|TELEFON|STRASSE|ORT|BETRAG|MAIL|IBAN|DATUM|RECHNUNG|SCHLUESSEL)-/.test(k);
const ohneMarke = (t) => (t.startsWith(MARKE) ? t.slice(MARKE.length).replace(/^\n/, "") : t);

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
  const nurWare = (n) => n.split(/[\s-]+/).every((w) => warenKlein.has(klein(w)) || BELEGWORT.has(klein(w)));
  const maske = (t, personen, map) => { const r = maskieren(P, zu(t), { personen, stellen: [], nieVerdecken: nie }, map); if (r.schonPseudonymisiert) throw new Error("nicht verdeckt"); return { text: ohneMarke(r.text), map: r.map }; };
  let nie = [];
  // „Name | Größe | Menge“ ist hier eine Liste für Trikots; die Quelle hält „Größe“ für ein Zeichen, dass Waren aufgezählt werden.
  const liste = listeMitTrenner(roh.replace(/^(?=.*(?<!\p{L})(?:Name|Vorname|Nachname|Spieler|Teilnehmer)(?!\p{L})).*$/gimu, (z) => z.replace(/(?<!\p{L})Vorname\s+(?:Nachn|N)ame(?!\p{L})/giu, "Name").replace(/(?:Shirt-?|Trikot-?|Konfektions-?)?(?:Größe|Grösse|Groesse|Gr\.)(?!\p{L})/giu, "Klasse").replace(/(?<!\p{L})(?:Menge|Anzahl|Stück|Stk\.?|Farbe|Aufdruck|Rückennummer)(?!\p{L})/giu, "Gruppe"))).filter((n) => /\s/.test(n) && !nurWare(n)), erst = maske(roh, liste, {}).map; nie = [...new Set(Object.keys(erst).filter(istPerson).map((k) => erst[k]).filter(nurWare))];
  const namen = Object.keys(erst).filter(istPerson).map((k) => erst[k]).filter((n) => /\s/.test(n) && !KEIN_NAME.test(n) && !nie.includes(n));
  // Heißt ein Kunde „Otto“ und steht im Text „Herr Otto Quendelin“, ist das eine andere Person: erst der ganze Name.
  const laenger = namen.filter((n) => werte.some((w) => n.length > w.length && (" " + n.toLowerCase() + " ").includes(" " + w.toLowerCase() + " ")));
  const values = [...werte, ...laenger], a = P.pseudonymize(roh, { values, types: ["MAIL"] });   // Mail mit, sonst bliebe bei „mara@…“ und Kundin „Mara“ der Rest lesbar
  const sicht = Object.fromEntries(Object.keys(a.map).map((k) => [k, "\u2063" + k + "\u2063"]));   // der Platz ist belegt, der Wert für die Maske unsichtbar
  const b = maske(a.text, namen, sicht), map = { ...b.map, ...a.map };
  const c = P.pseudonymize(b.text, { values, customPatterns: muster, map });
  const streng = Object.fromEntries(Object.entries(c.map).filter(([k, w]) => eigen(k) && (!istPerson(k) || values.includes(w)))), ganz = Object.fromEntries(Object.entries(c.map).filter(([k, w]) => istPerson(k) && namen.includes(w)));
  return { text: auf(c.text), map: c.map, leck: P.findLeak(c.text, streng) || leckSuchen(c.text, ganz) || null };
};
const BELEGWORT = new Set("anfrage angebot bestellung preisanfrage auftrag nachbestellung zeile betreff logo druck stück stk farbe farben format menge preis liefertermin".split(" "));
