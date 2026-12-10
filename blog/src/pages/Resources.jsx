import { RailPage, SectionList } from "@/components/layout/SideRail";
import { Paper, Section } from "@/components/layout/Paper";
import { shelves } from "@/content/resources";
import { useTitle } from "@/lib/useTitle";

const total = shelves.reduce((sum, s) => sum + s.items.length, 0);
const sections = shelves.map((s) => ({ id: s.id, text: s.name, count: s.items.length }));

export default function Resources() {
  useTitle("resources");
  return (
    <RailPage rail={<SectionList label="shelves" sections={sections} />}>
      <Paper
        crumb="resources"
        meta={[`${total} links`, `${shelves.length} shelves`]}
        title="resources."
        intro="the tabs i keep reopening while building websites - bookmark whatever you like."
      >
        {shelves.map((s) => (
          <Section key={s.id} id={s.id} title={s.name} note={`${s.items.length} links`}>
            <ul className="border-t border-line">
              {s.items.map((r) => (
                <li key={r.url} className="border-b border-line">
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group -mx-3 flex items-baseline rounded-md px-3 py-2.5 transition-colors hover:bg-accent-wash"
                  >
                    <span className="text-ink transition-colors group-hover:text-accent-ink">{r.what}</span>
                    <span className="leader" />
                    <span className="label shrink-0 text-faint transition-colors group-hover:text-accent">
                      {r.host}
                      <span className="ml-1 inline-block transition-transform duration-300 ease-(--ease-out) group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        ))}
      </Paper>
    </RailPage>
  );
}
