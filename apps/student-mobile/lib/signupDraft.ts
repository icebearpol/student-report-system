let draft: { email: string; password: string } | null = null;

export function setSignupDraft(email: string, password: string) {
  draft = { email, password };
}

export function getSignupDraft() {
  return draft;
}

export function clearSignupDraft() {
  draft = null;
}