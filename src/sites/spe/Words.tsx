import { Fragment, type ReactNode } from "react";
import { fill } from "./copy";

/** A company name never splits. */
const NAMES = /(S\.P\.E\. (?:\((?:Guam|Saipan)\) Inc\.|group)|Sun Pacific Enterprise)/;

const together = (text: ReactNode, key: number) => (
  <span key={key} className="spe-nowrap">
    {text}
  </span>
);

/** Where a buyer's own Japanese may break: a new phrase starts where kana gives way to kanji, katakana or a letter, or before あります. An お or ご stays with its word. */
const typed = (text: string) =>
  text.replace(/(?<=[\u3041-\u309f、。？！])(?<![おご])(?=[\u30a1-\u30fa\u3400-\u9fffA-Za-z0-9])|(?<=[はがをのにでとも、。])(?=あり|ござ|ほし|おね|くだ|[おご][\u3400-\u9fff])/g, "\u200b");

/**
 * One line of copy. Japanese may break only where copy.ts marks a "|", so each phrase is held
 * together as a unit: Safari ignores phrase breaking, and word joiners after a middle dot.
 */
function phrases(text: string, ja: boolean, values: Record<string, string>): ReactNode[] {
  if (!ja) return fill(text, values).split(NAMES).map((part, i) => (i % 2 ? together(part, i) : part));
  const marked = text.split("|");
  if (marked.length === 1 && !text.includes("{")) return [text];
  return marked.map((phrase, i) => {
    const said = fill(phrase, values);
    // A long word the buyer typed still has to fit a phone.
    const long = said !== phrase && said.length > 14;
    return (
      <Fragment key={i}>
        {i > 0 && "\u200b"}
        {long ? typed(said.replaceAll("|", "")) : together(said.replaceAll("|", ""), i)}
      </Fragment>
    );
  });
}

export function words(text: string, ja: boolean, values: Record<string, string> = {}): ReactNode {
  const lines = text.split("\n");
  if (lines.length === 1) {
    const parts = phrases(text, ja, values);
    // One child, so a button or link laid out with flex keeps its words as a sentence.
    return parts.length === 1 ? parts[0] : <span>{parts}</span>;
  }
  return lines.map((part) => (
    <span key={part} className="spe-line">
      {phrases(part, ja, values)}{" "}
    </span>
  ));
}
