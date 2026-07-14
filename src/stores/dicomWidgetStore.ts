import { DicmDisplayModeType } from "@/types/dicom";
import { observable, action, makeAutoObservable } from "mobx";

export type DicmVolumeWidgetData = {
	level: number;
	windowWidth: number;
	interval: number[];
	x: {
		max: number;
		min: number;
		value: number;
	};
	y: {
		max: number;
		min: number;
		value: number;
	};
	z: {
		max: number;
		min: number;
		value: number;
	};
};
export type Dicm3DWidgetData = {
	x: {
		max: number;
		min: number;
		value: number;
	};
	y: {
		max: number;
		min: number;
		value: number;
	};
	z: {
		max: number;
		min: number;
		value: number;
	};
	colorControlPoint: number;
	colorX1: number;
	colorOpacity: number;
	transparencyControlPoint: number;
	colorTransparencyInterval: number[];
	samplingDistance: number;
	ambientLight: number;
	diffusedLight: number;
	definition: number;
	colorPoints: ColorPointModel[];
	colorPointsO: ColorPointModel[];
};
export type Dicm3dWidgetDataKeys = keyof Dicm3DWidgetData;
type DicomWidgetData = {
	[key in DicmDisplayModeType]: DicmVolumeWidgetData | Dicm3DWidgetData;
} & {
	"360": DicmVolumeWidgetData;
	"3d": Dicm3DWidgetData;
	volume: DicmVolumeWidgetData;
};
export class ColorPointModel {
	value = 0;
	color = "#ffffff";
	isSelected = false;
	x = 0;
	y = 0;
	brightness = 0;
	opacityX: number | null = null;
	opacityY: number | null = null;
	opacityValue = 0;
	colorValue = 0;

	constructor(data: Partial<ColorPointModel>) {
		Object.assign(this, data);
		this.brightness = 0.5;
		makeAutoObservable(this, {
			setX: action.bound,
			setY: action.bound,
			setOpacityX: action.bound,
			setOpacityY: action.bound,
			setOpacityValue: action.bound,
			setBrightness: action.bound,
		});
	}
	setX(value: number) {
		this.x = value;
	}
	setY(value: number) {
		this.y = value;
	}
	setOpacityX(value: number) {
		this.opacityX = value;
	}
	setOpacityY(value: number) {
		this.opacityY = value;
	}
	setOpacityValue(value: number) {
		this.opacityValue = value;
	}
	setBrightness(value: number) {
		this.brightness = value;
	}
	setPosition(x: number, y: number) {
		this.opacityX = x;
		this.opacityY = y;
	}
	setValue(v: number) {
		this.value = v;
	}
	setColorValue(v: number) {
		this.colorValue = v;
	}
}

export class DicomWidgetStore {
	widgetData: DicomWidgetData = {
		volume: {
			x: { max: 100, min: 0, value: 0 },
			y: { max: 100, min: 0, value: 0 },
			z: { max: 100, min: 0, value: 0 },
			windowWidth: 2000,
			level: 600,
			interval: [-1024, 2000],
		},
		"360": {
			x: { max: 100, min: 0, value: 0 },
			y: { max: 100, min: 0, value: 0 },
			z: { max: 100, min: 0, value: 0 },
			windowWidth: 2000,
			level: 600,
			interval: [-1024, 2000],
		},
		"3d": {
			x: { max: 100, min: 0, value: 0 },
			y: { max: 100, min: 0, value: 0 },
			z: { max: 100, min: 0, value: 0 },
			colorControlPoint: 1,
			colorX1: 0,
			colorOpacity: 0.5,
			// 透明度颜色节点索引
			transparencyControlPoint: 1,
			// 区间
			colorTransparencyInterval: [-1024, 2000],
			// 取样距
			samplingDistance: 1.4,
			// 环境光
			ambientLight: 0.2,
			// 漫射光
			diffusedLight: 1,
			// 清晰度
			definition: 1,
			// 节点数组
			colorPoints: [
				new ColorPointModel({
					value: 0.0,
					opacityValue: 0.0,
					isSelected: false,
					x: 0,
					y: 0,
					color: "#4C4CFF", // 蓝（空气/软组织低区 → 全透明）
					brightness: 0.3,
					colorValue: 0.1,
				}),
				new ColorPointModel({
					value: 0.25,
					opacityValue: 0.0,
					isSelected: false,
					x: 0,
					y: 0,
					color: "#4CFF4C", // 绿（软组织区 → 全透明）
					brightness: 0.4,
					colorValue: 0.3,
				}),
				new ColorPointModel({
					value: 0.5,
					opacityValue: 0.9,
					isSelected: false,
					x: 0,
					y: 0,
					color: "#FFE500", // 黄（软组织高区 → 透明）
					brightness: 0.6,
					colorValue: 0.5,
				}),
				new ColorPointModel({
					value: 0.8,
					opacityValue: 1,
					isSelected: false,
					x: 0,
					y: 0,
					color: "#E5CCBF", // 白色（骨头区域 → 高不透明）
					brightness: 1.0,
					colorValue: 0.7,
				}),
			],
			colorPointsO: [
				new ColorPointModel({
					value: 0.0,
					opacityValue: 0.0,
					isSelected: false,
					x: 0,
					y: 0,
					color: "#4C4CFF", // 蓝（空气/软组织低区 → 全透明）
					brightness: 0.3,
					colorValue: 0.1,
				}),
				new ColorPointModel({
					value: 0.25,
					opacityValue: 0.0,
					isSelected: false,
					x: 0,
					y: 0,
					color: "#4CFF4C", // 绿（软组织区 → 全透明）
					brightness: 0.4,
					colorValue: 0.3,
				}),
				new ColorPointModel({
					value: 0.5,
					opacityValue: 0.9,
					isSelected: false,
					x: 0,
					y: 0,
					color: "#FFE500", // 黄（软组织高区 → 透明）
					brightness: 0.6,
					colorValue: 0.5,
				}),
				new ColorPointModel({
					value: 0.8,
					opacityValue: 1,
					isSelected: false,
					x: 0,
					y: 0,
					color: "#E5CCBF", // 白色（骨头区域 → 高不透明）
					brightness: 1.0,
					colorValue: 0.7,
				}),
			],
			// colorPoints: [],
		},
	};
	canvasRef: HTMLCanvasElement | null = null;
	isShow: boolean = false;

	constructor() {
		makeAutoObservable(this, {
			widgetData: observable,
			setWidgetData: action.bound,
			setInterval: action.bound,
			setColorPointPos: action.bound,
		});
	}

	setWidgetData(value: DicomWidgetData) {
		this.widgetData = value;
	}
	setInterval(key: keyof DicomWidgetData, value: number[]) {
		(this.widgetData[key] as DicmVolumeWidgetData).interval = value;
	}
	setColorPointPos(index: number, key: "x" | "y", value: number) {
		const point = this.widgetData["3d"].colorPoints[index];
		const canvasWidth = this.canvasRef?.width;
		const canvasHeight = this.canvasRef?.height;

		if (key === "x") {
			// X：像素转归一化
			const normX = Math.max(0, Math.min(1, value / canvasWidth!));
			point.value = normX;
			point.opacityX = value; // 可选，UI 回显用
		} else if (key === "y") {
			// Y：输入是 [0,1]，但要和绘制逻辑匹配
			const normY = Math.max(0, Math.min(1, value));
			point.opacityValue = normY; // ✅ 关键：反转存储
			point.opacityY = normY * (canvasHeight ?? 1); // 可选
		}
	}
	resetWidgetData() {
		this.widgetData = {
			volume: {
				x: { max: 100, min: 0, value: 0 },
				y: { max: 100, min: 0, value: 0 },
				z: { max: 100, min: 0, value: 0 },
				windowWidth: 2000,
				level: 600,
				interval: [-1024, 2000],
			},
			"360": {
				x: { max: 100, min: 0, value: 0 },
				y: { max: 100, min: 0, value: 0 },
				z: { max: 100, min: 0, value: 0 },
				windowWidth: 2000,
				level: 600,
				interval: [-1024, 2000],
			},
			"3d": {
				x: { max: 100, min: 0, value: 0 },
				y: { max: 100, min: 0, value: 0 },
				z: { max: 100, min: 0, value: 0 },
				colorControlPoint: 1,
				colorX1: 0,
				colorOpacity: 0.5,
				// 透明度颜色节点索引
				transparencyControlPoint: 1,
				// 区间
				colorTransparencyInterval: [-1024, 2000],
				// 取样距
				samplingDistance: 1.4,
				// 环境光
				ambientLight: 0.2,
				// 漫射光
				diffusedLight: 1,
				// 清晰度
				definition: 1,
				// 节点数组
				colorPoints: [
					new ColorPointModel({
						value: 0.0,
						opacityValue: 0.0,
						isSelected: false,
						x: 0,
						y: 0,
						color: "#4C4CFF", // 蓝（空气/软组织低区 → 全透明）
						brightness: 0.3,
						colorValue: 0.1,
					}),
					new ColorPointModel({
						value: 0.25,
						opacityValue: 0.0,
						isSelected: false,
						x: 0,
						y: 0,
						color: "#4CFF4C", // 绿（软组织区 → 全透明）
						brightness: 0.4,
						colorValue: 0.2,
					}),
					new ColorPointModel({
						value: 0.5,
						opacityValue: 0.98,
						isSelected: false,
						x: 0,
						y: 0,
						color: "#FFE500", // 黄（软组织高区 → 透明）
						brightness: 0.5,
						colorValue: 0.3,
					}),
					new ColorPointModel({
						value: 0.8,
						opacityValue: 1,
						isSelected: false,
						x: 0,
						y: 0,
						color: "#E5CCBF", // 白色（骨头区域 → 高不透明）
						brightness: 1.0,
						colorValue: 0.44,
					}),
				],
				colorPointsO: [
					new ColorPointModel({
						value: 0.0,
						opacityValue: 0.0,
						isSelected: false,
						x: 0,
						y: 0,
						color: "#4C4CFF", // 蓝（空气/软组织低区 → 全透明）
						brightness: 0.3,
						colorValue: 0.1,
					}),
					new ColorPointModel({
						value: 0.25,
						opacityValue: 0.0,
						isSelected: false,
						x: 0,
						y: 0,
						color: "#4CFF4C", // 绿（软组织区 → 全透明）
						brightness: 0.4,
						colorValue: 0.3,
					}),
					new ColorPointModel({
						value: 0.5,
						opacityValue: 0.9,
						isSelected: false,
						x: 0,
						y: 0,
						color: "#FFE500", // 黄（软组织高区 → 透明）
						brightness: 0.6,
						colorValue: 0.5,
					}),
					new ColorPointModel({
						value: 0.8,
						opacityValue: 1,
						isSelected: false,
						x: 0,
						y: 0,
						color: "#E5CCBF", // 白色（骨头区域 → 高不透明）
						brightness: 1.0,
						colorValue: 0.7,
					}),
				],
				// colorPoints: [],
			},
		};
	}
}

const dicomWidgetStore = new DicomWidgetStore();

export default dicomWidgetStore;
