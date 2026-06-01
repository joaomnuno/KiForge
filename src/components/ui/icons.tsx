import type { SVGProps } from "react";
import type { IconType } from "react-icons";
import {
  FiActivity,
  FiBookOpen,
  FiCpu,
  FiFolder,
  FiGrid,
  FiHardDrive,
  FiMoreVertical,
  FiPlus,
  FiRadio,
  FiSearch,
  FiSettings,
  FiTool,
  FiZap
} from "react-icons/fi";

type IconProps = SVGProps<SVGSVGElement>;

function createIcon(Icon: IconType, defaultSize = 18) {
  return function KiForgeIcon({
    width,
    height,
    "aria-hidden": ariaHidden = true,
    focusable = false,
    ...props
  }: IconProps) {
    return (
      <Icon
        aria-hidden={ariaHidden}
        focusable={focusable}
        size={width ?? height ?? defaultSize}
        {...props}
      />
    );
  };
}

export const FolderIcon = createIcon(FiFolder);
export const GridIcon = createIcon(FiGrid);
export const LibraryIcon = createIcon(FiBookOpen);
export const GearIcon = createIcon(FiSettings);
export const SearchIcon = createIcon(FiSearch, 16);
export const ChipIcon = createIcon(FiCpu);
export const CpuIcon = ChipIcon;
export const MemoryIcon = createIcon(FiHardDrive);
export const SensorIcon = createIcon(FiActivity);
export const PowerIcon = createIcon(FiZap);
export const RadioIcon = createIcon(FiRadio);
export const DebugIcon = createIcon(FiTool);
export const KebabIcon = createIcon(FiMoreVertical);
export const PlusIcon = createIcon(FiPlus);
