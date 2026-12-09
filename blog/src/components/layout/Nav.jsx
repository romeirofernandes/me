import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

const pages = [
  ["/", "writings"],
  ["/hackathons", "hackathons"],
  ["/resources", "resources"],
];

export function Nav({ className }) {
  return (
    <nav aria-label="pages" className={cn("flex items-center gap-4", className)}>
      {pages.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            cn("label link-draw pb-0.5 transition-colors", isActive ? "text-accent" : "text-muted hover:text-ink")
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
