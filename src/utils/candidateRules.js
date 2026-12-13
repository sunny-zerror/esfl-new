// Rules for the careers candidate fields, shared by the forms and the API routes.
// They match what OfficeNet accepts, so a form that passes them isn't rejected upstream.

// OfficeNet takes letters only in names; spaces, dots, apostrophes and hyphens are fine
export const NAME = /^[A-Za-z][A-Za-z .'-]*$/;

// OfficeNet's limit for place of birth and both emails
export const MAX_TEXT = 50;

// Anyone younger would count as child labour
export const MIN_AGE = 18;

// Latest date of birth (YYYY-MM-DD) for someone who turns MIN_AGE today or earlier
export function latestBirthDate(today = new Date()) {
  const date = new Date(today.getFullYear() - MIN_AGE, today.getMonth(), today.getDate());
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
