import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent
} from "react";
import clsx from "clsx";
import "./Select.css";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  /** Extra text matched against the search query (e.g. aliases, family). */
  keywords?: string;
}

interface SelectProps {
  options: SelectOption[];
  value: string | null;
  onValueChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  id?: string;
  ariaLabel?: string;
  /** id of a visible label element to associate via aria-labelledby. */
  labelId?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Searchable single-select combobox. Dependency-free and keyboard-navigable:
 * type to filter, arrows to move, Enter to commit, Escape to close. Replaces
 * the native <select> where the catalog can grow past a handful of entries
 * (PLAN.md §3.2).
 */
export function Select({
  options,
  value,
  onValueChange,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  id,
  ariaLabel,
  labelId,
  disabled,
  className
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const selected = options.find((option) => option.value === value) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return options;
    }
    return options.filter((option) =>
      `${option.label} ${option.value} ${option.keywords ?? ""} ${option.description ?? ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [options, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    inputRef.current?.focus();
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function commit(option: SelectOption) {
    onValueChange(option.value);
    setOpen(false);
    setQuery("");
  }

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (
      event.key === "ArrowDown" ||
      event.key === "Enter" ||
      event.key === " "
    ) {
      event.preventDefault();
      setOpen(true);
    }
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, filtered.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = filtered[activeIndex];
      if (option) {
        commit(option);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div className={clsx("select", className)} ref={rootRef}>
      <button
        type="button"
        id={id}
        className="select__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={labelId ? undefined : ariaLabel}
        aria-labelledby={labelId}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={onTriggerKeyDown}
      >
        <span
          className={clsx("select__value", {
            "select__value--placeholder": !selected
          })}
        >
          {selected ? selected.label : placeholder}
        </span>
        <span className="select__caret" aria-hidden="true">
          ▾
        </span>
      </button>
      {open ? (
        <div className="select__panel">
          <input
            ref={inputRef}
            className="select__search"
            type="text"
            value={query}
            placeholder={searchPlaceholder}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
          />
          <ul className="select__list" id={listId} role="listbox">
            {filtered.length === 0 ? (
              <li className="select__empty">No matches</li>
            ) : (
              filtered.map((option, index) => (
                <li
                  key={option.value}
                  role="option"
                  aria-selected={option.value === value}
                >
                  <button
                    type="button"
                    className={clsx("select__option", {
                      "select__option--active": index === activeIndex,
                      "select__option--selected": option.value === value
                    })}
                    onClick={() => commit(option)}
                    onMouseEnter={() => setActiveIndex(index)}
                  >
                    <span className="select__option-label">{option.label}</span>
                    {option.description ? (
                      <span className="select__option-desc">
                        {option.description}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
