import type { Icon as DokeduIcon } from "@dokedu/icons/react";
import DIconFolder from "@dokedu/icons/react/folder";
import DIconPenLine from "@dokedu/icons/react/pen-line";
import DIconImage from "@dokedu/icons/react/image";
import DIconCopy from "@dokedu/icons/react/copy";
import DIconCheck from "@dokedu/icons/react/check";
import DIconArrowUpRight from "@dokedu/icons/react/arrow-up-right";
import DIconChevronLeft from "@dokedu/icons/react/chevron-left";
import DIconChevronRight from "@dokedu/icons/react/chevron-right";
import DIconArrowLeft from "@dokedu/icons/react/arrow-left";
import DIconClose from "@dokedu/icons/react/close";
function icon(Outline: DokeduIcon) {
  return function SiteIcon({ size = 16 }: { size?: number }) {
    return <Outline aria-hidden="true" width={size} height={size} />;
  };
}

export const WorkIcon = icon(DIconFolder);
export const WritingIcon = icon(DIconPenLine);
export const PhotosIcon = icon(DIconImage);
export const Copy = icon(DIconCopy);
export const Check = icon(DIconCheck);
export const ArrowUpRight = icon(DIconArrowUpRight);
export const ChevronLeft = icon(DIconChevronLeft);
export const ChevronRight = icon(DIconChevronRight);
export const ArrowLeft = icon(DIconArrowLeft);
export const X = icon(DIconClose);
