import { useState } from "react";
import type { CeoBusinessOverview } from "../../../../packages/staff-contracts/types";
import type { Translate } from "../staffConfig";

export function CeoBusinessSummary({ data, language, t, openTasks }: {
  data?: CeoBusinessOverview;
  language: "en" | "fa";
  t: Translate;
  openTasks: (filter: string) => void;
}) {
  const [branch, setBranch] = useState("");
  const number = new Intl.NumberFormat(language === "fa" ? "fa-AF" : "en-AF");
  if (!data) return <section className="panel ceo-business-summary"><h2>{t("Business overview")}</h2><p role="status">{t("Business figures unavailable")}</p></section>;

  const inScope = (row: { branch_id: number | string }) => !branch || String(row.branch_id) === branch;
  const revenue = new Map<string, number>();
  for (const row of data.revenue.filter(inScope)) {
    revenue.set(row.currency, (revenue.get(row.currency) ?? 0) + Number(row.amount));
  }
  const count = (status: string, id = branch) => data.pipeline
    .filter((row) => row.status === status && (!id || String(row.branch_id) === id))
    .reduce((sum, row) => sum + Number(row.total), 0);
  const requests = data.requests;
  const alerts = (key: "approvals" | "delayed" | "overdue") => requests.reduce((sum, row) => sum + Number(row[key]), 0);
  const visibleBranches = data.branches.filter(({ id }) => !branch || String(id) === branch);

  return (
    <section className="panel ceo-business-summary" aria-labelledby="ceo-business-title">
      <div className="panel-heading">
        <div><h2 id="ceo-business-title">{t("Business overview")}</h2><p>{t("All recorded activity")}</p></div>
        <label>{t("Branch")}
          <select value={branch} onChange={(event) => setBranch(event.target.value)}>
            <option value="">{t("All branches")}</option>
            {data.branches.map(({ id, name }) => <option key={id} value={String(id)}>{name}</option>)}
          </select>
        </label>
      </div>
      <div className="ceo-business-grid">
        <section>
          <h3>{t("Revenue")}</h3>
          <p>{t("Posted customer payments")}</p>
          {revenue.size === 0 ? <p>{t("No posted payments")}</p> : (
            <ul>{[...revenue].map(([currency, amount]) => (
              <li key={currency}><strong>{new Intl.NumberFormat(number.resolvedOptions().locale, { style: "currency", currency, currencyDisplay: "code" }).format(amount)}</strong></li>
            ))}</ul>
          )}
        </section>
        <section>
          <h3>{t("Sales pipeline")}</h3>
          <dl>{[["draft", "New inquiries"], ["active", "Active leads"], ["closed", "Closed leads"]].map(([status, label]) => (
            <div key={status}><dt>{t(label)}</dt><dd>{number.format(count(status))}</dd></div>
          ))}</dl>
        </section>
        <section>
          <h3>{t("Branch performance")}</h3>
          <dl>{visibleBranches.map(({ id, name }) => (
            <div key={id}><dt>{name}</dt><dd>{number.format(count("closed", String(id)))} {t("Closed leads")}</dd></div>
          ))}</dl>
        </section>
      </div>
      <section className="ceo-business-alerts" aria-labelledby="ceo-alert-title">
        <h3 id="ceo-alert-title">{t("Approvals and alerts")} · {t("All branches")}</h3>
        <button className="button secondary" onClick={() => openTasks("approval")}>{number.format(alerts("approvals"))} {t("Pending deadline requests")}</button>
        <button className="button secondary" onClick={() => openTasks("delayed")}>{number.format(alerts("delayed"))} {t("Delayed tasks")}</button>
        <button className="button secondary" onClick={() => openTasks("overdue")}>{number.format(alerts("overdue"))} {t("Overdue tasks")}</button>
      </section>
    </section>
  );
}
