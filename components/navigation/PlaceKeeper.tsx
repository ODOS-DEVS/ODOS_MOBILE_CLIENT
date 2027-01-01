import { notePlace } from "@/utils/authNavigation";
import { useGlobalSearchParams, useSegments, type Href } from "expo-router";
import { useEffect } from "react";

/** Remembers the page someone is on, so logging in can bring them back to it. */
export function PlaceKeeper() {
  const segments = useSegments() as string[];
  const params = useGlobalSearchParams();
  const pathname = `/${segments.join("/")}`;
  const given = JSON.stringify(params);

  useEffect(() => {
    const inAuth = pathname.includes("(auth)") || segments.length < 2;
    notePlace({ pathname, params: JSON.parse(given) } as Href, inAuth);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `pathname` is `segments` as text
  }, [given, pathname]);

  return null;
}
