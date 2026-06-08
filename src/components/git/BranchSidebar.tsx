"use client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGitStore, type BranchInfo } from "@/store/git";
import {
  ChevronDown,
  ChevronRight,
  GitBranch,
  Globe,
  Tag,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

function BranchItem({
  branch,
  isSelected,
  onClick,
}: {
  branch: BranchInfo;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-1.5 px-3 py-1 text-xs rounded-md transition-colors text-left truncate",
        isSelected
          ? "bg-blue-50 text-blue-700 font-medium"
          : "text-gray-700 hover:bg-gray-100"
      )}
    >
      {branch.is_head && (
        <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 flex-shrink-0" />
      )}
      <span className="truncate">{branch.name}</span>
    </button>
  );
}

function Section({
  title,
  icon,
  items,
  selectedBranch,
  onSelect,
}: {
  title: string;
  icon: React.ReactNode;
  items: BranchInfo[];
  selectedBranch: string | null;
  onSelect: (name: string) => void;
}) {
  const [open, setOpen] = useState(true);

  if (items.length === 0) return null;

  return (
    <div className="mb-1">
      <button
        type="button"
        onClick={() => { setOpen(!open); }}
        className="w-full flex items-center gap-1 px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-gray-700 transition-colors"
      >
        {open ? (
          <ChevronDown className="w-3 h-3 flex-shrink-0" />
        ) : (
          <ChevronRight className="w-3 h-3 flex-shrink-0" />
        )}
        {icon}
        <span>{title}</span>
        <span className="ml-auto text-gray-400 normal-case tracking-normal font-normal">
          {items.length}
        </span>
      </button>
      {open && (
        <div className="mt-0.5 space-y-0.5 pl-1">
          {items.map((b) => (
            <BranchItem
              key={`${b.kind}-${b.name}`}
              branch={b}
              isSelected={selectedBranch === b.name}
              onClick={() => { onSelect(b.name); }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function BranchSidebar() {
  const { branches, selectedBranch, selectBranch } = useGitStore();

  const local = branches.filter((b) => b.kind === "local");
  const remote = branches.filter((b) => b.kind === "remote");
  const tags = branches.filter((b) => b.kind === "tag");

  return (
    <div className="h-full flex flex-col bg-white border-r border-gray-200">
      <div className="px-3 py-2 border-b border-gray-100">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Branches &amp; Tags
        </p>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          <Section
            title="Local"
            icon={<GitBranch className="w-3 h-3" />}
            items={local}
            selectedBranch={selectedBranch}
            onSelect={selectBranch}
          />
          <Section
            title="Remote"
            icon={<Globe className="w-3 h-3" />}
            items={remote}
            selectedBranch={selectedBranch}
            onSelect={selectBranch}
          />
          <Section
            title="Tags"
            icon={<Tag className="w-3 h-3" />}
            items={tags}
            selectedBranch={selectedBranch}
            onSelect={selectBranch}
          />
        </div>
      </ScrollArea>
    </div>
  );
}
