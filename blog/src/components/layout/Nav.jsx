import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

const pages = [
  ["/", "writings"],
  ["/hackathons", "hackathons"],
  ["/resources", "resources"],
];

export function Nav({ className }) {
  // a post counts as being in "writings"
  const reading = useLocation().pathname.startsWith("/blogs/");
  return (
    <nav aria-label="pages" className={cn("flex items-center gap-4", className)}>
      {pages.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            cn("label link-draw pb-0.5 transition-colors", isActive || (reading && to === "/") ? "text-accent" : "text-muted hover:text-ink")
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
