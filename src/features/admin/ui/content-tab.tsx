"use client";

import { useMutation, useQuery } from "convex/react";
import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useMemo, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import type { QuestionRow } from "../questions-io";
import { parseQuestions, toCsv } from "../questions-io";
import { errorText, inputClass, Panel, SmallButton, Table } from "./kit";

type Deck = QuestionRow["deck"];
const DECKS: { id: Deck; label: string; hint: string }[] = [
  {
    id: "this-or-that",
    label: "This or That",
    hint: "2 options, prompt optional",
  },
  {
    id: "know-me",
    label: "Know Me",
    hint: "4 options; tick Couple for the Couple pack",
  },
  {
    id: "trivia",
    label: "Trivia",
    hint: "4 options + right answer; pack: general, food or movies",
  },
  { id: "daily", label: "Daily question", hint: "Prompt only" },
];

function download(name: string, text: string, type: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

function AddForm({ deck }: { deck: Deck }) {
  const save = useMutation(api.admin.content.save);
  const [prompt, setPrompt] = useState("");
  const [options, setOptions] = useState("");
  const [answer, setAnswer] = useState("0");
  const [pack, setPack] = useState("");
  const [tags, setTags] = useState("");
  const [couple, setCouple] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const bind =
    (set: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) =>
      set(event.target.value);
  const onCouple = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setCouple(event.target.checked),
    []
  );
  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      try {
        await save({
          question: {
            deck,
            prompt,
            options: options
              .split("|")
              .map((item) => item.trim())
              .filter(Boolean),
            answer: deck === "trivia" ? Number(answer) : undefined,
            pack: pack || undefined,
            tags: tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean),
            couple,
            active: true,
          },
        });
        setMessage("Added");
        setPrompt("");
        setOptions("");
      } catch (error) {
        setMessage(errorText(error));
      }
    },
    [answer, couple, deck, options, pack, prompt, save, tags]
  );
  return (
    <form className="grid gap-2 md:grid-cols-2" onSubmit={submit}>
      <input
        aria-label="Question"
        className={inputClass}
        onChange={bind(setPrompt)}
        placeholder="Question"
        value={prompt}
      />
      {deck === "daily" ? null : (
        <input
          aria-label="Options separated by |"
          className={inputClass}
          onChange={bind(setOptions)}
          placeholder="Option | Option | …"
          value={options}
        />
      )}
      {deck === "trivia" ? (
        <input
          aria-label="Right answer (0-based)"
          className={inputClass}
          onChange={bind(setAnswer)}
          placeholder="Right answer index (0 = first)"
          value={answer}
        />
      ) : null}
      {deck === "trivia" ? (
        <input
          aria-label="Pack"
          className={inputClass}
          onChange={bind(setPack)}
          placeholder="Pack (general)"
          value={pack}
        />
      ) : null}
      <input
        aria-label="Tags"
        className={inputClass}
        onChange={bind(setTags)}
        placeholder="Tags, comma separated"
        value={tags}
      />
      {deck === "know-me" ? (
        <label className="flex items-center gap-2 text-sm font-bold">
          <input checked={couple} onChange={onCouple} type="checkbox" /> Couple
          pack
        </label>
      ) : null}
      <div className="flex items-center gap-2">
        <SmallButton tone="mint" type="submit">
          Add question
        </SmallButton>
        {message ? <span className="text-sm font-bold">{message}</span> : null}
      </div>
    </form>
  );
}

function Importer() {
  const importMany = useMutation(api.admin.content.importMany);
  const [text, setText] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const onText = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => setText(event.target.value),
    []
  );
  const onFile = useCallback(async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.size < 1_000_000) {
      setText(await file.text());
    }
  }, []);
  const run = useCallback(async () => {
    try {
      const { rows, skipped } = parseQuestions(text);
      const result = await importMany({ questions: rows });
      const problems = result.errors
        .map((error) => `row ${error.row}: ${error.message}`)
        .join("; ");
      setMessage(
        `Added ${result.added}. Skipped ${skipped + result.errors.length}. ${problems}`
      );
    } catch (error) {
      setMessage(errorText(error));
    }
  }, [importMany, text]);
  return (
    <Panel title="Import (CSV or JSON)">
      <p className="text-ink-muted text-xs font-semibold">
        CSV header: deck,prompt,options,answer,pack,tags,couple. Separate
        options and tags with |.
      </p>
      <input
        accept=".csv,.json,text/csv,application/json"
        aria-label="Choose a CSV or JSON file"
        onChange={onFile}
        type="file"
      />
      <textarea
        aria-label="Paste CSV or JSON"
        className={`${inputClass} min-h-32 font-mono`}
        onChange={onText}
        value={text}
      />
      <div className="flex items-center gap-2">
        <SmallButton disabled={!text.trim()} onClick={run} tone="mint">
          Import
        </SmallButton>
        {message ? <span className="text-sm font-bold">{message}</span> : null}
      </div>
    </Panel>
  );
}

function RowActions({
  id,
  active,
  row,
}: {
  id: Id<"questions">;
  active: boolean;
  row: QuestionRow;
}) {
  const save = useMutation(api.admin.content.save);
  const remove = useMutation(api.admin.content.remove);
  const toggle = useCallback(() => {
    const { deck, prompt, options, answer, pack, tags, couple } = row;
    save({
      id,
      question: {
        deck,
        prompt,
        options,
        answer,
        pack,
        tags,
        couple,
        active: !active,
      },
    }).catch(() => undefined);
  }, [active, id, row, save]);
  const del = useCallback(
    () => remove({ id }).catch(() => undefined),
    [id, remove]
  );
  return (
    <span className="flex gap-1">
      <SmallButton onClick={toggle}>{active ? "Hide" : "Show"}</SmallButton>
      <SmallButton onClick={del} tone="coral">
        Delete
      </SmallButton>
    </span>
  );
}

function DeckButton({
  deck,
  current,
  onPick,
}: {
  deck: (typeof DECKS)[number];
  current: Deck;
  onPick: (deck: Deck) => void;
}) {
  const onClick = useCallback(() => onPick(deck.id), [deck.id, onPick]);
  return (
    <SmallButton onClick={onClick} tone={current === deck.id ? "ink" : "paper"}>
      {deck.label}
    </SmallButton>
  );
}

/** Admin questions mixed into the built-in decks. */
export function ContentTab() {
  const [deck, setDeck] = useState<Deck>("this-or-that");
  const rows = useQuery(api.admin.content.list, { deck }) ?? [];
  const plain = useMemo(
    () =>
      rows.map(({ id, ...row }) => ({
        id,
        row: row as QuestionRow & { at: number },
      })),
    [rows]
  );
  const exportJson = useCallback(
    () =>
      download(
        `oddpair-${deck}.json`,
        JSON.stringify(
          plain.map(({ row }) => row),
          null,
          2
        ),
        "application/json"
      ),
    [deck, plain]
  );
  const exportCsv = useCallback(
    () =>
      download(
        `oddpair-${deck}.csv`,
        toCsv(plain.map(({ row }) => row)),
        "text/csv"
      ),
    [deck, plain]
  );
  const info = DECKS.find((entry) => entry.id === deck);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {DECKS.map((entry) => (
          <DeckButton
            current={deck}
            deck={entry}
            key={entry.id}
            onPick={setDeck}
          />
        ))}
      </div>
      <Panel
        actions={
          <span className="flex gap-1">
            <SmallButton onClick={exportCsv}>Export CSV</SmallButton>
            <SmallButton onClick={exportJson}>Export JSON</SmallButton>
          </span>
        }
        title={`${info?.label} · ${rows.length} added`}
      >
        <p className="text-ink-muted text-xs font-semibold">
          {info?.hint}. Built-in questions stay; these are added to them.
        </p>
        <AddForm deck={deck} />
        <Table
          head={["Question", "Options", "Tags", "Shown", ""]}
          rows={plain.map(({ id, row }) => [
            row.prompt,
            row.options
              .map((option, index) =>
                row.answer === index ? `✓${option}` : option
              )
              .join(" · "),
            [...row.tags, row.couple ? "couple" : ""]
              .filter(Boolean)
              .join(", "),
            row.active ? "yes" : "hidden",
            <RowActions active={row.active} id={id} key={id} row={row} />,
          ])}
        />
      </Panel>
      <Importer />
    </div>
  );
}
