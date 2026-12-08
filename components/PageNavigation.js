"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function PageNavigation() {
  const pathname = usePathname();
  const router = useRouter();

  const currentPath = useRef(pathname);
  const previousPath = useRef(null);

  useEffect(() => {
    if (pathname !== currentPath.current) {
      previousPath.current = currentPath.current;
      currentPath.current = pathname;
    }
  }, [pathname]);

  if (pathname === "/" || pathname === "/home") {
    return null;
  }

  function handleBack() {
    router.push(previousPath.current || "/home");
  }

  return (
    <nav className="page-navigation">
      <button
        type="button"
        className="page-nav-back"
        onClick={handleBack}
      >
        ← Back
      </button>

      <button
        type="button"
        className="page-nav-home"
        onClick={() => router.push("/home")}
      >
        Home
      </button>
    </nav>
  );
}