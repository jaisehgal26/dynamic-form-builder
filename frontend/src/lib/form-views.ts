/** The parts of a form, and the last piece of each one's address. */
export const VIEWS = {
  set: "builder",
  rules: "rules",
  answers: "responses",
  numbers: "analytics",
  settings: "settings",
} as const;

export type View = keyof typeof VIEWS;

/** The part an address shows, if it is one. */
export function findView(slug: string | undefined): View | undefined {
  return (Object.keys(VIEWS) as View[]).find((view) => VIEWS[view] === slug);
}
