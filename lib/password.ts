/** Password rules for shopper accounts. Used by the form (live checklist) and the server. */
export const PASSWORD_RULES: { label: string; test: (pw: string) => boolean }[] = [
  { label: "At least 8 characters", test: (pw) => pw.length >= 8 },
  { label: "A capital letter (A–Z)", test: (pw) => /[A-Z]/.test(pw) },
  { label: "A small letter (a–z)", test: (pw) => /[a-z]/.test(pw) },
  { label: "A number (0–9)", test: (pw) => /[0-9]/.test(pw) },
  { label: "A special character, like ! @ # $ %", test: (pw) => /[^A-Za-z0-9\s]/.test(pw) },
];

export const passwordOk = (pw: string) => pw.length <= 200 && PASSWORD_RULES.every((r) => r.test(pw));
