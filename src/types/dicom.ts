import {
	LengthTool,
	PanTool,
	ZoomTool,
	StackScrollTool,
	WindowLevelTool,
	AngleTool,
	PlanarRotateTool,
	PlanarFreehandROITool,
} from "@cornerstonejs/tools";

export type ToolListType = {
	name: DicomToolsType;
	icons: React.ReactNode[];
};

export type DicomToolsType =
	| "move"
	| "amplify"
	| "reduce"
	| "rotate"
	| "flip_vertical"
	| "flip_horizontal"
	| "delete"
	| "stroke"
	| "angle"
	| "length";

export type DicomToolsItem = {
	tool:
		| typeof LengthTool
		| typeof PanTool
		| typeof ZoomTool
		| typeof StackScrollTool
		| typeof WindowLevelTool
		| typeof AngleTool
		| typeof PlanarFreehandROITool
		| typeof PlanarRotateTool;
	defaultEnabled: boolean;
};

export const WIDGET_WIDTH = 330;
export const MOBILE_WIDGET_WIDTH = 40;
export const DICOM_SHOW_WIDTH = 330;

export const NO_SELECTED_TOOLS_ITEM = ["amplify", "reduce", "rotate", "flip_vertical", "flip_horizontal"];

export const TISSUE_NAME = [
    "正常骨骼",
    "疾病骨骼"
]

export const DICOM_TOOLS: DicomToolsItem[] = [
	{
		tool: LengthTool,
		defaultEnabled: false,
	},
	{
		tool: PanTool,
		defaultEnabled: true,
	},
	{
		tool: ZoomTool,
		defaultEnabled: true,
	},
	{
		tool: StackScrollTool,
		defaultEnabled: true,
	},
	{
		tool: WindowLevelTool,
		defaultEnabled: true,
	},
	{
		tool: AngleTool,
		defaultEnabled: false,
	},
	{
		tool: PlanarFreehandROITool,
		defaultEnabled: false,
	},
	{
		tool: PlanarRotateTool,
		defaultEnabled: true,
	},
];

export type DicmDisplayModeType = "360" | "3d" | "volume";
