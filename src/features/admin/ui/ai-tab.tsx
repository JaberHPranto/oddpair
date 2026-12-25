"use client";

import { useMutation, useQuery } from "convex/react";
import { useCallback } from "react";
import { Toggle } from "@/components/ui/toggle";
import { api } from "../../../../convex/_generated/api";
import { Panel, Stat, Table, usd } from "./kit";

/** AI cost by game and model, with the kill switch. */
export function AiTab() {
  const data = useQuery(api.admin.ai.costs, {});
  const save = useMutation(api.admin.config.set);
  const killed =
    data?.status.available === false && data.status.reason === "kill-switch";
  const onKill = useCallback(
    (next: boolean) =>
      save({ key: "killSwitch", value: next }).catch(() => undefined),
    [save]
  );
  if (!data) {
    return <p className="font-bold">Loading…</p>;
  }
  const { total } = data;
  return (
    <div className="flex flex-col gap-4">
      <Panel
        actions={
          <span className="flex items-center gap-2 font-extrabold">
            Kill switch{" "}
            <Toggle
              checked={killed}
              label="AI kill switch"
              onCheckedChange={onKill}
            />
          </span>
        }
        title={`AI · ${data.month}`}
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat
            label="Spend"
            note={`of ${usd(data.status.budgetUsd)}`}
            value={usd(total.costUsd)}
          />
          <Stat
            label="Calls"
            note={`${total.failed} failed/flagged`}
            value={total.calls}
          />
          <Stat label="Tokens in" value={total.promptTokens.toLocaleString()} />
          <Stat
            label="Tokens out"
            value={total.completionTokens.toLocaleString()}
          />
          <Stat label="Cost / credit" value={usd(total.costPerCredit)} />
        </div>
      </Panel>
      <Panel title="By game">
        <Table
          head={[
            "Game",
            "Calls",
            "Tokens in/out",
            "Credits",
            "Cost",
            "Cost / credit",
          ]}
          rows={data.byGame.map((row) => [
            row.gameId,
            row.calls,
            `${row.promptTokens} / ${row.completionTokens}`,
            row.credits,
            usd(row.costUsd),
            usd(row.costPerCredit),
          ])}
        />
      </Panel>
      <Panel title="By model">
        <Table
          head={[
            "Model",
            "Calls",
            "Failed",
            "Tokens in/out",
            "Cost",
            "Cost / credit",
          ]}
          rows={data.byModel.map((row) => [
            row.model,
            row.calls,
            row.failed,
            `${row.promptTokens} / ${row.completionTokens}`,
            usd(row.costUsd),
            usd(row.costPerCredit),
          ])}
        />
      </Panel>
    </div>
  );
}
