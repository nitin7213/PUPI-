"use client";

import { useEffect, useState } from "react";
import { colourOf, type StripChoice } from "@/lib/pack";
import { getSprites } from "./sprites";

/** The glossy pre-rendered image of a patch design (one of its angles), or null until it's ready. */
export function useSprite(design: StripChoice, angle = 0) {
  const [url, setUrl] = useState<string | null>(null);
  const c = colourOf(design);
  useEffect(() => {
    let live = true;
    getSprites(design.shape, c.patch, c.theme.bubblegum, c.glass)
      .then((urls) => live && setUrl(urls[angle % urls.length]))
      .catch(() => live && setUrl(null));
    return () => {
      live = false;
    };
  }, [design.shape, c.patch, c.theme.bubblegum, c.glass, angle]);
  return url;
}
