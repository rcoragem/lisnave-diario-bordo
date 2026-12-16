"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { NavigateAction } from "react-big-calendar";
import { Button } from "@/components/ui/button";

export function CalendarToolbar({
  label,
  onNavigate,
}: {
  label: string;
  onNavigate: (action: NavigateAction) => void;
}) {
  return (
    <div className="mb-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => onNavigate("PREV")}
          aria-label="Mês anterior"
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => onNavigate("NEXT")}
          aria-label="Mês seguinte"
        >
          <ChevronRight />
        </Button>
        <Button variant="outline" size="sm" onClick={() => onNavigate("TODAY")}>
          Hoje
        </Button>
      </div>
      <h2 className="text-center text-lg font-semibold capitalize">{label}</h2>
      <div />
    </div>
  );
}
