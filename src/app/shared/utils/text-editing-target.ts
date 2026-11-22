const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number']);

/** Only genuine text editors bypass game shortcuts and page-wide selection suppression. */
export function isTextEditingTarget(event: Event): boolean {
  const target = event.composedPath().find((entry) => entry instanceof Element) ?? event.target;
  if (!(target instanceof Element)) return false;
  const input = target.closest('input, textarea');
  if (input instanceof HTMLTextAreaElement) return !input.disabled;
  if (input instanceof HTMLInputElement) return !input.disabled && TEXT_INPUT_TYPES.has(input.type);
  const editable = target.closest('[contenteditable]');
  return !!editable && ['', 'true', 'plaintext-only'].includes(
    editable.getAttribute('contenteditable')?.toLowerCase() ?? 'false');
}