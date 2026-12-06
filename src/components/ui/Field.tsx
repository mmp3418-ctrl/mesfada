import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'

interface FieldShellProps {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  children: ReactNode
}

export function FieldShell({
  label,
  htmlFor,
  error,
  hint,
  children,
}: FieldShellProps) {
  return (
    <label className="block space-y-1.5" htmlFor={htmlFor}>
      <span className="text-sm font-semibold text-charcoal">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-muted">{hint}</span> : null}
      {error ? (
        <span className="block text-xs font-medium text-danger" role="alert">
          {error}
        </span>
      ) : null}
    </label>
  )
}

const controlClass =
  'w-full rounded-md border border-border-subtle bg-surface-elevated px-3 py-2.5 text-sm leading-snug text-charcoal transition duration-200 placeholder:text-muted hover:border-silver focus:border-brand focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
  hint?: string
}

export function TextField({
  label,
  error,
  hint,
  id,
  className = '',
  ...props
}: InputProps) {
  const fieldId = id || props.name || label
  return (
    <FieldShell label={label} htmlFor={fieldId} error={error} hint={hint}>
      <input id={fieldId} className={`${controlClass} ${className}`} {...props} />
    </FieldShell>
  )
}

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string
  error?: string
  hint?: string
}

export function TextAreaField({
  label,
  error,
  hint,
  id,
  className = '',
  ...props
}: TextAreaProps) {
  const fieldId = id || props.name || label
  return (
    <FieldShell label={label} htmlFor={fieldId} error={error} hint={hint}>
      <textarea
        id={fieldId}
        className={`${controlClass} min-h-24 resize-y ${className}`}
        {...props}
      />
    </FieldShell>
  )
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  error?: string
  options: Array<{ value: string; label: string }>
}

export function SelectField({
  label,
  error,
  options,
  id,
  className = '',
  ...props
}: SelectFieldProps) {
  const fieldId = id || props.name || label
  return (
    <FieldShell label={label} htmlFor={fieldId} error={error}>
      <select id={fieldId} className={`${controlClass} ${className}`} {...props}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FieldShell>
  )
}

interface ToggleFieldProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}

export function ToggleField({
  label,
  checked,
  onChange,
  disabled,
}: ToggleFieldProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-md border border-border-subtle bg-surface-muted/60 px-3 py-2.5">
      <span className="text-sm font-semibold text-charcoal">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50 ${
          checked ? 'bg-brand' : 'bg-silver'
        }`}
      >
        <span
          className={`absolute top-0.5 size-5 rounded-full bg-canvas shadow transition duration-200 ${
            checked ? 'inset-inline-start-5' : 'inset-inline-start-0.5'
          }`}
        />
      </button>
    </label>
  )
}
