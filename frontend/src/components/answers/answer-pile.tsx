"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react";
import { Paper, Shop } from "@/components/shop/shop";
import { Button } from "@/components/ui/button";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { cn, formatDateTime, formatDuration, truncate } from "@/lib/utils";
import type { FormFieldDef } from "@/types/form";
import { AnswerValue, answerText } from "./answer-value";
import type { Answer } from "./answers";

/** Who filled it in, as far as the form asked. Otherwise the sheet's number. */
export function nameOf(answer: Answer, questions: FormFieldDef[], number: number): string {
  const byName = questions.find((f) => f.type === "short_text" && /\bname\b/i.test(f.label));
  const byEmail = questions.find((f) => f.type === "email");
  return (
    (byName && answerText(byName, answer.answers[byName.id])) ||
    answer.respondentEmail ||
    (byEmail && answerText(byEmail, answer.answers[byEmail.id])) ||
    `Sheet ${number.toLocaleString("en-US")}`
  );
}

interface AnswerPileProps {
  heading: string;
  answer: Answer;
  name: string;
  /** Such as "3 of 24". */
  position: string;
  /** How many sheets show from under this one. */
  under: number;
  questions: FormFieldDef[];
  canGoBack: boolean;
  canGoOn: boolean;
  onTurn: (by: 1 | -1) => void;
  onDelete: () => void;
}

/** The answers as a pile of filled-in sheets, turned over one by one. */
export function AnswerPile({
  heading,
  answer,
  name,
  position,
  under,
  questions,
  canGoBack,
  canGoOn,
  onTurn,
  onDelete,
}: AnswerPileProps) {
  // What was on top before the last turn. It leaves, or the new one comes back on.
  const [direction, setDirection] = React.useState<1 | -1 | null>(null);
  const [leaving, setLeaving] = React.useState<{ answer: Answer; name: string } | null>(null);
  const touchX = React.useRef<number | null>(null);

  const turn = (by: 1 | -1) => {
    if (!(by === 1 ? canGoOn : canGoBack)) return;
    setDirection(by);
    setLeaving(by === 1 ? { answer, name } : null);
    onTurn(by);
  };

  useKeyboardShortcuts([
    { key: "ArrowRight", handler: () => turn(1) },
    { key: "ArrowLeft", handler: () => turn(-1) },
  ]);

  const face = (a: Answer, n: string) => (
    <AnswerSheet answer={a} name={n} questions={questions} />
  );

  return (
    <Shop className="overflow-x-clip rounded-card bg-(--shop-case) px-4 pt-6 pb-8 sm:px-8 sm:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-3xl sm:text-4xl">{heading}</h1>
          <p className="mt-1.5 text-sm text-muted">
            Turn them over one by one
            <span className="pointer-coarse:hidden">, or use the arrow keys</span>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button icon size="lg" disabled={!canGoBack} onClick={() => turn(-1)} aria-label="Previous sheet">
            <ArrowLeft />
          </Button>
          <span className="min-w-20 text-center text-sm text-muted tabular-nums" aria-live="polite">
            {position}
          </span>
          <Button icon size="lg" variant="primary" disabled={!canGoOn} onClick={() => turn(1)} aria-label="Next sheet">
            <ArrowRight />
          </Button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div
          className="relative mx-auto w-full max-w-2xl"
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const moved = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(moved) > 70) turn(moved < 0 ? 1 : -1);
          }}
        >
          {["rotate-[1.6deg]", "-rotate-[1.2deg]", "rotate-[2.6deg]"].slice(0, under).map((tilt) => (
            <Paper key={tilt} className={cn("paper-shadow absolute inset-0 brightness-95", tilt)} aria-hidden />
          ))}
          <div
            key={answer.id}
            className={cn("relative", direction === -1 && "sheet-on")}
            onAnimationEnd={() => setDirection(null)}
          >
            {face(answer, name)}
          </div>
          {leaving && leaving.answer.id !== answer.id && (
            <div
              key={`off-${leaving.answer.id}`}
              className="sheet-off pointer-events-none absolute inset-x-0 top-0"
              aria-hidden
              onAnimationEnd={() => setLeaving(null)}
            >
              {face(leaving.answer, leaving.name)}
            </div>
          )}
        </div>

        <aside className="grid gap-5">
          <h2 className="display text-xl">This sheet</h2>
          <AnswerDetails answer={answer} dated />
          <Button variant="ghost-danger" className="-ml-4 justify-self-start" onClick={onDelete}>
            <Trash2 />
            Delete this answer
          </Button>
        </aside>
      </div>
    </Shop>
  );
}

function AnswerSheet({
  answer,
  name,
  questions,
}: {
  answer: Answer;
  name: string;
  questions: FormFieldDef[];
}) {
  return (
    <Paper className="paper-shadow min-h-[26rem] px-6 pt-7 pb-9 sm:px-10 sm:pt-9">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-edge pb-4">
        <h2 className="display min-w-0 text-2xl wrap-anywhere sm:text-3xl">{name}</h2>
        <time className="text-sm text-muted" dateTime={new Date(answer.submittedAt).toISOString()}>
          {formatDateTime(answer.submittedAt)}
        </time>
      </div>
      <dl className="mt-5 grid gap-4.5">
        {questions.map((f) => (
          <div key={f.id} className="min-w-0">
            <dt className="text-sm text-muted">{f.label}</dt>
            <dd className="mt-1 whitespace-pre-line wrap-anywhere">
              <AnswerValue field={f} value={answer.answers[f.id]} />
            </dd>
          </div>
        ))}
      </dl>
    </Paper>
  );
}

/** What the browser told about the visit. `dated` adds when it was sent and how long it took. */
export function AnswerDetails({ answer, dated }: { answer: Answer; dated?: boolean }) {
  const { device, browser, hidden } = answer.metadata as {
    device?: unknown;
    browser?: unknown;
    hidden?: Record<string, unknown>;
  };
  const rows: [string, unknown][] = [
    ...(dated
      ? ([
          ["Sent", formatDateTime(answer.submittedAt)],
          ["Took", formatDuration(answer.completionTimeSeconds ?? 0)],
        ] as [string, unknown][])
      : []),
    ["Email", answer.respondentEmail],
    ["Device", typeof device === "string" && device.charAt(0).toUpperCase() + device.slice(1)],
    ["Browser", browser],
    ["UTM source", hidden?.utm_source],
  ];
  const known = rows.filter((row): row is [string, string] => typeof row[1] === "string" && row[1] !== "");
  if (known.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm lg:grid-cols-1">
      {known.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-muted">{label}</dt>
          <dd className="font-medium wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The same answers as rows. */
export function AnswerList({
  answers,
  questions,
  collectEmail,
  onOpen,
  onDelete,
}: {
  answers: Answer[];
  questions: FormFieldDef[];
  collectEmail: boolean;
  onOpen: (answer: Answer) => void;
  onDelete: (answer: Answer) => void;
}) {
  const shown = questions.slice(0, collectEmail ? 2 : 3);
  const cell = (f: FormFieldDef, a: Answer) =>
    truncate(answerText(f, a.answers[f.id]), 60) || <span className="text-muted">–</span>;

  return (
    <div className="card overflow-hidden p-0">
      {/* Phones */}
      <ul className="list plain sm:hidden">
        {answers.map((a) => (
          <li key={a.id} className="px-4!">
            <button
              type="button"
              onClick={() => onOpen(a)}
              className="grid min-w-0 flex-1 cursor-pointer gap-1 text-left"
            >
              <span className="text-xs text-muted tabular-nums">{formatDateTime(a.submittedAt)}</span>
              {collectEmail && a.respondentEmail && (
                <span className="truncate font-medium">{a.respondentEmail}</span>
              )}
              {shown.slice(0, 2).map((f) => (
                <span key={f.id} className="min-w-0">
                  <span className="block truncate text-xs text-muted">{f.label}</span>
                  <span className="line-clamp-1">{cell(f, a)}</span>
                </span>
              ))}
            </button>
            <Button icon variant="ghost-danger" onClick={() => onDelete(a)} aria-label="Delete answer">
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>

      {/* Tablets and up */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Sent</th>
              {collectEmail && <th scope="col">Email</th>}
              {shown.map((f) => (
                <th scope="col" key={f.id}>
                  {truncate(f.label, 32)}
                </th>
              ))}
              <th scope="col">Took</th>
              <th scope="col" className="w-px">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {answers.map((a) => (
              <tr key={a.id}>
                <td className="whitespace-nowrap text-muted tabular-nums">
                  {formatDateTime(a.submittedAt)}
                </td>
                {collectEmail && (
                  <td className="whitespace-nowrap font-medium!">
                    {truncate(a.respondentEmail ?? "–", 32)}
                  </td>
                )}
                {shown.map((f) => (
                  <td key={f.id}>
                    <span className="line-clamp-1">{cell(f, a)}</span>
                  </td>
                ))}
                <td className="whitespace-nowrap text-muted tabular-nums">
                  {formatDuration(a.completionTimeSeconds ?? 0)}
                </td>
                <td className="whitespace-nowrap">
                  <Button size="sm" variant="ghost" onClick={() => onOpen(a)}>
                    View
                  </Button>
                  <Button size="sm" icon variant="ghost-danger" onClick={() => onDelete(a)} aria-label="Delete answer">
                    <Trash2 />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
