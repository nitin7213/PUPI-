/**
 * Homepage copy that the business should own. Items with `draft: true` show a
 * "to confirm" marker until launch.
 */
export const faqs: { q: string; a: string; draft?: boolean }[] = [
  {
    q: "Why does PUPI exist?",
    a: "Most of us have tried to hide a pimple: under concealer, behind our hair, or by skipping plans. PUPI flips that. Instead of hiding a spot, cover it with a cute little pupi in the shape and colour you picked. Each one is an ultra-thin hydrocolloid patch: it sits over the spot, absorbs fluid from it, and turns cloudy where it has, so you can see when it's time for a fresh one. We're building PUPI into a brand you'll know on sight: the little cloud, the case with the mirror, and your own colours. Wear with confidence. Wear pupi.",
    draft: true,
  },
  {
    q: "What is a hydrocolloid patch?",
    a: "Hydrocolloid is a gel-forming material that was first used in wound dressings. A patch made from it sits over a spot, absorbs fluid from the surface, and keeps the area covered so you're less likely to touch or pick at it.",
  },
  {
    q: "How do I use it?",
    a: "Clean and dry the area first: a patch won't stick well over skincare. Peel a patch from the sheet, press it over the spot, and leave it in place. Peel it off gently when you're done.",
  },
  {
    q: "How long should I wear it?",
    a: "Wear time for the final PUPI patch goes here, taken from the manufacturer's instructions for use.",
    draft: true,
  },
  {
    q: "Can I reuse it?",
    a: "No. Each patch is single use. Once you peel one off, throw it away and use a fresh patch.",
  },
  {
    q: "What makes PUPI different?",
    a: "The indicator. A PUPI patch turns cloudy where it has absorbed fluid, so you can see when to change it. The cloudy spot shows absorption. It doesn't mean a spot has healed.",
    draft: true,
  },
];
