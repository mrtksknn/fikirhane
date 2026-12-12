import React, { useState } from "react";
import { SlidersHorizontal, UserRound } from "lucide-react";
import { DropdownSelect, SearchInput, SegmentedControl } from "@/components/ui";
import { cn } from "@/lib/utils";
import { PRIORITY_LABELS, TASK_PRIORITIES } from "@/types";
import { ALL, type View } from "./tasksModel";

export interface TaskFiltersProps {
  view: View;
  onViewChange: (view: View) => void;
  mine: boolean;
  setMine: React.Dispatch<React.SetStateAction<boolean>>;
  priority: string;
  setPriority: (value: string) => void;
  area: string;
  setArea: (value: string) => void;
  /** Projede kullanılan alan etiketleri */
  areas: string[];
  query: string;
  setQuery: (value: string) => void;
}

/** Görünüm (Pano / Takvim), süzgeçler ve arama. Telefonda süzgeçler tek düğmenin arkasında. */
export const TaskFilters: React.FC<TaskFiltersProps> = ({
  view,
  onViewChange,
  mine,
  setMine,
  priority,
  setPriority,
  area,
  setArea,
  areas,
  query,
  setQuery,
}) => {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilters = (mine ? 1 : 0) + (priority !== ALL ? 1 : 0) + (area !== ALL ? 1 : 0);

  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl<View>
          label="Görünüm"
          size="sm"
          value={view}
          onChange={onViewChange}
          options={[
            { value: "board", label: "Pano" },
            { value: "calendar", label: "Takvim" },
          ]}
        />
        {/* Telefonda süzgeçler tek düğmenin arkasında; masaüstünde hep açık */}
        <button
          type="button"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((o) => !o)}
          className="glass-control inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-meta font-medium text-foreground md:hidden"
        >
          <SlidersHorizontal className="size-3.5" aria-hidden="true" />
          Süzgeç
          {activeFilters > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-caption font-semibold tabular-nums text-primary-foreground">{activeFilters}</span>
          )}
        </button>
        <div className={cn("w-full flex-wrap items-center gap-2 md:flex md:w-auto", filtersOpen ? "flex" : "hidden")}>
        <button
          type="button"
          aria-pressed={mine}
          onClick={() => setMine((m) => !m)}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-meta font-medium transition-colors duration-150",
            mine ? "border-primary/30 bg-primary-soft text-primary" : "glass-control text-muted-foreground hover:text-foreground"
          )}
        >
          <UserRound className="size-3.5" aria-hidden="true" />
          Bana atananlar
        </button>
        <DropdownSelect
          options={[{ id: ALL, label: "Tüm öncelikler" }, ...TASK_PRIORITIES.map((p) => ({ id: p, label: PRIORITY_LABELS[p] }))]}
          value={priority}
          onChange={setPriority}
        />
        {areas.length > 0 && (
          <DropdownSelect options={[{ id: ALL, label: "Tüm alanlar" }, ...areas.map((a) => ({ id: a, label: a }))]} value={area} onChange={setArea} />
        )}
        </div>
      </div>
      <SearchInput value={query} onChange={setQuery} placeholder="Görev ya da kod ara" aria-label="Görevlerde ara" size="md" className={cn("lg:max-w-xs", view === "calendar" && "hidden md:flex")} />
    </div>
  );
};
