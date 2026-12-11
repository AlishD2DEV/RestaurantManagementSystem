import { DatePicker } from "@/components/ui/date-picker";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  resolvePreset,
  type DashboardRange,
  type RangePreset,
} from "@/pages/dashboard/range";

const PRESETS: { value: RangePreset; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "month", label: "This month" },
  { value: "custom", label: "Custom" },
];

type DateRangeControlProps = {
  range: DashboardRange;
  onChange: (range: DashboardRange) => void;
};

/** The one date control for the whole dashboard. */
export function DateRangeControl({ range, onChange }: DateRangeControlProps) {
  const handlePreset = (value: string) => {
    // Radix sends "" when the active item is clicked again; keep the range.
    if (!value) return;

    if (value === "custom") {
      onChange({ preset: "custom", from: range.from, to: range.to });
      return;
    }
    onChange(resolvePreset(value as Exclude<RangePreset, "custom">));
  };

  const handleCustom = (key: "from" | "to", value: string | null) => {
    if (!value) return;

    const next: DashboardRange = {
      preset: "custom",
      from: range.from,
      to: range.to,
    };
    next[key] = value;

    // Never let the window run backwards.
    if (next.from > next.to) {
      if (key === "from") next.to = next.from;
      else next.from = next.to;
    }
    onChange(next);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="max-w-full overflow-x-auto">
        <ToggleGroup
          type="single"
          value={range.preset}
          onValueChange={handlePreset}
          variant="outline"
          size="sm"
          aria-label="Dashboard date range"
        >
          {PRESETS.map((preset) => (
            <ToggleGroupItem key={preset.value} value={preset.value}>
              {preset.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {range.preset === "custom" && (
        <div className="flex items-center gap-2">
          <DatePicker
            value={range.from}
            onChange={(value) => handleCustom("from", value)}
            placeholder="From"
            className="w-40"
          />
          <span className="text-muted-foreground" aria-hidden>
            –
          </span>
          <DatePicker
            value={range.to}
            onChange={(value) => handleCustom("to", value)}
            placeholder="To"
            className="w-40"
          />
        </div>
      )}
    </div>
  );
}
