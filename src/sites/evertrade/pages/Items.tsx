import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigationType, useSearchParams } from "react-router";
import { GroupArt } from "../GroupArt";
import { AskContext, BASE, CONTACT, drawnFor, GROUPS, ITEMS, useAsk, type Subject } from "../lib";
import { ItemRow } from "../parts";
import { askAnyway, search } from "../search";

const inside = (name: string) => name.toLowerCase().replace("libbey", "Libbey");

export function Items() {
  const [params, setParams] = useSearchParams();
  const asked = params.get("q") ?? "";
  // The field keeps its own text so typing never waits on the address bar. Back and forward set it.
  const [typing, setTyping] = useState(asked);
  const moved = useNavigationType() === "POP";
  useEffect(() => {
    if (moved) setTyping(asked);
  }, [moved, asked]);
  const query = typing.trim();
  const group = GROUPS.find((g) => g.id === params.get("in"));
  const answer = useMemo(() => (query ? search(query, group?.id) : null), [query, group?.id]);
  const found = useMemo(() => answer?.found ?? ITEMS.filter((i) => i.group === group?.id), [answer, group?.id]);
  const near = answer?.near ?? [];
  const link = useMemo(() => answer?.go ?? drawnFor(found.length ? found : (answer?.near ?? [])), [answer, found]);
  const open = !query && !group;
  const where = group ? ` in ${inside(group.name)}` : "";

  function set(next: { q?: string; in?: string }, replace = false) {
    window.clearTimeout(pause.current);
    pause.current = 0;
    if (next.q !== undefined) setTyping(next.q);
    const merged = { q: typing, in: group?.id ?? "", ...next };
    setParams(Object.fromEntries(Object.entries(merged).filter(([, v]) => v)), { replace, preventScrollReset: true });
  }
  // The address follows a short pause in the typing. It's also written before a question opens or a link is followed.
  const pause = useRef(0);
  const field = useRef<HTMLInputElement>(null);
  const settle = useRef(() => {});
  useEffect(() => {
    settle.current = () => {
      if (pause.current) set({ q: typing }, true);
    };
  });
  function type(text: string) {
    setTyping(text);
    window.clearTimeout(pause.current);
    pause.current = window.setTimeout(() => settle.current(), 250);
  }
  useEffect(() => () => window.clearTimeout(pause.current), []);
  const openAsk = useAsk();
  const ask = useCallback(
    (subject: Subject) => {
      settle.current();
      openAsk(subject);
    },
    [openAsk],
  );
  /** A kind opens at its top; Back returns to where it was picked. */
  function pick(id: string) {
    set({ in: id });
    window.scrollTo(0, 0);
  }

  return (
    <AskContext.Provider value={ask}>
    <div className="items" data-open={open ? "" : undefined}>
      <div className="items-head">
        <div className="wide">
          <h1>All {ITEMS.length} items</h1>
          <div className="items-search">
            <label htmlFor="find">Size, name or code</label>
            <input id="find" type="search" value={typing} ref={field} onChange={(e) => type(e.target.value)} onBlur={() => settle.current()} placeholder="16 oz lid, hotel pan, KE-BHC99" autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" />
            {typing && (
              <button
                type="button"
                onClick={() => {
                  set({ q: "" }, true);
                  field.current?.focus();
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="wide items-grid">
        <ul className="items-rail" aria-label="Kinds of item">
          <li className="items-everything">
            <button type="button" aria-pressed={!group} onClick={() => pick("")}>
              Everything <span>{ITEMS.length}</span>
            </button>
          </li>
          {GROUPS.map((g) => (
            <li key={g.id}>
              <button type="button" aria-pressed={group === g} onClick={() => pick(g.id)}>
                {g.name} <span>{g.count}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="items-list">
          {!open && group && (
            <button type="button" className="items-back" onClick={() => pick("")}>
              {query ? "Look in every kind" : `All ${GROUPS.length} kinds`}
            </button>
          )}
          <p className="items-count" role="status" data-none={answer && !found.length && !near.length ? "" : undefined}>
            {open
              ? "A few of each kind. Open one to see all of it."
              : !answer
                ? `${found.length} items in ${inside(group!.name)}`
                : found.length && !answer.partial
                  ? `${found.length} ${found.length === 1 ? "match" : "matches"} for “${query}”${where}`
                  : found.length || near.length
                    ? `Closest matches for “${query}”${where}`
                    : answer.head}
          </p>
          {answer && !found.length && (
            <div className="items-none">
              {near.length > 0 && answer.head && <h2>{answer.head}</h2>}
              {answer.say && <p>{answer.say}</p>}
              <button type="button" className="button" onClick={() => ask(askAnyway(answer))}>
                {near.length ? "Ask about this search" : "Ask Evertrade"}
              </button>
            </div>
          )}
          {answer?.say && found.length > 0 && <p className="items-without">{answer.say}</p>}
          {!open && link && (
            <Link className="items-drawn" to={`${BASE}${link.to}`}>
              {link.say}
            </Link>
          )}
          {!open && found.length > 0 && !answer?.parts && (
            <section className="items-group">
              {group && !query && (
                <div className="group-head">
                  <h2>{group.name}</h2>
                  <GroupArt group={group.id} />
                </div>
              )}
              <ul className="rows">
                {found.map((i) => (
                  <ItemRow key={`${i.id}${query}`} one={i} answer={answer} />
                ))}
              </ul>
            </section>
          )}
          {answer?.parts?.map((part) => (
            <section key={part.title + part.items[0]!.id} className="items-group">
              <h2 className="items-part">{part.title}</h2>
              <ul className="rows">
                {part.items.map((i) => (
                  <ItemRow key={`${i.id}${query}`} one={i} answer={answer} />
                ))}
              </ul>
            </section>
          ))}
          {answer &&
            near.length > 0 &&
            [{ title: answer.nearTitle, items: near }, ...answer.more].map((part) => (
              <section key={part.title} className="items-group items-near">
                <h2 className="items-part">{part.title}</h2>
                <ul className="rows">
                  {part.items.map((i) => (
                    <ItemRow key={`${i.id}${query}`} one={i} answer={answer} />
                  ))}
                </ul>
              </section>
            ))}
          {open &&
            GROUPS.map((g) => (
              <section key={g.id} className="items-group items-taste" aria-labelledby={`g-${g.id}`}>
                <div className="group-head">
                  <h2 id={`g-${g.id}`}>{g.name}</h2>
                  <GroupArt group={g.id} />
                </div>
                <ul className="rows">
                  {ITEMS.filter((i) => i.group === g.id)
                    .slice(0, 3)
                    .map((i) => (
                      <ItemRow key={i.id} one={i} />
                    ))}
                </ul>
                <button type="button" className="items-more" onClick={() => pick(g.id)}>
                  All {g.count} in {inside(g.name)}
                </button>
              </section>
            ))}
          <p className="items-end">
            This is the list Evertrade published in October 2024. To check an item today, call <a href={CONTACT.tel}>{CONTACT.phone}</a>.
          </p>
        </div>
      </div>
    </div>
    </AskContext.Provider>
  );
}
