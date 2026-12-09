import { Link } from "react-router-dom";

export function Anchor({ href = "", children, ...props }) {
  if (href.startsWith("/") && !href.startsWith("//")) return <Link to={href} {...props}>{children}</Link>;
  if (href.startsWith("#")) return <a href={href} {...props}>{children}</a>;
  return (
    <a href={href} target="_blank" rel="noreferrer" {...props}>
      {children}
    </a>
  );
}

export function Table(props) {
  return (
    <div className="overflow-x-auto">
      <table {...props} />
    </div>
  );
}
