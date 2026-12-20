// Export the complete drawing at its native scale, independent of pan and zoom.
export function downloadPlan(original: SVGSVGElement, id: string) {
  const svg = original.cloneNode(true) as SVGSVGElement;
  const nodes = svg.querySelectorAll<SVGElement>("*");
  original.querySelectorAll("*").forEach((el, i) => {
    const style = getComputedStyle(el);
    for (const key of [
      "fill",
      "fill-rule",
      "stroke",
      "stroke-width",
      "stroke-dasharray",
      "stroke-linecap",
      "stroke-linejoin",
      "font-size",
      "font-weight",
      "font-family",
      "opacity",
      "text-anchor",
      "paint-order",
    ]) {
      const value = style
        .getPropertyValue(key)
        .replace(/url\("[^"]*#([^"]+)"\)/g, "url(#$1)");
      nodes[i].style.setProperty(key, value);
    }
    nodes[i].removeAttribute("tabindex");
    nodes[i].removeAttribute("role");
  });
  svg.querySelector("[data-paper]")?.removeAttribute("transform");
  svg.setAttribute("width", "1600");
  svg.setAttribute(
    "height",
    String(
      Math.round(
        (1600 * svg.viewBox.baseVal.height) / svg.viewBox.baseVal.width,
      ),
    ),
  );
  svg.style.background = "#faf7ed";
  const file = new Blob([new XMLSerializer().serializeToString(svg)], {
    type: "image/svg+xml;charset=utf-8",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = `ARVESSA-${id}.svg`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
