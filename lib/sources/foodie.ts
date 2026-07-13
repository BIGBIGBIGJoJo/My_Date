import { load } from "cheerio";
import { absoluteUrl, cleanText, compactSummary, inferArea, inferIndoorOutdoor, inferPriceBand, inferVibes } from "../text";
import type { FetchContext, RawDateItem, SourceAdapter } from "../types";

export const FOODIE_URL =
  "https://www.afoodieworld.com/blog/2026/05/22/best-restaurants-hong-kong/";

export const foodieAdapter: SourceAdapter = {
  name: "Foodie HK Restaurant Guide",
  url: FOODIE_URL,
  type: "restaurant",
  async fetchItems(context) {
    return parseFoodie(await context.fetchHtml(FOODIE_URL), context);
  }
};

export function parseFoodie(html: string, context: Pick<FetchContext, "fetchedAt">): RawDateItem[] {
  const $ = load(html);
  const items: RawDateItem[] = [];

  $("h3").each((_, heading) => {
    const rawTitle = cleanText($(heading).text());
    const numbered = rawTitle.match(/^\d+\.\s*(.+)$/);
    if (!numbered) {
      return;
    }

    const title = cleanText(numbered[1]);
    const blockParts: string[] = [];
    const linkCandidates: string[] = [];
    $(heading)
      .nextUntil("h3")
      .each((__, sibling) => {
        const text = cleanText($(sibling).text());
        if (text) {
          blockParts.push(text);
        }
        $(sibling)
          .find("a")
          .each((___, anchor) => {
            const href = absoluteUrl($(anchor).attr("href"), FOODIE_URL);
            if (href) {
              linkCandidates.push(href);
            }
          });
      });

    const block = cleanText(blockParts.join(" "));
    if (!block || block.length < 30) {
      return;
    }

    const why = block.match(/Why you should go:\s*(.*?)(?:What you should order:|$)/i)?.[1];
    const summary = compactSummary(why ?? block, 190);
    const combined = `${title} ${block}`;

    items.push({
      type: "restaurant",
      title,
      summary,
      dateLabel: "Weekly dining pick",
      area: inferArea(combined),
      location: inferArea(combined),
      priceBand: inferPriceBand(combined, "restaurant"),
      indoorOutdoor: inferIndoorOutdoor(combined),
      vibeTags: inferVibes(combined),
      sourceTags: [{ label: "Foodie HK", url: FOODIE_URL }],
      sourceUrl: FOODIE_URL,
      detailsUrl: linkCandidates.find((href) => !href.includes("afoodieworld.com")) ?? linkCandidates[0] ?? FOODIE_URL,
      fetchedAt: context.fetchedAt,
      quality: {
        fieldConfidence: {
          date: "unknown",
          area: "inferred",
          priceBand: "inferred",
          indoorOutdoor: "inferred",
          detailsUrl: linkCandidates.length > 0 ? "source" : "unknown"
        },
        warnings: ["Foodie guide does not provide a dated listing window."]
      },
      whyByMode: {
        balanced: "Balanced pick: a current curated restaurant with enough food story for a relaxed date conversation.",
        premium: "Premium pick: prioritized when the guide signals tasting menus, polished service, hotels, wine, or fine dining.",
        budget: "Budget pick: prioritized when the venue reads casual, local, shared-plate, or lower-friction for a weekly date."
      }
    });
  });

  return items.slice(0, 32);
}
