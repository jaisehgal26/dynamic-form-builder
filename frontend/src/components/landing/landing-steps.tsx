const steps = [
  {
    title: "Set it",
    description:
      "Take pieces from the type case and lay your questions on the sheet. Add checks, pages and rules that follow the answers.",
  },
  {
    title: "Print it",
    description:
      "Hold the press and the form is live. Share its link, or put it on your own website.",
  },
  {
    title: "Read it",
    description:
      "Turn over the filled-in sheets one by one, see where people stop, and change the question that loses them.",
  },
];

export function LandingSteps() {
  return (
    <section id="how-it-works" className="wrap scroll-mt-6 py-20 sm:py-28">
      <h2 className="display text-4xl sm:text-6xl">Three steps in the shop</h2>
      <ol className="mt-10 grid gap-x-12 gap-y-10 border-t border-edge pt-8 md:grid-cols-3">
        {steps.map((item) => (
          <li key={item.title}>
            <h3 className="display text-3xl text-primary-text">{item.title}</h3>
            <p className="mt-3 text-pretty text-muted">{item.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
