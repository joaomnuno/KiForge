import { Link } from "react-router-dom";
import { GearIcon, PlusIcon, SearchIcon } from "../ui/icons";
import { AccountMenu } from "./AccountMenu";

interface TopToolbarProps {
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  showNewProjectButton?: boolean;
}

const unsupportedSearchPlaceholder =
  "Search is per-page; only Projects supports it today.";

export function TopToolbar({
  searchPlaceholder,
  searchValue,
  onSearchChange,
  showNewProjectButton = true
}: TopToolbarProps) {
  const searchEnabled = onSearchChange !== undefined;

  return (
    <header className="topbar">
      <div className="topbar__group">
        <label className="topbar__search">
          <span className="topbar__search-icon">
            <SearchIcon />
          </span>
          <input
            className="topbar__search-input"
            type="search"
            aria-label={
              searchEnabled ? "Search projects" : "Search unavailable"
            }
            onChange={
              searchEnabled
                ? (event) => onSearchChange(event.target.value)
                : undefined
            }
            placeholder={
              searchEnabled ? searchPlaceholder : unsupportedSearchPlaceholder
            }
            readOnly={!searchEnabled}
            value={searchEnabled ? (searchValue ?? "") : ""}
          />
        </label>
      </div>

      <div className="topbar__meta">
        <Link
          className="button button--tertiary button--icon"
          to="/settings"
          aria-label="Settings"
        >
          <GearIcon />
        </Link>
        {showNewProjectButton ? (
          <Link className="button button--primary" to="/projects/new">
            <PlusIcon width={16} height={16} />
            New Project
          </Link>
        ) : null}
        <AccountMenu />
      </div>
    </header>
  );
}
