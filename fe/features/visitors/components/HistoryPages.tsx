import { NavigationLink as Link } from "../../loading/NavigationLink";
import type { Register } from "../types";
export function HistoryPages({ data: { page, pages } }: { data: Register }) {
  if (pages <= 1) return null;
  const url = (n: number) => "/visitors?view=history&page=" + n + "#history";
  return (
    <div className="row" role="navigation" aria-label="Visit history pages">
      {page > 1 && <Link href={url(page - 1)}>Newer visits</Link>}
      <span>
        Page {page} of {pages}
      </span>
      {page < pages && <Link href={url(page + 1)}>Older visits</Link>}
    </div>
  );
}
