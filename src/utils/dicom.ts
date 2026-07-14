import dicomWidgetStore, { ColorPointModel } from "@/stores/dicomWidgetStore";
import { DicomToolsItem } from "@/types/dicom";
import ToolGroup from "@cornerstonejs/tools/dist/esm/store/ToolGroupManager/ToolGroup";
import { RenderingEngine, Types, init, Enums, EVENTS } from "@cornerstonejs/core";
import cornerstoneDICOMImageLoader from "@cornerstonejs/dicom-image-loader";
import { UploadFile } from "antd";
import vtkPiecewiseFunction from "@kitware/vtk.js/Common/DataModel/PiecewiseFunction";
import vtkVolumeProperty from "@kitware/vtk.js/Rendering/Core/VolumeProperty";
import vtkColorTransferFunction from "@kitware/vtk.js/Rendering/Core/ColorTransferFunction";

/**
 * 设置工具为非激活状态
 * @param dicomTools 工具列表
 * @param toolGroup 工具合集
 */
export function clearToolPassive(dicomTools: DicomToolsItem[], toolGroup: ToolGroup) {
	dicomTools.forEach(toolInfo => {
		toolGroup?.setToolPassive(toolInfo.tool.toolName);
	});
}
/**
 * 将16进制颜色字符串转换为rgb
 * @param hex 16进制颜色字符串
 */
export function hexToRgbNormalized(hex: string) {
	const clean = hex.replace("#", "");
	const bigint = parseInt(clean, 16);
	return [((bigint >> 16) & 255) / 255, ((bigint >> 8) & 255) / 255, (bigint & 255) / 255];
}
/**
 * 将rgb转换为16进制颜色字符串
 * @param hex rgb
 */
export function rgbToHex(r: number, g: number, b: number) {
	const toHex = (c: number) => {
		const hex = Math.round(c * 255).toString(16);
		return hex.length === 1 ? "0" + hex : hex;
	};
	return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
/**
 * 设置3d图像的色彩 (CTF)
 * @param actor 3d图像的actor
 * @param controlPoints 色彩控制点
 * @param minPixel 最小像素
 * @param maxPixel 最大像素
 */
export function applyCanvasCTFToActor(actor: any, controlPoints: ColorPointModel[], minPixel: number, maxPixel: number) {
	if (!actor) return;

	const property = actor.getProperty();
	if (!property) return;

	// @ts-ignore
	const ctf = property.getRGBTransferFunction(0) ?? vtkColorTransferFunction.newInstance();
	ctf.removeAllPoints();
	controlPoints.forEach((p, index) => {
		const scalar = minPixel + p.colorValue * (maxPixel - minPixel);
		const [r, g, b] = hexToRgbNormalized(p.color); // 直接用颜色
		ctf.addRGBPointLong(scalar, r, g, b, 0.5, 0);
	});

	property.setRGBTransferFunction(0, ctf);
	// property.setInterpolationTypeToLinear();
	property.modified();

	// 强制更新渲染
	if (actor.getMapper && actor.getMapper().getInputData()) {
		actor.getMapper().getInputData().modified();
	}
}

/**
 * 设置3d图像的透明度 (OTF)
 * @param actor 3d图像的actor
 * @param controlPoints 色彩控制点
 * @param minPixel 最小像素
 * @param maxPixel 最大像素
 */
export function applyCanvasOTFToActor(actor: any, controlPoints: ColorPointModel[], minPixel: number, maxPixel: number) {
	if (!actor) return;

	const property = actor.getProperty();
	if (!property) return;

	// @ts-ignore
	const otf = property.getScalarOpacity(0) ?? vtkPiecewiseFunction.newInstance();
	otf.removeAllPoints();

	// 确保点是按 scalar 排序的
	const points = controlPoints.map(p => ({
		scalar: minPixel + p.value * (maxPixel - minPixel),
		opacity: p.opacityValue,
	}));

	points.forEach(p => {
		otf.addPointLong(p.scalar, p.opacity, 0.5, 1);
	});

	property.setScalarOpacity(0, otf);

	property.modified();
}

/**
 * 将一段 DICOM 二进制数据转成 ImageData（RGBA 格式）
 * @param dicomBuf DICOM 文件的 ArrayBuffer 或 Uint8Array
 * @returns Promise<HTMLImageData> 处理好窗宽/窗位、灰度反转后的 ImageData
 */
export async function dicomToPng(fileList: UploadFile[]): Promise<string> {
	const midIndex = Math.floor(fileList.length / 2);
	const midFile = fileList[midIndex].originFileObj as File;
	init();
	cornerstoneDICOMImageLoader.init();

	const imageId = cornerstoneDICOMImageLoader.wadouri.fileManager.add(midFile);

	const div = document.createElement("div");
	div.style.width = "500px";
	div.style.height = "500px";
	document.body.appendChild(div);
	// div.style.opacity = "0";

	const renderEngine = new RenderingEngine("gen");

	const viewportId = "CT_STACK";
	const viewportInput = {
		viewportId,
		type: Enums.ViewportType.STACK,
		element: div,
	};
	renderEngine.enableElement(viewportInput);

	const viewport = renderEngine.getViewport(viewportId) as Types.IStackViewport;

	// Define a stack containing a single image
	const stack = [imageId];

	// Set the stack on the viewport
	await viewport.setStack(stack);
	await new Promise<void>(resolve => {
		const onRendered = () => {
			// 渲染完成后取消监听，进入 resolve
			viewport.element.removeEventListener(EVENTS.IMAGE_RENDERED, onRendered);
			resolve();
		};
		viewport.element.addEventListener(EVENTS.IMAGE_RENDERED, onRendered);
		// 启动渲染
		viewport.render();
	});
	const url = viewport.canvas.toDataURL("image/png");
	div.remove();
	renderEngine.destroy();
	return url;
	// const result = base64ToBlob(url, "image/png");
	// return result;
}

function base64ToBlob(base64: string, mimeType: "image/png") {
	const byteString = atob(base64.split(",")[1]);
	const ab = new ArrayBuffer(byteString.length);
	const ia = new Uint8Array(ab);

	for (let i = 0; i < byteString.length; i++) {
		ia[i] = byteString.charCodeAt(i);
	}

	return new Blob([ab], { type: mimeType });
}
function rgb01ToHex(r: number, g: number, b: number) {
	const to255 = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
	const hex = (n: number) => n.toString(16).padStart(2, "0");
	return `#${hex(to255(r))}${hex(to255(g))}${hex(to255(b))}`;
}

export function clonePresetProperty(prop: any, minPixel: number, maxPixel: number) {
	if (!prop) return null;

	const newProp = vtkVolumeProperty.newInstance();

	// ====== 基础设置 ======
	newProp.setInterpolationType(prop.getInterpolationType());
	newProp.setAmbient(prop.getAmbient());
	newProp.setDiffuse(prop.getDiffuse());
	newProp.setSpecular(prop.getSpecular());
	newProp.setSpecularPower(prop.getSpecularPower());
	newProp.setShade(prop.getShade());

	// ====== 转换结果存储到 store ======
	const colorPoints: ColorPointModel[] = [];

	// ====== 颜色传输函数 (CTF) ======
	const ctf = prop.getRGBTransferFunction(0);
	if (ctf) {
		const newCTF = vtkColorTransferFunction.newInstance();
		for (let i = 0; i < ctf.getSize(); i++) {
			const out: number[] = [];
			ctf.getNodeValue(i, out); // [x, r, g, b]
			const [x, r, g, b] = out;

			// ✨ 归一化到 [0,1]
			const normX = (x - minPixel) / (maxPixel - minPixel);
			if (normX < 0 || normX > 1) continue;

			newCTF.addRGBPoint(x, r, g, b);

			// ✅ 保存到 colorPoints
			colorPoints.push(
				new ColorPointModel({
					value: normX, // 用归一化的值
					opacityValue: 0, // 先留空，OTF 再填
					isSelected: false,
					x: 0,
					y: 0,
					color: rgb01ToHex(r, g, b),
					brightness: 1, // 保留 UI 可用
					colorValue: normX,
				})
			);
		}
		newProp.setRGBTransferFunction(0, newCTF);
	}

	// ====== 透明度传输函数 (OTF) ======
	const otf = prop.getScalarOpacity(0);
	if (otf) {
		const newOTF = vtkPiecewiseFunction.newInstance();
		for (let i = 0; i < otf.getSize(); i++) {
			const out: number[] = [];
			otf.getNodeValue(i, out); // [x, opacity]
			const [x, opacity] = out;

			const normX = (x - minPixel) / (maxPixel - minPixel);
			if (normX < 0 || normX > 1) continue;

			newOTF.addPoint(x, opacity);

			// ✅ 找到对应的 colorPoint 更新透明度信息
			const cp = colorPoints.find(p => Math.abs(p.value - normX) < 1e-6);
			if (cp) {
				cp.opacityValue = opacity; // 正确存透明度
			} else {
				// 有的点只在 OTF 里有
				colorPoints.push(
					new ColorPointModel({
						value: normX,
						opacityValue: opacity,
						isSelected: false,
						x: normX,
						y: 0,
						color: "#000000", // 默认黑，反正 CTF 没有
						brightness: 1,
					})
				);
			}
		}
		newProp.setScalarOpacity(0, newOTF);
	}

	// ✅ 赋值到 store
	dicomWidgetStore.widgetData["3d"].colorPoints = colorPoints;
	console.log("colorPoints", colorPoints);

	return newProp;
}
