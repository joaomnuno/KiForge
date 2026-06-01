import type { ReactNode } from "react";
import { appNavigation } from "../../data/navigation";
import { AppSidebar } from "./AppSidebar";
import { TopToolbar } from "./TopToolbar";
import { ProjectStrip } from "./ProjectStrip";

interface AppScaffoldProps {
  activeNav: string;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  showNewProjectButton?: boolean;
  projectStrip?: {
    name: string;
    controller: string;
    status: string;
    voltageDomain: string;
    onSave?: () => void;
    isSaving?: boolean;
  };
  inspector?: ReactNode;
  children: ReactNode;
}

export function AppScaffold({
  activeNav,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  showNewProjectButton,
  projectStrip,
  inspector,
  children
}: AppScaffoldProps) {
  return (
    <div className="shell">
      <AppSidebar items={appNavigation} activeKey={activeNav} />
      <div className="shell__content">
        <TopToolbar
          searchPlaceholder={searchPlaceholder}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          showNewProjectButton={showNewProjectButton}
        />
        {projectStrip ? <ProjectStrip {...projectStrip} /> : null}
        <div
          className={
            inspector ? "workspace workspace--with-inspector" : "workspace"
          }
        >
          <main className="workspace__main">{children}</main>
          {inspector ? (
            <aside className="workspace__inspector">{inspector}</aside>
          ) : null}
        </div>
      </div>
    </div>
  );
}
