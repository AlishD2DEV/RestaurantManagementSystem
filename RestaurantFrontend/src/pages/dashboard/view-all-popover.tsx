import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type ViewAllPopoverProps = {
  title: string;
  count: number;
  children: React.ReactNode;
};

/** "Top 5 + View all": the full list opens here instead of scrolling a card. */
export function ViewAllPopover({
  title,
  count,
  children,
}: ViewAllPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="shrink-0">
          View all ({count})
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-0 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-semibold">{title}</p>
          <Badge variant="secondary" className="text-xs">
            {count} total
          </Badge>
        </div>
        <div className="max-h-72 overflow-y-auto px-4">{children}</div>
      </PopoverContent>
    </Popover>
  );
}
