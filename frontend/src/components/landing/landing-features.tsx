"use client";

import * as React from "react";
import { FEATURES } from "@/components/landing/demo/feature-demos";

/** Each feature is shown working, not in a picture. */
export function LandingFeatures() {
  const [active, setActive] = React.useState(0);
  const { title, description, Demo } = FEATURES[active];

  return (
    <section id="features" className="scroll-mt-6 border-b border-line bg-surface py-20 sm:py-28">
      <div className="wrap">
        <h2 className="display max-w-3xl text-4xl sm:text-6xl">
          More than ink on paper
        </h2>
        <p className="mt-4 max-w-xl text-pretty text-muted">
          Pick one and try it. These are the same parts your visitors and you
          will use.
        </p>

        <fieldset className="chips mt-8 flex-wrap">
          <legend className="sr-only">Features</legend>
          {FEATURES.map((item, index) => (
            <label key={item.name}>
              <input
                type="radio"
                name="feature"
                checked={index === active}
                onChange={() => setActive(index)}
              />
              {item.name}
            </label>
          ))}
        </fieldset>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <div className="max-lg:min-h-28" aria-live="polite">
            <h3 className="display text-3xl">{title}</h3>
            <p className="mt-3 text-pretty text-muted">{description}</p>
          </div>
          <div className="h-[32rem] rounded-card border-8 border-(--shop-case) bg-page">
            <Demo />
          </div>
        </div>
      </div>
    </section>
  );
}
