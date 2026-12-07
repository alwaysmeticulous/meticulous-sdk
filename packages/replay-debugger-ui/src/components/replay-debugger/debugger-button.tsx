import type { ComponentProps, FunctionComponent } from "react";
import { cx } from "../../utils/cx";

type DebuggerButtonProps = Omit<ComponentProps<"button">, "type"> & {
  variant?: "primary" | "neutral" | "ghost";
};

export const DebuggerButton: FunctionComponent<DebuggerButtonProps> = ({
  variant = "neutral",
  className,
  ...props
}) => (
  <button
    {...props}
    type="button"
    className={cx(
      "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-sm border motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-40",
      variant === "ghost"
        ? "size-8 border-transparent text-zinc-350 enabled:hover:bg-base-hover enabled:hover:text-zinc-50"
        : "min-h-8 px-2 py-1 text-[13px] min-[375px]:px-2.5 sm:px-3",
      variant === "primary" &&
        "border-indigo-500 bg-indigo-600 text-indigo-50 enabled:hover:bg-indigo-700 enabled:active:bg-indigo-800",
      variant === "neutral" &&
        "border-zinc-a32 bg-zinc-a12 text-zinc-300 enabled:hover:bg-zinc-a24 enabled:active:bg-zinc-a32",
      className,
    )}
  />
);
