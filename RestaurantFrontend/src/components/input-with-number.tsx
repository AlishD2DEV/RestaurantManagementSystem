// src/components/common/number-input.tsx
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Props = Omit<
  React.ComponentProps<typeof Input>,
  "value" | "onChange" | "type" | "min" | "max" | "step"
> & {
  value: number | undefined;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
};

const NumberInput = ({
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  disabled,
  className,
  ...props
}: Props) => {
  const isEmpty = value === undefined || Number.isNaN(value);
  const current = isEmpty ? 0 : value;

  const clamp = (n: number) =>
    Math.min(max, Math.max(min, parseFloat(n.toFixed(10))));

  return (
    <div
      className={cn(
        "flex h-9 w-full items-center rounded-md border border-input bg-transparent shadow-xs transition-[color,box-shadow] dark:bg-input/30",
        "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
        "has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-destructive/20",
        disabled && "pointer-events-none opacity-50",
        className,
      )}
    >
      <Input
        {...props}
        type="number"
        step="any"
        min={min}
        max={max}
        disabled={disabled}
        value={isEmpty ? "" : value}
        onChange={(e) => onChange(e.target.valueAsNumber)}
        className="h-full flex-1 border-0 bg-transparent px-3 shadow-none focus-visible:ring-0 dark:bg-transparent [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-full w-9 shrink-0 rounded-none"
        disabled={disabled || current <= min}
        onClick={() => onChange(clamp(current - step))}
        aria-label="Decrease"
      >
        <Minus className="h-4 w-4" />
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-full w-9 shrink-0 rounded-l-none rounded-r-md"
        disabled={disabled || current >= max}
        onClick={() => onChange(clamp(current + step))}
        aria-label="Increase"
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
};

export default NumberInput;
