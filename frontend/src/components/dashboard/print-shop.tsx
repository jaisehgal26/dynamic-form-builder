"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  Archive,
  ArchiveRestore,
  BarChart3,
  Inbox,
  MoreVertical,
  Plus,
  Printer,
  Search,
  Trash2,
  Undo2,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { AccountMenu } from "@/components/layout/account-menu";
import { Shop } from "@/components/shop/shop";
import { Button, buttonClass } from "@/components/ui/button";
import { Dropdown, MenuDivider, MenuItem } from "@/components/ui/dropdown";
import { SearchInput } from "@/components/ui/input";
import { countNew, meetForms, type SeenAnswers } from "@/lib/seen-answers";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { FormSummary } from "@/types/form";
import { DeleteFormModal } from "./delete-form-modal";
import { SmallSheet } from "./small-sheet";

type Status = FormSummary["status"];

const NUMBERS = [
  "No", "One", "Two", "Three", "Four", "Five", "Six",
  "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
];

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** What each move asks the server for, and what it is called afterwards. */
function moveRequest(form: FormSummary, to: Status): [string, RequestInit, string] {
  const url = `/api/forms/${form.id}`;
  if (to === "published") {
    return [`${url}/publish`, { method: "POST" }, "Form published"];
  }
  if (to === "draft" && form.status === "published") {
    return [`${url}/unpublish`, { method: "POST" }, "Form unpublished"];
  }
  return [
    url,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: to }),
    },
    to === "archived" ? "Form archived" : "Form restored to draft",
  ];
}

export function PrintShop({ forms: initial }: { forms: FormSummary[] }) {
  const router = useRouter();
  const [forms, setForms] = React.useState(initial);
  const [seen, setSeen] = React.useState<SeenAnswers>({});
  const [query, setQuery] = React.useState("");
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<FormSummary | null>(null);
  const [dragged, setDragged] = React.useState<FormSummary | null>(null);

  React.useEffect(() => {
    setForms(initial);
    setSeen(meetForms(initial));
  }, [initial]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  const q = query.trim().toLowerCase();
  const found = q ? forms.filter((f) => f.title.toLowerCase().includes(q)) : forms;
  const line = found.filter((f) => f.status === "published");
  const table = found.filter((f) => f.status === "draft");
  const drawer = found.filter((f) => f.status === "archived");

  const published = forms.filter((f) => f.status === "published");
  const newAnswers = published.reduce(
    (sum, f) => sum + countNew(seen, f.id, f.responseCount),
    0,
  );

  const move = async (form: FormSummary, to: Status) => {
    if (form.status === to) return;
    const put = (status: Status) =>
      setForms((all) => all.map((f) => (f.id === form.id ? { ...f, status } : f)));
    const [url, init, done] = moveRequest(form, to);
    put(to);
    try {
      const res = await fetch(url, init);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to move the form");
      toast.success(done);
      router.refresh();
    } catch (err: unknown) {
      put(form.status);
      toast.error(err instanceof Error ? err.message : "Failed to move the form");
    }
  };

  const sheet = (form: FormSummary) => ({
    form,
    menu: (
      <SheetMenu form={form} onMove={(to) => move(form, to)} onDelete={() => setDeleteTarget(form)} />
    ),
  });

  const heading =
    forms.length === 0
      ? "No forms yet"
      : published.length === 0
        ? "Nothing on the line yet"
        : `${NUMBERS[published.length] ?? published.length} ${published.length === 1 ? "form" : "forms"} on the line`;

  return (
    <DndContext
      id="print-shop"
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={(e) => setDragged(forms.find((f) => f.id === e.active.id) ?? null)}
      onDragCancel={() => setDragged(null)}
      onDragEnd={({ over }) => {
        if (dragged && over) void move(dragged, over.id as Status);
        setDragged(null);
      }}
    >
      <Shop className="flex min-h-dvh flex-col overflow-x-clip bg-(--shop-table)">
        <Place status="published" dragged={dragged} className="wall-boards flex-1 border-b-3 border-[#c9a363] pb-6">
          <header className="flex items-center gap-3 px-5 py-4 max-[22rem]:gap-2 max-[22rem]:px-3 sm:px-8">
            <Link
              href="/dashboard"
              aria-label="FormForge, your forms"
              className="mr-auto rounded-field focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-text"
            >
              <LogoMark />
            </Link>
            <Link
              href="/dashboard/forms/new"
              prefetch={false}
              className={buttonClass({ variant: "primary" })}
            >
              <Plus />
              New form
            </Link>
            <AccountMenu />
          </header>

          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 px-5 pt-5 pb-8 sm:px-8 sm:pt-8">
            <div className="min-w-0">
              <h1 className="display text-4xl sm:text-5xl">{heading}</h1>
              <p className="mt-2 text-muted">
                {forms.length === 0
                  ? "Set your first one and hang it on the line."
                  : newAnswers > 0
                    ? `${plural(newAnswers, "new answer")} since you last looked.`
                    : published.length > 0
                      ? "Pick a sheet to open it."
                      : "Print a sheet from the table and it hangs here."}
              </p>
            </div>
            {forms.length > 0 && (
              <SearchInput
                icon={<Search />}
                className="w-full sm:w-64 [&_input]:bg-(--shop-drawer)!"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search forms"
                aria-label="Search forms"
              />
            )}
          </div>

          {q && found.length === 0 && (
            <p className="px-5 pb-6 text-muted sm:px-8">No forms match your search</p>
          )}
          {line.length > 0 ? (
            <ul className="rope" aria-label="Published forms">
              {line.map((form) => {
                const fresh = countNew(seen, form.id, form.responseCount);
                return (
                  <SheetItem key={form.id} form={form} hidden={dragged?.id === form.id}>
                    <span className="peg top-(--y)" aria-hidden />
                    <div className="hanging relative mx-auto w-[calc(100%-1.25rem)] max-w-52 2xl:max-w-64">
                      <SmallSheet
                        {...sheet(form)}
                        className="h-60 md:h-66 2xl:h-82"
                        note={
                          form.responseCount === 0
                            ? "No answers yet"
                            : plural(form.responseCount, "answer")
                        }
                      />
                      {fresh > 0 && (
                        <span className="pointer-events-none absolute -right-2 bottom-4 z-2 rounded-full bg-seal px-2.5 py-1 text-xs font-semibold text-white">
                          {fresh} new
                        </span>
                      )}
                    </div>
                  </SheetItem>
                );
              })}
            </ul>
          ) : (
            !q && (
              <div className="rope" aria-hidden>
                <span className="col-span-full" />
              </div>
            )
          )}
        </Place>

        {forms.length > 0 && (
          <div className="grid grid-cols-1 gap-8 px-5 pt-5 pb-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,30rem)]">
            <Place status="draft" dragged={dragged} className="min-w-0 rounded-box">
              <h2 className="mb-5 text-sm text-muted">On the table, not printed yet</h2>
              {table.length > 0 ? (
                <ul className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-3" aria-label="Drafts">
                  {table.map((form) => (
                    <SheetItem key={form.id} form={form} hidden={dragged?.id === form.id}>
                      <div className="hanging origin-center!">
                        <SmallSheet
                          {...sheet(form)}
                          className="h-44"
                          questions={2}
                          note={`Draft, ${plural(form.questionCount, "question")}`}
                        />
                      </div>
                    </SheetItem>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">
                  {q ? "No drafts match." : "The table is clear."}
                </p>
              )}
            </Place>

            <Place status="archived" dragged={dragged} className="self-start rounded-lg">
              <ArchiveDrawer
                open={drawerOpen || (q !== "" && drawer.length > 0)}
                onToggle={() => setDrawerOpen((o) => !o)}
                count={forms.filter((f) => f.status === "archived").length}
              >
                {drawer.map((form) => (
                  <SheetItem key={form.id} form={form} hidden={dragged?.id === form.id}>
                    <SmallSheet
                      {...sheet(form)}
                      questions={0}
                      note={plural(form.responseCount, "answer")}
                    />
                  </SheetItem>
                ))}
              </ArchiveDrawer>
            </Place>
          </div>
        )}
      </Shop>

      <DragOverlay dropAnimation={null}>
        {dragged && (
          <div className="mx-auto w-48 max-w-full rotate-2 cursor-grabbing">
            <SmallSheet form={dragged} note="Drop it on the line, the table or the drawer" questions={1} />
          </div>
        )}
      </DragOverlay>

      <DeleteFormModal
        form={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={(id) => {
          setForms((all) => all.filter((f) => f.id !== id));
          setDeleteTarget(null);
          router.refresh();
        }}
      />
    </DndContext>
  );
}

/** Somewhere a sheet can be dropped. It lights up while one is held over it. */
function Place({
  status,
  dragged,
  className,
  children,
}: {
  status: Status;
  dragged: FormSummary | null;
  className?: string;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef}
      className={cn(
        className,
        isOver &&
          dragged?.status !== status &&
          "outline-2 -outline-offset-2 outline-brass",
      )}
    >
      {children}
    </section>
  );
}

function SheetItem({
  form,
  hidden,
  children,
}: {
  form: FormSummary;
  hidden: boolean;
  children: React.ReactNode;
}) {
  const { setNodeRef, listeners } = useDraggable({ id: form.id });
  return (
    <li
      ref={setNodeRef}
      {...listeners}
      className={cn("min-w-0 select-none", hidden && "opacity-30")}
    >
      {children}
    </li>
  );
}

function SheetMenu({
  form,
  onMove,
  onDelete,
}: {
  form: FormSummary;
  onMove: (to: Status) => void;
  onDelete: () => void;
}) {
  const router = useRouter();
  const go = (view: string) => router.push(`/dashboard/forms/${form.id}/${view}`);
  return (
    <Dropdown
      label={`Actions for ${form.title}`}
      place="bottom-end"
      className="min-w-48!"
      buttonClassName={buttonClass({ variant: "ghost", size: "xs", icon: true })}
      button={<MoreVertical />}
    >
      <MenuItem icon={Inbox} onClick={() => go("responses")}>
        Answers
      </MenuItem>
      <MenuItem icon={BarChart3} onClick={() => go("analytics")}>
        Numbers
      </MenuItem>
      <MenuDivider />
      {form.status === "published" && (
        <MenuItem icon={Undo2} onClick={() => onMove("draft")}>
          Unpublish
        </MenuItem>
      )}
      {form.status === "draft" && (
        <MenuItem icon={Printer} onClick={() => onMove("published")}>
          Publish
        </MenuItem>
      )}
      {form.status === "archived" ? (
        <MenuItem icon={ArchiveRestore} onClick={() => onMove("draft")}>
          Restore to draft
        </MenuItem>
      ) : (
        <MenuItem icon={Archive} onClick={() => onMove("archived")}>
          Archive
        </MenuItem>
      )}
      <MenuDivider />
      <MenuItem icon={Trash2} danger onClick={onDelete}>
        Delete
      </MenuItem>
    </Dropdown>
  );
}

function ArchiveDrawer({
  open,
  onToggle,
  count,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  count: number;
  children: React.ReactNode;
}) {
  const id = React.useId();
  return (
    <div className="rounded-lg border-2 border-[#c9a363] bg-(--shop-drawer)">
      <div
        id={id}
        inert={!open}
        className="grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="max-h-96 overflow-y-auto bg-(--shop-table) p-4">
            {count === 0 ? (
              <p className="text-sm text-muted">
                Empty. Drag a sheet here, or choose Archive in its menu.
              </p>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Archived forms">
                {children}
              </ul>
            )}
          </div>
        </div>
      </div>
      <Button
        variant="ghost"
        className="h-auto! w-full flex-col items-stretch! gap-1! rounded-md! p-5! text-left whitespace-normal!"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
      >
        <span className="display text-xl">Archive drawer</span>
        <span className="font-normal text-muted">
          {count === 0 ? "Nothing put away" : `${plural(count, "form")} put away`}
        </span>
        <span
          className="mt-3 h-3 w-24 self-center rounded-full bg-linear-to-b from-[#ecd19c] to-[#b98f4d] shadow-md"
          aria-hidden
        />
      </Button>
    </div>
  );
}
