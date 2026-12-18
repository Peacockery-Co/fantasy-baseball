import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

type SearchBarProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label: string;
  id?: string;
  className?: string;
};

export function SearchBar({ value, onChange, placeholder = "Search", label, id, className }: SearchBarProps) {
  return (
    <div className={cn("search-bar", className)}>
      <Search aria-hidden="true" size={16} strokeWidth={1.75} />
      <input
        id={id}
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
