/** Controlled-form submit helpers for the public contact + guestbook forms.
 *
 *  Why this exists: the old handlers read `e.currentTarget` / called
 *  `form.reset()` after an `await`. React nulls `currentTarget` once the
 *  event finishes dispatching, so a successful send threw
 *  "Cannot read properties of null (reading 'reset')" and the catch block
 *  replaced the success message with that error. These helpers never touch
 *  the DOM event: callers keep field values in React state, pass a plain
 *  snapshot in, and apply the returned (possibly cleared) values.
 */
export type FormSubmitState =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'ok'; text: string }
  | { kind: 'error'; text: string };

export interface SubmitResult<V> {
  state: FormSubmitState;
  /** Values to put back into state: cleared on success, untouched on error. */
  values: V;
}

type Poster = <T>(path: string, init: RequestInit) => Promise<T>;

const post = (payload: Record<string, string>): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(payload),
});

export interface ContactValues {
  name: string; email: string; subject: string; message: string; website: string;
}
export const EMPTY_CONTACT: ContactValues = { name: '', email: '', subject: '', message: '', website: '' };

export async function submitContact(
  values: ContactValues,
  apiFetch: Poster,
): Promise<SubmitResult<ContactValues>> {
  try {
    const r = await apiFetch<{ message?: string }>('/api/contact', post({ ...values }));
    return {
      state: { kind: 'ok', text: r.message || 'Message sent — thanks! I will get back to you soon.' },
      values: { ...EMPTY_CONTACT },
    };
  } catch (err) {
    return {
      state: { kind: 'error', text: err instanceof Error ? err.message : 'Could not send. Please email me directly.' },
      values,
    };
  }
}

export interface GuestbookValues { name: string; message: string; website: string }
export const EMPTY_GUESTBOOK: GuestbookValues = { name: '', message: '', website: '' };

export async function submitGuestbook(
  values: GuestbookValues,
  apiFetch: Poster,
): Promise<SubmitResult<GuestbookValues>> {
  try {
    const r = await apiFetch<{ message?: string }>('/api/guestbook', post({ ...values }));
    return {
      state: {
        kind: 'ok',
        text: r.message || 'Thanks for signing! Your note is pending approval and will appear here once approved.',
      },
      values: { ...EMPTY_GUESTBOOK },
    };
  } catch (err) {
    return {
      state: { kind: 'error', text: err instanceof Error ? err.message : 'Could not sign the guestbook. Please try again.' },
      values,
    };
  }
}
