import { Quote, Tags, Banknote, Percent, CalendarDays, Mail, Link2, Gauge } from "lucide-react";
import type { TextProfile } from "@/lib/analyzer/types";

function Chips({
  icon: Icon,
  title,
  items,
}: {
  icon: typeof Tags;
  title: string;
  items: string[];
}) {
  if (!items.length) return null;
  return (
    <div>
      <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="size-3.5" /> {title}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {items.map((v) => (
          <span
            key={v}
            className="num max-w-full truncate rounded-md border border-border bg-surface-strong px-2 py-1 text-xs"
          >
            {v}
          </span>
        ))}
      </div>
    </div>
  );
}

export function TextReport({ text }: { text: TextProfile }) {
  const max = text.keywords[0]?.count ?? 1;
  const tone =
    text.sentiment.score > 0.15
      ? { label: "Positive", cls: "text-success" }
      : text.sentiment.score < -0.15
        ? { label: "Cautious", cls: "text-warning" }
        : { label: "Neutral", cls: "text-muted-foreground" };

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="panel p-5 lg:col-span-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Quote className="size-4 text-primary" /> Extractive summary
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The most information-dense sentences, ranked by keyword weight and kept in original order.
        </p>
        <ol className="mt-4 space-y-3">
          {text.highlights.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="num mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs text-secondary-foreground">
                {i + 1}
              </span>
              <p className="text-sm leading-relaxed">{s}</p>
            </li>
          ))}
          {!text.highlights.length && (
            <li className="text-sm text-muted-foreground">Not enough prose to summarise.</li>
          )}
        </ol>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
          <div>
            <p className="num text-lg font-semibold">{text.words.toLocaleString()}</p>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Words</p>
          </div>
          <div>
            <p className="num text-lg font-semibold">{text.readingMinutes} min</p>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Read time</p>
          </div>
          <div>
            <p className={`flex items-center gap-1 text-lg font-semibold ${tone.cls}`}>
              <Gauge className="size-4" /> {tone.label}
            </p>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Tone</p>
          </div>
        </div>
      </div>

      <div className="space-y-4 lg:col-span-2">
        <div className="panel p-5">
          <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <Tags className="size-3.5" /> Dominant themes
          </p>
          <ul className="mt-3 space-y-2">
            {text.keywords.slice(0, 10).map((k) => (
              <li key={k.label} className="flex items-center gap-3">
                <span className="w-28 shrink-0 truncate text-sm capitalize">{k.label}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${(k.count / max) * 100}%` }}
                  />
                </span>
                <span className="num w-8 text-right text-xs text-muted-foreground">{k.count}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel space-y-4 p-5">
          <Chips icon={Banknote} title="Amounts" items={text.entities.amounts} />
          <Chips icon={Percent} title="Percentages" items={text.entities.percentages} />
          <Chips icon={CalendarDays} title="Dates" items={text.entities.dates} />
          <Chips icon={Mail} title="Emails" items={text.entities.emails} />
          <Chips icon={Link2} title="Links" items={text.entities.urls} />
        </div>
      </div>
    </div>
  );
}