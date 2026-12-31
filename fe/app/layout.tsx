import { Suspense } from "react";
import { LoadingScreen } from "../features/loading/LoadingScreen";
import "./style.css";
export const metadata = { title: "Haven | Hostel management" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* A single boundary keeps the current page visible during client navigation. */}
        <Suspense fallback={<LoadingScreen />}>{children}</Suspense>
      </body>
    </html>
  );
}
