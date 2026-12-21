import * as React from "react"
import { cn } from "cn"

interface TextareaProps extends React.ComponentProps<"textarea"> {
  showCount?: boolean;
  wrapperClassName?: string;
  autoHeight?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, showCount, maxLength, value, defaultValue, onChange, wrapperClassName, autoHeight = true, ...props }, ref) => {
    const isControlled = value !== undefined;
    const [localLen, setLocalLen] = React.useState(() =>
      defaultValue !== undefined ? String(defaultValue).length : 0
    );

    const length = isControlled ? String(value).length : localLen;

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      if (!isControlled) setLocalLen(e.target.value.length);
      onChange?.(e);
    };

    const textarea = (
      <textarea
        ref={ref}
        data-slot="textarea"
        className={cn(
          "flex min-h-16 w-full resize-none rounded-lg border border-stroke-neutral-muted bg-bg-layer-default px-3 py-3 text-base transition-colors outline-none placeholder:text-fg-neutral-tertiary focus:border-stroke-brand-weak focus:ring-[4px] focus:ring-bg-brand-weak disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-bg-neutral-muted aria-invalid:border-stroke-critical aria-invalid:focus:border-stroke-critical md:text-sm",
          autoHeight && "field-sizing-content",
          className
        )}
        maxLength={maxLength}
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        {...props}
      />
    );

    if (!showCount) return textarea;

    return (
      <div className={cn("w-full", wrapperClassName)}>
        {textarea}
        <p className={cn(
          "type-caption text-right mt-2 shrink-0",
          maxLength !== undefined && length >= maxLength
            ? "text-fg-warning-contrast"
            : "text-fg-neutral-tertiary",
        )}>
          {length}{maxLength !== undefined ? `/${maxLength}` : ""}
        </p>
      </div>
    );
  }
);

Textarea.displayName = "Textarea";

export { Textarea }
