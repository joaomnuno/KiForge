import type { ComponentType, SVGProps } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { FolderIcon, GearIcon, GridIcon, LibraryIcon } from "../ui/icons";

interface SidebarItem {
  key: string;
  label: string;
  href: string;
}

interface AppSidebarProps {
  items: readonly SidebarItem[];
  activeKey: string;
}

const navIcons: Record<string, ComponentType<SVGProps<SVGSVGElement>>> = {
  projects: FolderIcon,
  templates: GridIcon,
  library: LibraryIcon,
  settings: GearIcon
};

export function AppSidebar({ items, activeKey }: AppSidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <div className="sidebar__brand-mark">KF</div>
        <div>
          <p className="sidebar__headline">KiForge</p>
          <p className="sidebar__caption">Hardware planning workspace</p>
        </div>
      </div>

      <nav className="sidebar__nav" aria-label="Primary navigation">
        {items.map((item) => {
          const Icon = navIcons[item.key];
          return (
            <Link
              key={item.key}
              className={clsx("nav-link", {
                "nav-link--active": item.key === activeKey
              })}
              to={item.href}
              aria-current={item.key === activeKey ? "page" : undefined}
            >
              {Icon ? <Icon /> : null}
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar__footer">
        <p className="sidebar__caption">Desktop workspace</p>
        <p className="sidebar__support">Windows, macOS, Linux</p>
      </div>
    </aside>
  );
}
