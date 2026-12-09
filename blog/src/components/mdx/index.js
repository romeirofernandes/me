import { Figure, Gallery, Video } from "./Figure";
import { Aside, Display, Hint, Tldr } from "./Callouts";
import { Feature, Features } from "./Features";
import { Anchor, Table } from "./Elements";

/** Everything a post can use without importing it. */
export const mdxComponents = {
  a: Anchor,
  img: Figure,
  table: Table,
  Figure,
  Gallery,
  Video,
  Tldr,
  Aside,
  Hint,
  Display,
  Features,
  Feature,
};
