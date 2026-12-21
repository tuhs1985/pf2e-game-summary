import { useLayoutEffect, useRef } from "react";
import {
  type Field,
  type Answer,
  type Row,
  type Template,
  makeExtra,
  newRow,
  limits,
} from "../core/model.ts";
import { controlId, subtotal, sumRows, activeRows } from "../core/evaluate.ts";
import { withUnit } from "../core/message.ts";
import { Control, Remove, focusControl, optionsFor, useValidation } from "./Controls.tsx";

interface Props {
  f: Field;
  a: Answer;
  t: Template;
  onChange: (a: Answer) => void;
}
export function ListControl({ f, a, t, onChange }: Props) {
  const group = f.kind === "group";
  const single = group && f.single;
  const calculated = f.kind === "calculated";
  const awards = f.kind === "awards";
  const players = f.kind === "players";
  const choices = optionsFor(t, f.setId);
  const focusAfterInsert = useRef("");
  const addID = controlId(f.id, "add");
  const addValidation = useValidation(addID);
  useLayoutEffect(() => {
    if (focusAfterInsert.current) {
      focusControl(focusAfterInsert.current);
      focusAfterInsert.current = "";
    }
  });
  const rows = single && !a.rows.length ? [{ ...newRow(f, t), id: "record" }] : a.rows;
  const setRows = (items: Row[]) => onChange({ ...a, rows: items });
  const addRow = () => {
    const r = newRow(f, t);
    focusAfterInsert.current = controlId(
      f.id,
      r.id,
      group ? f.columns[0].id : awards ? "choice" : "name",
    );
    setRows([...rows, r]);
  };
  const active = activeRows(f, rows);
  const rowClass =
    "repeated " +
    (awards
      ? "award"
      : players
        ? "player"
        : calculated
          ? "amount"
          : f.quantity
            ? "with-qty"
            : "linked");
  return (
    <>
      {f.intro && (
        <label>
          {f.introLabel}
          <input
            value={a.text}
            maxLength={limits.longText}
            id={controlId(f.id, "statement")}
            placeholder={f.introHint}
            onChange={(e) => onChange({ ...a, text: e.target.value })}
          />
        </label>
      )}
      {!group && rows.length > 0 && (
        <div className={rowClass + " col-labels"} aria-hidden="true">
          <small>{awards ? "Choice" : f.nameLabel}</small>
          <small>{awards ? "Qty" : f.valueLabel}</small>
          {f.kind === "links" && f.quantity && <small>Qty</small>}
        </div>
      )}
      {rows.map((r, index) => {
        const n = index + 1;
        const update = (patch: Partial<Row>) =>
          setRows(rows.map((row) => (row.id === r.id ? { ...row, ...patch } : row)));
        const id = (...keys: string[]) => controlId(f.id, r.id, ...keys);
        const remove = (
          <Remove
            label={f.label + " " + n}
            onClick={() => setRows(rows.filter((row) => row.id !== r.id))}
          />
        );
        const choice = choices.find((o) => o.id === r.choice);
        const addExtra = (negative: boolean) => {
          const extra = makeExtra({ negative });
          focusAfterInsert.current = id(extra.id, "name");
          update({ extras: [...r.extras, extra] });
        };
        const current = active.find((row) => row.id === r.id);
        return (
          <div key={r.id} className={calculated || group ? "entry" : "compact-entry"}>
            {group ? (
              <div className="group-row">
                {!single && (
                  <div className="bar">
                    <small>
                      {f.label} {n}
                    </small>
                    {remove}
                  </div>
                )}
                <div className="group-inputs">
                  {f.columns.map((c) => (
                    <label key={c.id}>
                      {c.label}
                      {c.required && <span className="required"> *</span>}
                      <Control
                        id={id(c.id)}
                        label={c.label + (single ? "" : " " + n)}
                        value={r.cells[c.id] || ""}
                        kind={c.kind}
                        required={c.required}
                        placeholder={c.placeholder}
                        options={optionsFor(t, c.setId)}
                        maxLength={limits.longText}
                        onChange={(value) => update({ cells: { ...r.cells, [c.id]: value } })}
                      />
                      {c.help && <small>{c.help}</small>}
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <div className={rowClass}>
                {awards ? (
                  <Control
                    id={id("choice")}
                    label={f.label + " " + n}
                    kind="choice"
                    options={choices}
                    value={r.choice}
                    onChange={(choice) => update({ choice, name: "" })}
                  />
                ) : (
                  <Control
                    id={id("name")}
                    label={f.nameLabel + " " + n}
                    value={r.name}
                    onChange={(name) => update({ name })}
                  />
                )}
                {!awards && (
                  <Control
                    id={id("value")}
                    label={f.valueLabel + " " + n}
                    kind={players ? "mention" : calculated ? "number" : "link"}
                    value={r.value}
                    decimals={f.decimals}
                    placeholder={players ? "Paste user ID" : undefined}
                    onChange={(value) => update({ value })}
                  />
                )}
                {(awards || (f.kind === "links" && f.quantity)) && (
                  <Control
                    id={id("qty")}
                    label={f.label + " quantity " + n}
                    kind="number"
                    decimals={false}
                    value={r.qty}
                    onChange={(qty) => update({ qty })}
                  />
                )}
                {remove}
                {awards && choice?.prompt && (
                  <div className="custom-name">
                    <Control
                      id={id("name")}
                      label={choice.prompt + " " + n}
                      placeholder={choice.prompt}
                      value={r.name}
                      onChange={(name) => update({ name })}
                    />
                  </div>
                )}
              </div>
            )}

            {(calculated || (group && f.nested)) && (
              <>
                {r.extras.map((x, i) => {
                  if (calculated && !(x.negative ? f.negative : f.positive)) return null;
                  const title = group ? f.nestedLabel : x.negative ? f.deduction : f.bonus;
                  const number = " " + n + "." + (i + 1);
                  const patch = (values: Partial<typeof x>) =>
                    update({
                      extras: r.extras.map((e) => (x.id === e.id ? { ...e, ...values } : e)),
                    });
                  return (
                    <div key={x.id} className={group ? "repeated nested" : "repeated adjustment"}>
                      <span className={x.negative ? "bad" : "good"}>
                        {group ? "•" : x.negative ? "−" : "+"}
                      </span>
                      <Control
                        id={id(x.id, "name")}
                        label={title + number}
                        placeholder={title}
                        value={x.name}
                        onChange={(name) => patch({ name })}
                      />
                      {calculated && (
                        <Control
                          id={id(x.id, "value")}
                          label={title + " " + f.valueLabel + number}
                          kind="number"
                          decimals={f.decimals}
                          value={x.value}
                          onChange={(value) => patch({ value })}
                        />
                      )}
                      <Remove
                        label={title + number}
                        onClick={() => update({ extras: r.extras.filter((e) => e.id !== x.id) })}
                      />
                    </div>
                  );
                })}
                <div className="adjust-actions">
                  {(group || f.positive) && (
                    <button
                      type="button"
                      disabled={r.extras.length >= limits.extras}
                      onClick={() => addExtra(false)}
                    >
                      + Add {(group ? f.nestedLabel : f.bonus).toLowerCase()}
                    </button>
                  )}
                  {calculated && f.negative && (
                    <button
                      type="button"
                      disabled={r.extras.length >= limits.extras}
                      onClick={() => addExtra(true)}
                    >
                      − Add {f.deduction.toLowerCase()}
                    </button>
                  )}
                </div>
                {calculated && f.subtotals && current && (
                  <small className="bar">
                    Subtotal <output>{withUnit(f, subtotal(current).toFixed())}</output>
                  </small>
                )}
              </>
            )}
          </div>
        );
      })}
      {!single && (
        <button
          type="button"
          className="wide"
          disabled={rows.length >= limits.rows}
          id={addID}
          {...addValidation}
          onClick={addRow}
        >
          + {f.addLabel}
        </button>
      )}
      {calculated && f.total && rows.length > 0 && (
        <strong className="bar total">
          Total <output aria-live="polite">{withUnit(f, sumRows(active).toFixed())}</output>
        </strong>
      )}
    </>
  );
}
