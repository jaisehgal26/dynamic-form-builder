"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Download, Inbox, Search, Trash2 } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/input";
import { Spinner } from "@/components/ui/loading";
import { ConfirmModal, Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { toast } from "@/lib/toast";
import { formatDateTime, formatDuration, truncate } from "@/lib/utils";
import type { FormFieldDef } from "@/types/form";
import { answerText } from "./answer-value";
import { AnswerDetails, AnswerList, AnswerPile, nameOf } from "./answer-pile";

export interface Answer {
  id: string;
  respondentEmail: string | null;
  answers: Record<string, unknown>;
  metadata: Record<string, unknown>;
  startedAt: number | null;
  submittedAt: number;
  completionTimeSeconds: number | null;
}

/** How many the server sends at a time. */
const PAGE_SIZE = 50;

type DateRange = "all" | "7d" | "30d" | "today";

const RANGES: { value: DateRange; label: string }[] = [
  { value: "all", label: "All time" },
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

function rangeToTimestamps(range: DateRange): { from?: number; to?: number } {
  if (range === "all") return {};
  const now = Date.now();
  if (range === "today") {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return { from: start.getTime(), to: now };
  }
  const days = range === "7d" ? 7 : 30;
  return { from: now - days * 24 * 60 * 60 * 1000, to: now };
}

const sheets = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "sheet" : "sheets"}`;

export function Answers({
  formId,
  fields,
  collectEmail,
  initialResponses,
  initialTotal,
  newCount,
  onCounted,
}: {
  formId: string;
  fields: FormFieldDef[];
  collectEmail: boolean;
  initialResponses: Answer[];
  initialTotal: number;
  newCount: number;
  onCounted: (total: number) => void;
}) {
  const router = useRouter();
  const [responses, setResponses] = React.useState(initialResponses);
  const [total, setTotal] = React.useState(initialTotal);
  const [page, setPage] = React.useState(1);
  const [range, setRange] = React.useState<DateRange>("all");
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [look, setLook] = React.useState<"pile" | "list">("pile");
  const [index, setIndex] = React.useState(0);
  const [open, setOpen] = React.useState<Answer | null>(null);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const questions = React.useMemo(
    () => fields.filter((f) => f.type !== "section_heading" && f.type !== "page_break"),
    [fields],
  );

  const fetchPage = async (nextPage: number, nextRange = range) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(nextPage) });
      const ts = rangeToTimestamps(nextRange);
      if (ts.from) params.set("from", String(ts.from));
      if (ts.to) params.set("to", String(ts.to));
      const res = await fetch(`/api/forms/${formId}/responses?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setResponses(data.responses);
      setTotal(data.total);
      setPage(data.page);
      return data.responses as Answer[];
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load");
      return null;
    } finally {
      setLoading(false);
    }
  };

  // The search looks through the page that is loaded: the server sends one page at a time.
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return responses;
    return responses.filter(
      (r) =>
        r.respondentEmail?.toLowerCase().includes(q) ||
        questions.some((f) => answerText(f, r.answers[f.id]).toLowerCase().includes(q)),
    );
  }, [query, responses, questions]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const at = Math.min(index, Math.max(0, filtered.length - 1));
  const current = filtered[at];
  const searching = query.trim() !== "";

  // At the edge of what is loaded, turning goes on with the next page.
  const canGoBack = at > 0 || (!searching && page > 1);
  const canGoOn = at < filtered.length - 1 || (!searching && page < totalPages);
  const turn = async (by: 1 | -1) => {
    if (loading || !(by === 1 ? canGoOn : canGoBack)) return;
    if (filtered[at + by]) {
      setIndex(at + by);
      return;
    }
    const rows = await fetchPage(page + by);
    if (rows) setIndex(by === 1 ? 0 : rows.length - 1);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/forms/${formId}/responses/${deleteId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete");
      }
      setResponses((prev) => prev.filter((r) => r.id !== deleteId));
      setTotal(Math.max(0, total - 1));
      if (range === "all") onCounted(Math.max(0, total - 1));
      toast.success("Answer deleted");
      setDeleteId(null);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
    } finally {
      setDeleting(false);
    }
  };

  const numberOf = (i: number) => total - (page - 1) * PAGE_SIZE - i;
  const heading =
    range === "all" && newCount > 0 && !searching
      ? `${newCount.toLocaleString("en-US")} new ${newCount === 1 ? "sheet" : "sheets"}`
      : searching
        ? `${sheets(filtered.length)} found`
        : sheets(total);

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Tabs
          size="sm"
          label="How to read the answers"
          value={look}
          onValueChange={setLook}
          tabs={[
            { value: "pile", label: "Pile" },
            { value: "list", label: "List" },
          ]}
        />
        <SearchInput
          icon={<Search />}
          className="min-w-44 flex-1 sm:max-w-72"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          placeholder={totalPages > 1 ? "Search this page" : "Search answers"}
          aria-label="Search answers"
        />
        <Select
          className="w-38!"
          aria-label="Date range"
          value={range}
          options={RANGES}
          onValueChange={(r) => {
            setRange(r);
            setIndex(0);
            void fetchPage(1, r);
          }}
        />
        {loading && <Spinner />}
        <a
          href={`/api/forms/${formId}/responses/export`}
          target="_blank"
          rel="noreferrer"
          aria-disabled={total === 0}
          className={buttonClass({ className: "ml-auto" })}
        >
          <Download />
          Export CSV
        </a>
      </div>

      {!current ? (
        <div className="card">
          {responses.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={range === "all" ? "No answers yet" : "No answers in these days"}
              description={
                range === "all"
                  ? "When someone fills in your form, their sheet lands here."
                  : "Choose a longer time to see older ones."
              }
            />
          ) : (
            <EmptyState
              icon={Search}
              title="Nothing found"
              description="Try another word, or clear the search to see every answer."
            />
          )}
        </div>
      ) : look === "pile" ? (
        <AnswerPile
          heading={heading}
          answer={current}
          name={nameOf(current, questions, numberOf(at))}
          position={`${((page - 1) * PAGE_SIZE + at + 1).toLocaleString("en-US")} of ${(searching ? filtered.length : total).toLocaleString("en-US")}`}
          under={Math.min(3, filtered.length - at - 1 + (canGoOn && at === filtered.length - 1 ? 1 : 0))}
          questions={questions}
          canGoBack={canGoBack}
          canGoOn={canGoOn}
          onTurn={turn}
          onDelete={() => setDeleteId(current.id)}
        />
      ) : (
        <AnswerList
          answers={filtered}
          questions={questions}
          collectEmail={collectEmail}
          onOpen={setOpen}
          onDelete={(a) => setDeleteId(a.id)}
        />
      )}

      {look === "list" && total > PAGE_SIZE && (
        <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted">
          <span className="tabular-nums">
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of{" "}
            {total.toLocaleString("en-US")}
          </span>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              icon
              variant="ghost"
              disabled={page <= 1 || loading}
              onClick={() => fetchPage(page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft />
            </Button>
            <span className="px-1 tabular-nums">
              Page {page} / {totalPages}
            </span>
            <Button
              size="sm"
              icon
              variant="ghost"
              disabled={page >= totalPages || loading}
              onClick={() => fetchPage(page + 1)}
              aria-label="Next page"
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}

      <Modal
        open={!!open}
        onOpenChange={(o) => !o && setOpen(null)}
        size="lg"
        title="The whole sheet"
        description={open ? `${formatDateTime(open.submittedAt)}, took ${formatDuration(open.completionTimeSeconds ?? 0)}` : undefined}
      >
        {open && (
          <>
            <AnswerDetails answer={open} />
            <dl className="grid gap-4">
              {questions.map((f) => (
                <div key={f.id} className="min-w-0">
                  <dt className="text-sm text-muted">{truncate(f.label, 200)}</dt>
                  <dd className="mt-0.5 wrap-anywhere">
                    {answerText(f, open.answers[f.id]) || <span className="text-muted">No answer</span>}
                  </dd>
                </div>
              ))}
            </dl>
            <Button
              variant="ghost-danger"
              className="justify-self-start"
              onClick={() => {
                setDeleteId(open.id);
                setOpen(null);
              }}
            >
              <Trash2 />
              Delete this answer
            </Button>
          </>
        )}
      </Modal>

      <ConfirmModal
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete this answer?"
        description="It is removed for good, and so are its numbers."
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
