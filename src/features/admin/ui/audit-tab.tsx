"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Panel, Table, when } from "./kit";

export function AuditTab() {
  const rows = useQuery(api.admin.config.auditLog) ?? [];
  return (
    <Panel title="Audit log">
      <Table
        head={["When", "Who", "Action", "Target", "Detail"]}
        rows={rows.map((row) => [
          when(row.at),
          `@${row.actor}`,
          row.action,
          row.target ?? "",
          JSON.stringify(row.detail ?? ""),
        ])}
      />
    </Panel>
  );
}
