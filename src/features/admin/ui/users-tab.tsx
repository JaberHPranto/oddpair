"use client";

import { useMutation, useQuery } from "convex/react";
import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { errorText, inputClass, Panel, SmallButton, Table, when } from "./kit";

function Grant({ userId }: { userId: Id<"users"> }) {
  const grant = useMutation(api.credits.grantBonus);
  const [amount, setAmount] = useState("10");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const onAmount = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setAmount(event.target.value),
    []
  );
  const onNote = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setNote(event.target.value),
    []
  );
  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      try {
        const result = await grant({
          userId,
          amount: Number(amount),
          note: note || undefined,
        });
        setMessage(`Bonus is now ${result.bonus}`);
      } catch (error) {
        setMessage(errorText(error));
      }
    },
    [amount, grant, note, userId]
  );
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={submit}>
      <label className="text-sm font-bold">
        Bonus credits{" "}
        <input
          aria-label="Amount (negative removes)"
          className={`${inputClass} w-24`}
          onChange={onAmount}
          type="number"
          value={amount}
        />
      </label>
      <input
        aria-label="Note"
        className={inputClass}
        onChange={onNote}
        placeholder="Note (optional)"
        value={note}
      />
      <SmallButton tone="mint" type="submit">
        Apply
      </SmallButton>
      {message ? <span className="text-sm font-bold">{message}</span> : null}
    </form>
  );
}

function Detail({ userId }: { userId: Id<"users"> }) {
  const user = useQuery(api.admin.users.detail, { userId });
  const suspend = useMutation(api.admin.users.setSuspended);
  const revoke = useMutation(api.admin.users.revokeSessions);
  const remove = useMutation(api.admin.users.deleteUser);
  const [message, setMessage] = useState<string | null>(null);
  const run = useCallback(
    async (action: () => Promise<unknown>, done: string) => {
      try {
        await action();
        setMessage(done);
      } catch (error) {
        setMessage(errorText(error));
      }
    },
    []
  );
  const toggleSuspend = useCallback(
    () =>
      run(
        () => suspend({ userId, suspended: user?.role !== "suspended" }),
        "Saved"
      ),
    [run, suspend, user?.role, userId]
  );
  const signOut = useCallback(
    () => run(() => revoke({ userId }), "Signed out everywhere"),
    [revoke, run, userId]
  );
  const del = useCallback(() => {
    // biome-ignore lint/suspicious/noAlert: deliberate extra confirmation for a destructive admin action
    const typed = window.prompt("Type DELETE to delete this account forever");
    if (typed === "DELETE") {
      run(() => remove({ userId, confirm: "DELETE" }), "Deleted");
    }
  }, [remove, run, userId]);

  if (user === undefined) {
    return <p className="font-bold">Loading…</p>;
  }
  if (user === null) {
    return <p className="font-bold">Account deleted.</p>;
  }
  return (
    <Panel title={`@${user.username ?? "—"}`}>
      <p className="text-sm font-semibold">
        {user.email} · {user.role} · joined {when(user.createdAt)} ·{" "}
        {user.activeSessions} signed-in device(s)
      </p>
      <div className="flex flex-wrap gap-2">
        {user.role === "superuser" ? null : (
          <SmallButton
            onClick={toggleSuspend}
            tone={user.role === "suspended" ? "mint" : "coral"}
          >
            {user.role === "suspended" ? "Unsuspend" : "Suspend"}
          </SmallButton>
        )}
        <SmallButton onClick={signOut}>Sign out everywhere</SmallButton>
        {user.role === "superuser" ? null : (
          <SmallButton onClick={del} tone="coral">
            Delete account
          </SmallButton>
        )}
        {message ? <span className="text-sm font-bold">{message}</span> : null}
      </div>
      <p className="text-sm font-bold">
        Credits: {user.balance.monthlyLeft} monthly + {user.balance.bonus} bonus
        ({user.balance.month})
      </p>
      <Grant userId={userId} />
      <h3 className="font-extrabold">Duos</h3>
      <Table
        head={["Partner", "Last played"]}
        rows={user.duos.map((duo) => [
          `@${duo.partner}`,
          when(duo.lastPlayedAt),
        ])}
      />
      <h3 className="font-extrabold">Recent ranked games</h3>
      <Table
        head={["Game", "Result", "Counted", "When"]}
        rows={user.results.map((row) => [
          row.gameId,
          row.result,
          row.counted ? "yes" : "capped",
          when(row.at),
        ])}
      />
      <h3 className="font-extrabold">Credit ledger</h3>
      <Table
        head={["When", "Kind", "Monthly", "Bonus", "Note"]}
        rows={user.ledger.map((row) => [
          when(row.at),
          row.kind,
          row.fromMonthly,
          row.fromBonus,
          row.note ?? "",
        ])}
      />
    </Panel>
  );
}

function UserRow({
  id,
  label,
  onPick,
}: {
  id: Id<"users">;
  label: string;
  onPick: (id: Id<"users">) => void;
}) {
  const onClick = useCallback(() => onPick(id), [id, onPick]);
  return (
    <button
      className="text-left font-bold underline"
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  );
}

export function UsersTab() {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<Id<"users"> | null>(null);
  const results = useQuery(api.admin.users.search, { text }) ?? [];
  const onText = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setText(event.target.value),
    []
  );
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Panel title="Players">
        <input
          aria-label="Search by username or email"
          className={inputClass}
          onChange={onText}
          placeholder="Search @username or email"
          value={text}
        />
        <Table
          head={["Player", "Role", "Joined"]}
          rows={results.map((user) => [
            <UserRow
              id={user.id}
              key={user.id}
              label={`@${user.username ?? "—"}`}
              onPick={setPicked}
            />,
            user.role,
            when(user.createdAt),
          ])}
        />
      </Panel>
      {picked ? (
        <Detail userId={picked} />
      ) : (
        <p className="font-semibold">Pick a player to see details.</p>
      )}
    </div>
  );
}
