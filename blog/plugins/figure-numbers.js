// Numbers every <Figure> and <Video> in a post at compile time, so captions
// read "fig.003" without the author counting.
export function figureNumbers() {
  return (tree) => {
    let n = 0;
    const visit = (node) => {
      if ((node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") && ["Figure", "Video"].includes(node.name)) {
        n += 1;
        node.attributes.push({ type: "mdxJsxAttribute", name: "n", value: String(n).padStart(3, "0") });
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}
