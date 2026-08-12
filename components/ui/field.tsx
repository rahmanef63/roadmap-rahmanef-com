// One labelled input, shared by the auth form and every admin form. Lifted out
// of app/login/login-client.tsx once it had a second caller — the label, the
// `.field` look and the aria wiring can't drift between forms if there is only
// one of them. Not a client component on purpose: it has no state, so it renders
// in whichever context imports it.
type FieldProps = {
  id: string;
  label: string;
  /** Rendered under the input and wired into `aria-describedby`. */
  hint?: string;
  invalid?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>;

export function Field({ id, label, hint, invalid, ...props }: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  // aria-describedby is additive: a caller pointing at its own error message
  // (the login form does) must not knock out our hint, and vice versa.
  const describedBy = [hintId, props["aria-describedby"]].filter(Boolean).join(" ");
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <input
        id={id}
        className="field"
        aria-invalid={invalid || undefined}
        {...props}
        aria-describedby={describedBy || undefined}
      />
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
