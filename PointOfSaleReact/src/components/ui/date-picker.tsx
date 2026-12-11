import * as React from "react";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import moment from "moment";

interface DatePickerProps extends Omit<
  React.ComponentProps<"input">,
  "value" | "onChange"
> {
  value?: string | Date | null;
  onChange?: (date: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const days = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function getDaysInMonth(year: number, month: number) {
  return moment({ year, month }).daysInMonth();
}

function getFirstDayOfMonth(year: number, month: number) {
  return moment({ year, month, day: 1 }).day();
}

function getWeeksInMonth(year: number, month: number) {
  const firstDay = getFirstDayOfMonth(year, month);
  const daysInMonth = getDaysInMonth(year, month);
  return Math.ceil((firstDay + daysInMonth) / 7);
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Select date",
  disabled = false,
  className,
  ...props
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [selectedDate, setSelectedDate] = React.useState<moment.Moment | null>(
    value ? moment(value) : null,
  );
  const [viewDate, setViewDate] = React.useState<moment.Moment>(
    selectedDate || moment(),
  );
  // What the <input> shows. Kept apart from selectedDate so a half-typed date
  // ("2026-10-") doesn't get wiped on every keystroke.
  const [text, setText] = React.useState(
    selectedDate ? selectedDate.format("YYYY-MM-DD") : "",
  );

  // Follow the parent. Without this, when the parent changes `value` (a preset
  // button, or the dashboard clamping "to" so it never runs before "from"),
  // the picker keeps showing the old date while the page uses the new one.
  const valueKey = value ? moment(value).format("YYYY-MM-DD") : "";
  React.useEffect(() => {
    const next = valueKey ? moment(valueKey, "YYYY-MM-DD", true) : null;
    if (next && next.isValid()) {
      setSelectedDate(next);
      setViewDate(next);
      setText(valueKey);
    } else {
      setSelectedDate(null);
      setText("");
    }
  }, [valueKey]);

  const currentMonth = viewDate.month();
  const currentYear = viewDate.year();
  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
  const weeksInMonth = getWeeksInMonth(currentYear, currentMonth);

  const today = moment().startOf("day");
  const isSelected = (day: number) =>
    selectedDate?.date() === day &&
    selectedDate?.month() === currentMonth &&
    selectedDate?.year() === currentYear;

  const isToday = (day: number) =>
    today.date() === day &&
    today.month() === currentMonth &&
    today.year() === currentYear;

  const handleDayClick = (day: number) => {
    const newDate = moment({ year: currentYear, month: currentMonth, day });
    setSelectedDate(newDate);
    setViewDate(newDate);
    setText(newDate.format("YYYY-MM-DD"));
    onChange?.(newDate.format("YYYY-MM-DD"));
    setOpen(false);
  };

  const handlePrevMonth = () => {
    setViewDate(moment(viewDate).subtract(1, "month"));
  };

  const handleNextMonth = () => {
    setViewDate(moment(viewDate).add(1, "month"));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    setText(inputValue);
    if (inputValue.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const parsed = moment(inputValue, "YYYY-MM-DD", true);
      if (parsed.isValid()) {
        setSelectedDate(parsed);
        setViewDate(parsed);
        onChange?.(inputValue);
      }
    } else if (inputValue === "") {
      setSelectedDate(null);
      onChange?.(null);
    }
  };

  const handleClear = () => {
    setSelectedDate(null);
    setText("");
    onChange?.(null);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className="relative w-full">
          <Input
            placeholder={placeholder}
            value={text}
            onChange={handleInputChange}
            disabled={disabled}
            className={cn(
              "pr-10 [&>svg]:size-4 [&>svg]:text-muted-foreground",
              className,
            )}
            {...props}
          />
          <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" sideOffset={5} align="start">
        <div className="flex flex-col gap-3 p-4 w-64">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="h-7 w-7"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="font-medium text-sm">
              {months[currentMonth]} {currentYear}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="h-7 w-7"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-0.5 text-center text-xs text-muted-foreground">
            {days.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {Array.from({ length: weeksInMonth * 7 }, (_, i) => {
              const dayIndex = i - firstDay + 1;
              const isCurrentMonth = dayIndex > 0 && dayIndex <= daysInMonth;
              if (!isCurrentMonth) {
                return <div key={i} className="h-8" />;
              }

              const isSelectedDay = isSelected(dayIndex);
              const isTodayDay = isToday(dayIndex);

              return (
                <Button
                  key={i}
                  variant={
                    isSelectedDay ? "primary" : isTodayDay ? "outline" : "ghost"
                  }
                  size="sm"
                  className={cn(
                    "h-8 w-8 rounded-full text-sm font-normal",
                    isSelectedDay && "ring-2 ring-offset-2 ring-primary",
                    isTodayDay && !isSelectedDay && "border border-primary/50",
                  )}
                  onClick={() => handleDayClick(dayIndex)}
                >
                  {dayIndex}
                </Button>
              );
            })}
          </div>

          {selectedDate && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClear}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Clear
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function DatePickerWithIcon({ className, ...props }: DatePickerProps) {
  return <DatePicker className={cn("pr-10", className)} {...props} />;
}
