import { search } from "../find";
import type { Subject } from "../lang";
import { LISTED as LINES, type Listed as Line } from "../listed";
import { readings, romaji } from "../readings";

/** Ways of ruling {w} out, alone, first, last and in a list, with {x} and {y} wanted beside it. {n} is ruled out too. In Japanese any of them leaves no card. */
const ENGLISH = ["no {w}", "{x}, no {w}", "no {w}, {x}", "{x} w/o {w}", "{x} without {w}", "{x} -{w}", "{x}, not {w}", "{x} except {w}", "{w}-free {x}", "{w}less {x}", "{x}, {y}, no {w}", "{x}, no {w}, {y}", "{x} and {w} but hold the {w}", "{w} and {x}, no {w}", "{w} is all good, just need {x}", "{x}, no {w} or {n}", "{x}, no {n} or {w}"];
const JAPANESE = [
  "{x}と{w}、やっぱり{x}だけ", "{w}と{x}、{w}は不要です", "{w}は結構です、{x}をお願いします", "{w}は大丈夫です、{x}だけください", "{x}をください。{w}も{n}も不要です", "{x}、{n}と{w}は不要",
  "{w}は対象外", "{w}を除く", "{w}は不要", "{w}じゃない", "{w}なし", "{w}抜き", "{w}以外", "{w}不使用", "{w}×",
  "{w}は対象外、{x}", "{x}、{w}は対象外", "{x}、{w}は対象外、{y}", "{w}を除く{x}", "{x}（{w}を除く）", "{w}は不要、{x}のみ", "{x}、{y}、{w}は不要",
  "{w}じゃない{x}", "{w}ではない{x}", "{w}でない{x}", "{w}じゃなくて{x}", "{w}ではなく、{x}", "{w}なしの{x}", "{x}、{w}なし", "{w}抜きの{x}", "{x}（{w}抜き）", "{w}以外の{x}", "{x}（{w}以外）", "{w}不使用の{x}", "{w}不使用{x}", "{w}フリーの{x}", "{x} -{w}", "{x}、{w}×",
];
const ROMAJI = ["{w} wa kekkou desu, {x}", "{w} to {x}, {w} wa iranai", "{w} wa taishougai", "{w} wo nozoku", "{w} wa fuyou", "{w} janai", "{w} nashi", "{w} nuki", "{w} igai", "{w} fushiyou", "{x}, {w} wa fuyou", "{w} o nozoku, {x}", "{w} janakute {x}", "{x}, {y}, {w} wa iranai", "{w} nuki no {x}", "{x}, {w} nashi"];

const words = (text = "") => text.split(",").map((word) => word.trim()).filter(Boolean);
const plain = (text: string) => text.toLowerCase().normalize("NFKC").replace(/[\s|・、。’'&-]/g, "").replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
/** 昆布, こんぶ, kombu and konbu are one thing on a card in either language. */
function written(word: string): string[] {
  const own = plain(word);
  const kana = readings.filter((pair) => pair.some((form) => plain(form) === own)).flatMap((pair) => pair.map(plain));
  const all = [own, ...kana];
  return [...new Set([...all, ...all.flatMap((form) => (/^[\u3041-\u309fー]+$/.test(form) ? romaji(form) : []))])].filter((form) => form.length > (/[a-z]/.test(form) ? 2 : 0));
}
const card = ({ name, short, detail }: Line) => [name, short, detail].flatMap((pair) => (pair ? [plain(pair.en), plain(pair.ja)] : []));
/** What is really printed for one that was found: it may go by what they asked for, with less under it. */
const shownOn = ({ name, detail }: Line, subject: Subject) => {
  const own = "line" in subject ? subject : undefined;
  if (!own?.as) return undefined;
  return [plain(own.as), ...[own.bare ? undefined : name, own.brief ? undefined : detail].flatMap((pair) => (pair ? [plain(pair.en), plain(pair.ja)] : []))];
};
/** Whether anything a buyer sees of it, its words or its picture, is the thing they ruled out. */
export function shows(line: Line, subject: Subject, no: string): boolean {
  const forms = written(no);
  if (forms.some((form) => (shownOn(line, subject) ?? card(line)).some((text) => text.includes(form)))) return true;
  return !("crate" in subject && subject.crate) && words(line.drawn).some((thing) => written(thing).some((form) => forms.includes(form)));
}
const ids = (query: string) => search(query).found.map(({ line }) => line.id as string);

/** Every line, every name on its card and everything in its picture, ruled out in every wording. Nothing shown may print it or picture it, or be there only because it was named. */
export function refused(check: (group: string, what: string, got: string, want: string) => void, mine: (at: number) => boolean) {
  const script = (word: string) => (/[a-z]/i.test(word) ? "en" : "ja");
  LINES.forEach((entry, at) => {
    if (!mine(at)) return;
    const own = [entry.name.en, entry.short.en, entry.name.ja, entry.short.ja].map((name) => name.replaceAll("|", ""));
    const each = [...new Set([...own, ...words(entry.drawn), ...words(entry.words).filter((_, i) => i % 9 === 0)])].filter((word) => !/^(?:sugar|salt|塩|砂糖|梨|nashi)$/.test(word));
    const wanted = (from: Line, lang: string, skip: string) => words(from.words).find((word) => script(word) === lang && word !== skip && ids(word).length > 0 && !written(word).some((form) => written(skip).some((other) => form.includes(other) || other.includes(form))));
    for (const w of each) {
      const lang = script(w);
      const kana = readings.find((pair) => pair.some((form) => plain(form) === plain(w)))?.[1] ?? w;
      const latin = lang === "ja" ? romaji(plain(kana))[0] : undefined;
      for (const other of [entry, LINES[(at + 5) % LINES.length]!, LINES[(at + 9) % LINES.length]!]) {
        const x = wanted(other, lang, w);
        const y = wanted(LINES[(at + 3) % LINES.length]!, lang, w);
        if (!x || !y) continue;
        const allowed = new Set([...ids(x), ...ids(y)]);
        const n = wanted(LINES[(at + 6) % LINES.length]!, lang, w);
        const inRomaji = latin && latin.length > 3 && ids(latin).length ? ROMAJI.map((frame) => [frame, latin] as const) : [];
        for (const [frame, no] of [...(lang === "en" ? ENGLISH : JAPANESE).map((text) => [text, w] as const), ...inRomaji]) {
          if (frame.includes("{n}") && !n) continue;
          // "お米とごはん、やっぱりお米だけ" is one thing twice, so it still asks for rice.
          if (frame.includes("やっぱり") && [no, x].every((word) => /^(?:お?米|お?こめ|ごはん|ご飯)$/.test(word))) continue;
          // By itself it is the tool that takes them out.
          if (frame === "{w}抜き" && no === "骨") continue;
          if (frame.includes("{w}less") && !/^[a-z ]+$/i.test(no)) continue;
          const query = frame.replace("{w}", no).replace("{x}", x).replace("{y}", y).replace("{n}", n ?? "").replaceAll("{w}", no).replaceAll("{x}", x);
          const { found: shown, held = [], other: rest } = search(query);
          // What "Show what we matched" opens counts too.
          const found = [...shown, ...held];
          const bad = found.filter(({ line, subject }) => {
            if (/[\u3041-\u9fff]/.test(query) || !frame.includes("{x}") || !allowed.has(line.id)) return true;
            if (n && frame.includes("{n}") && written(n).some((form) => (shownOn(line, subject) ?? card(line)).some((text) => text.includes(form)))) return true;
            return shows(line, subject, no);
          });
          check("ruled out, every line", `"${query}" (${no})`, bad.map(({ line }) => line.id).join(" "), "");
          check("ruled out, every line", `"${query}" keeps its words`, String("text" in rest && rest.text), query);
        }
      }
    }
  });
}
