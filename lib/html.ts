export const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8217;/g, "’")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/[\u200B-\u200D\uFEFF]/g, "");

export const toLines = (html: string) =>
  decode(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, "")
  )
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

export type Block = { title: string; lines: string[] };

// Splits Elementor HTML into "heading + the text after it" blocks
export function splitHeadingBlocks(html: string): Record<string, Block> {
  const blocks: Record<string, Block> = {};
  const re = /<h([1-6])[^>]*>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[1-6][^>]*>|$)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const title = toLines(m[2]).join(" ");
    const key = title.toLowerCase().replace(/:$/, "").trim();
    if (key && !blocks[key]) blocks[key] = { title, lines: toLines(m[3]) };
  }
  return blocks;
}