import { DicmDisplayModeType } from "@/types/dicom";

export const SYSTEM_PREFIX = "dicom_viewer";
export const TOKEN_KEY = `${SYSTEM_PREFIX}-token`;
export const PAGE_SIZE_KEY = `${SYSTEM_PREFIX}-page_size`;
export const DEFAULT_SCROLL_PADDING = 16;
export const DEFAULT_SCROLL_MOBILE_PADDING = 10;

export const DICOM_TYPE_ITEM: Record<"en" | "zh", { label: string; value: DicmDisplayModeType }[]> = {
	en: [
		{ label: "DICOM", value: "volume" },
		{ label: "360 View", value: "360" },
		{ label: "3D View", value: "3d" },
	],
	zh: [
		{ label: "影像视图", value: "volume" },
		{ label: "360视图", value: "360" },
		{ label: "3D视图", value: "3d" },
	],
};

export const ERROR_IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMIAAADDCAYAAADQvc6UAAAAAElFTkSuQmCC";
