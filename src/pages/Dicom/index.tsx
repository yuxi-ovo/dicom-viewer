import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import styles from "./style.module.scss";
import { observer } from "mobx-react";
import { useStore } from "@/store";
import { Button, Drawer, Flex, FloatButton, Layout, message, Progress, Slider } from "antd";
import { SettingOutlined, ToolOutlined } from "@ant-design/icons";
import {
	init as coreInit,
	RenderingEngine,
	Enums,
	volumeLoader,
	setVolumesForViewports,
	VolumeViewport,
	isCornerstoneInitialized,
	getRenderingEngine,
	VolumeViewport3D,
	utilities,
	EVENTS as csCoreEvents,
	cache,
	getEnabledElement,
	eventTarget,
} from "@cornerstonejs/core";
import cornerstoneDICOMImageLoader, { init as dicomImageLoaderInit, wadouri } from "@cornerstonejs/dicom-image-loader";

import {
	init as toolsInit,
	WindowLevelTool,
	StackScrollTool,
	Enums as csToolsEnums,
	ToolGroupManager,
	addTool,
	PanTool,
	PlanarRotateTool,
	TrackballRotateTool,
	ZoomTool,
	annotation,
	VolumeCroppingTool,
	VolumeCroppingControlTool,
} from "@cornerstonejs/tools";
import * as _ from "lodash-es";
import cs from "classnames";
import ShowDicom from "./components/DicomLibraryContent/ShowDicom";
import ToolBar from "./components/HeaderContent/ToolBar";
import Widget from "./components/Widget";
import InterView, { SliceMap } from "./components/InterView";
import { DEFAULT_LANGUAGE } from "@/config/language";
import { useTranslation } from "react-i18next";
import { DicmDisplayModeType, DICOM_TOOLS, MOBILE_WIDGET_WIDTH, WIDGET_WIDTH } from "@/types/dicom";
import {
	applyCanvasCTFToActor,
	applyCanvasOTFToActor,
	// applyTransferFunctionsToVolume,
	clearToolPassive,
	// rgbToHex,
} from "@/utils/dicom";
import { DEVICE_SIZE_NAME } from "@/config/device";
import { IImageVolume, ImageSliceData, IVolumeViewport, PublicViewportInput } from "@cornerstonejs/core/dist/esm/types";
import dicomWidgetStore from "@/stores/dicomWidgetStore";
import { IAnnotationManager } from "@cornerstonejs/tools/dist/esm/types";
import { getErrorMessage, getSeriesUID, smoothScrollToTop } from "@/utils/tools";
import { debounce } from "lodash-es";
import Ruler90 from "./components/Ruler";

import HeaderContent from "./components/HeaderContent";

import imgWidget from "@/assets/imgs/dicom/widget.png";
import imgMeasure from "@/assets/imgs/dicom/measure.png";
import dicomRecordStore from "@/stores/dicomRecordStore";
import { runInAction } from "mobx";

const { ViewportType, OrientationAxis } = Enums;
const { Header, Content, Sider } = Layout;

interface IDicomProps {}

type SliderItem = {
	min: number;
	max: number;
	value: number;
};
type ToolGroupIdMap = {
	[key in DicmDisplayModeType]: string;
};

type RenderingEngineList = {
	[key in DicmDisplayModeType]: RenderingEngine | null;
};

const Dicom: React.FC<IDicomProps> = observer(props => {
	const { t } = useTranslation();
	const dicomBoxRef = useRef<HTMLDivElement>(null);
	const [isVertical, setIsVertical] = useState(false);

	// 状态管理
	const { deviceStore, dicomToolStore, dicomFileStore } = useStore();
	const { deviceWidth, deviceHeight, deviceName, deviceSizeName } = deviceStore;
	const { setSelectedName } = dicomToolStore;
	const { widgetCollapsed } = dicomFileStore;

	// DICOM 相关状态
	const fileInputRef = useRef<HTMLInputElement>(null);
	const volumeViewsElementRefs = useRef<React.RefObject<HTMLDivElement | null>[]>(
		Array.from({ length: 3 }, () => React.createRef<HTMLDivElement>())
	);
	const overallViewsElementRefs = useRef<React.RefObject<HTMLDivElement | null>[]>(
		Array.from({ length: 3 }, () => React.createRef<HTMLDivElement>())
	);
	const threeViewsElementRefs = useRef<React.RefObject<HTMLDivElement | null>[]>(
		Array.from({ length: 1 }, () => React.createRef<HTMLDivElement>())
	);
	const elementRefs = useRef<React.RefObject<HTMLDivElement | null>[]>(volumeViewsElementRefs.current);
	const [openToolBar, setOpenToolBar] = useState(false);
	const [openWidget, setOpenWidget] = useState(false);
	const [dicomType, setDicomType] = useState<DicmDisplayModeType>("volume");
	const dicomTypeRef = useRef(dicomType);
	const [selectedAreaIndex, setSelectedAreaIndex] = useState(0);
	const selectedAreaIndexRef = useRef(selectedAreaIndex);
	const [viewports, setViewports] = useState<VolumeViewport[] | VolumeViewport3D>([]);
	const viewportsRef = useRef<VolumeViewport[] | VolumeViewport3D>([]);
	const viewport3d = useRef<VolumeViewport3D | null>(null);
	const [dicomFiles, setDicomFiles] = useState<FileList>();
	const dicmFiles = useRef<string[]>([]);
	let renderingEngineId = "renderId";

	const renderingEngineListRef = useRef<RenderingEngineList>({
		volume: null,
		"360": null,
		"3d": null,
	});
	const toolGroupIdMap: ToolGroupIdMap = {
		volume: "dicomVolumeToolGroup",
		"360": "dicom360ToolGroup",
		"3d": "dicom3dToolGroup",
	};
	const [currentToolGroupId, setCurrentToolGroupId] = useState("dicomVolumeToolGroup");
	const renderingEngine = useRef<RenderingEngine | null>(null);
	const [sliderValue, setSliderValue] = useState<SliderItem[]>([
		{
			min: 0,
			max: 1,
			value: 0,
		},
		{
			min: 0,
			max: 1,
			value: 0,
		},
		{
			min: 0,
			max: 1,
			value: 0,
		},
	]);
	const [volumeId, setVolumeId] = useState<string>("");
	const [groupIdMap] = useState(new Map());
	const [sliceMap, setSliceMap] = useState<SliceMap>({ I: 0, J: 0, K: 0 });
	const isLoadSliceMap = useRef(false);

	const [loadingPrecent, setLoadingPrecent] = useState(0);
	const volumeRenderer = useRef<RenderingEngine | null>(null);
	const { isLoadingDicom, setIsLoadingDicom, setInterViewDicomFileList } = dicomFileStore;
	const rulerScaleMap = useRef([1, 1, 1]);
	const loadingTimer = useRef<any>(null);
	const isRun3d = useRef(false);
	const isRunDicm = useRef(false);
	const isRunInterView = useRef(false);
	const observerList = useRef<ResizeObserver[]>([]);

	// DICOM 核心功能
	const createImageIdsFromFiles = async (files: File[]) => {
		let isInit = false;
		let seriesUIDRef: string | null = null;
		let imageIds: string[] = [];
		let minPixel = 0;
		let maxPixel = 0;
		for (const file of files) {
			let seriesUID = "";
			try {
				seriesUID = await getSeriesUID(file);
			} catch {
				seriesUID = "UNKNOWN_SERIES"; // double fallback
			}
			if (!seriesUIDRef) {
				// 第一次保存基准 UID
				seriesUIDRef = seriesUID;
			} else if (seriesUID !== seriesUIDRef && seriesUID !== "UNKNOWN_SERIES") {
				// ❌ 检测到不同系列
				// 清理已注册的 imageIds
				imageIds.forEach(id => {
					// @ts-ignore
					cornerstoneDICOMImageLoader.wadouri.fileManager.remove(id);
				});
				dicmFiles.current = []; // 清空全局记录
				message.error("上传的文件包含多个不同的序列，请重新选择同一序列的 DICOM 文件。");
				message.error("检测到不同系列，已中止加载。");
				setIsLoadingDicom(false);
				setLoadingPrecent(0);
				clearInterval(loadingTimer.current);
				isLoadSliceMap.current = false;
				imageIds = [];
				break;
			}

			// 添加到 cornerstone
			const imageId = cornerstoneDICOMImageLoader.wadouri.fileManager.add(file);
			const dcmImg = await cornerstoneDICOMImageLoader.wadouri.loadImage(imageId).promise;
			dicmFiles.current.push(imageId);
			imageIds.push(imageId);
			console.log(dcmImg.width);
			if (!isInit) {
				const d = utilities.getMinMax(dcmImg.getPixelData());
				minPixel = Math.min(minPixel, d.min);
				maxPixel = Math.max(maxPixel, d.max);
				// isInit = true;
			}
		}
		runInAction(() => {
			// debugger;
			// dicomWidgetStore.widgetData[360].interval = [d.min, d.max];
			// dicomWidgetStore.widgetData.volume.interval = [-1024, -97];
			dicomWidgetStore.widgetData["3d"].colorTransparencyInterval = [minPixel, maxPixel];
			dicomWidgetStore.widgetData[360].interval = [minPixel, maxPixel];
			dicomWidgetStore.widgetData.volume.interval = [minPixel, maxPixel];
			// dicomWidgetStore.widgetData["3d"].colorTransparencyInterval = [-1024, 3071];

			// dicomWidgetStore.widgetData[360].level = dcmImg.windowCenter as number;
			// dicomWidgetStore.widgetData[360].windowWidth = dcmImg.windowWidth as number;
			// dicomWidgetStore.widgetData.volume.level = dcmImg.windowCenter as number;
			// dicomWidgetStore.widgetData.volume.windowWidth = dcmImg.windowWidth as number;
		});
		return imageIds;
	};

	const initVolume = async (id: string) => {
		return new Promise(async resolve => {
			const vol = (await volumeLoader.createAndCacheVolume(id, {
				imageIds: dicmFiles.current,
			})) as IImageVolume;
			await vol.load();

			console.log("加载了volume数据...");
			resolve(vol);
		});
	};

	const resetViewer = () => {
		dicmFiles.current = [];
		volumeRenderer.current?.destroy();
		cache.purgeCache();
		cornerstoneDICOMImageLoader.wadouri.fileManager.purge();
		setViewports([]);
		viewportsRef.current = [];
		setVolumeId("");
		cornerstoneDICOMImageLoader.wadouri.dataSetCacheManager.purge();
		isLoadSliceMap.current = false;
		isRun3d.current = false;
		observerList.current.forEach(item => {
			item.disconnect();
		});
		setDicomFiles(undefined);
		observerList.current = [];
		isLoadSliceMap.current = false;
		isRunDicm.current = false;
		getRenderingEngine("3d")?.destroy();
		getRenderingEngine("360-id")?.destroy();
		getRenderingEngine("dicom-viewer")?.destroy();
		renderingEngineListRef.current[360]?.destroy();
		renderingEngineListRef.current["volume"]?.destroy();
		renderingEngineListRef.current["3d"]?.destroy();
		isRunInterView.current = false;
		// clearInterval(loadingTimer.current);
		// setLoadingPrecent(0);
		// setIsLoadingDicom(false);
		isLoadSliceMap.current = false;
		if (!isLoadingDicom) {
			dicomFileStore.interViewDicomFileList = null;
		}
		// 清空测量数据
		dicomRecordStore.recordList = [];
		annotation.state.removeAllAnnotations();
		dicomToolStore.setSelectedName("move");
		dicomWidgetStore.resetWidgetData();
	};

	const handleDicmFileUpload = async (files: FileList) => {
		if (!files.length) return;
		resetViewer();
		setIsLoadingDicom(true);
		setLoadingPrecent(0);
		loadingState();
		if (files.length <= 10) {
			alert("数据量太少，请选择其他的数据(多于10个文件)");
			setIsLoadingDicom(false);
			setLoadingPrecent(0);
			resetViewer();
			return;
		}
		const imageIds = await createImageIdsFromFiles(Array.from(files));
		if (imageIds.length > 0) {
			setDicomFiles(files);
			dicomFileStore.setDicomLocalFileList(files);

			await renderAllView();
		}

		// switchDcmDisplayMode(dicomType);
	};
	// 为每个视图创建独立的防抖变量
	const resizeTimeouts = {
		volume: null as NodeJS.Timeout | null,
		"3d": null as NodeJS.Timeout | null,
		"360": null as NodeJS.Timeout | null,
	};

	// 修改 handleResize 函数
	const handleResize = (
		renderingEngine: RenderingEngine,
		viewportInputs: PublicViewportInput[],
		viewType: "volume" | "3d" | "360" // 添加视图类型标识
	) => {
		// 获取当前视图的防抖变量
		const currentTimeout = resizeTimeouts[viewType];
		const width = viewport3d.current?.getCanvas().width;
		const height = viewport3d.current?.getCanvas().height;
		if (currentTimeout) clearTimeout(currentTimeout);
		resizeTimeouts[viewType] = setTimeout(() => {
			try {
				if (renderingEngine.hasBeenDestroyed) {
					return;
				}
				const vps = renderingEngine.getViewports();
				// 保存当前视图状态（3D视图特殊处理）
				const presentations = vps.map(vp => {
					if (vp.type === ViewportType.VOLUME_3D) {
						return {
							zoom: vp.getZoom(),
							pan: vp.getPan(),
							rotation: vp.getRotation(),
						};
					}
					return vp.getViewPresentation();
				});
				// 调整渲染引擎大小
				try {
					renderingEngine.resize(true, false);
				} catch (err) {
					console.log(111);
				}
				// 恢复视图状态
				vps.forEach((vp, idx) => {
					if (vp.type === ViewportType.VOLUME_3D) {
						const pres = presentations[idx] as any;
						vp.setZoom(pres.zoom);
						vp.setPan(pres.pan);
					} else {
						if (renderingEngineListRef.current["3d"]) {
							vp.setViewPresentation(presentations[idx]);
						}
					}
				});
				// 重新渲染
				// const canvas = viewport3d.current?.getCanvas();
				// if (canvas) {
				// 	console.log("width", width);
				// 	canvas.width = width!;
				// 	canvas.height = height!;
				// 	viewport3d.current!.render();
				// 	viewport3d.current?.resetCamera();
				// 	viewport3d.current?.resetCameraForResize();
				// }
				renderingEngine.renderViewports(viewportInputs.map(v => v.viewportId));
			} catch (error) {
				console.error("Resize error:", error);
			} finally {
				resizeTimeouts[viewType] = null;
			}
		}, 50);
	};

	function fitViewportToContainer(viewport: VolumeViewport) {
		// console.log(viewport.sHeight, viewport.sWidth);
		// const { canvas } = viewport;
		// const { clientWidth: canvasWidth, clientHeight: canvasHeight } = canvas;
		// const imagePixelWidth = viewport.sWidth;
		// const imagePixelHeight = viewport.sHeight;
		// console.log("图像像素大小:", imagePixelWidth, imagePixelHeight);
		// // 计算合适的 scale（基于像素）
		// const scaleX = canvasWidth / imagePixelWidth;
		// const scaleY = canvasHeight / imagePixelHeight;
		// const scale = Math.min(scaleX, scaleY);
		// // 设置缩放
		// viewport.setZoom(scale);
		// console.log("实际缩放:", viewport.getZoom());
		// viewport.render();
		const renderingEngine = getRenderingEngine("dicom-viewer");
		renderingEngine!.resize(true, false);
	}

	const initializeVolumeViewer = async (imageIds: string[]): Promise<PublicViewportInput[] | undefined> => {
		return new Promise(async resolve => {
			await initVolume("volume-id");

			let resizeObserver: ResizeObserver | null = null;
			// 销毁现有渲染引擎和观察器
			const re = getRenderingEngine("dicom-viewer");
			if (re) re.destroy();

			// 创建新渲染引擎
			const renderingEngine = new RenderingEngine("dicom-viewer");
			volumeRenderer.current = renderingEngine;
			if (!renderingEngine) return;

			// 定义体积ID
			const imageVolumeIds = {
				axial: "volumeAXIAL1",
				coronal: "volumeCORONAL2",
				sagittal: "volumeSAGITTAL3",
			};

			// 创建和加载体积数据
			const [axialVolume, coronalVolume, sagittalVolume] = await Promise.all([
				cache.getVolume("volume-id")!,
				cache.getVolume("volume-id")!,
				cache.getVolume("volume-id")!,
			]);

			await Promise.all([axialVolume.load(), coronalVolume.load(), sagittalVolume.load()]);

			// 获取视图容器元素
			const viewportElements = volumeViewsElementRefs.current!.map(ref => ref.current!);

			// 视图配置
			const viewportInputs = [
				{
					viewportId: "volume-AXIAL",
					type: ViewportType.ORTHOGRAPHIC,
					element: viewportElements[0],
					defaultOptions: { orientation: OrientationAxis.AXIAL },
				},
				{
					viewportId: "volume-CORONAL",
					type: ViewportType.ORTHOGRAPHIC,
					element: viewportElements[1],
					defaultOptions: { orientation: OrientationAxis.CORONAL },
				},
				{
					viewportId: "volume-SAGITTAL",
					type: ViewportType.ORTHOGRAPHIC,
					element: viewportElements[2],
					defaultOptions: { orientation: OrientationAxis.SAGITTAL },
				},
			];

			// 设置视图
			renderingEngine.setViewports(viewportInputs);

			// 设置体积到视图
			setVolumesForViewports(renderingEngine, [{ volumeId: "volume-id" }], ["volume-AXIAL"]);
			setVolumesForViewports(renderingEngine, [{ volumeId: "volume-id" }], ["volume-CORONAL"]);
			setVolumesForViewports(renderingEngine, [{ volumeId: "volume-id" }], ["volume-SAGITTAL"]);

			// 渲染视图
			renderingEngine.renderViewports(viewportInputs.map(v => v.viewportId));

			// 获取视图引用
			const vps = renderingEngine.getVolumeViewports() as VolumeViewport[];

			// 设置ResizeObserver
			resizeObserver = new ResizeObserver(() => {
				handleResize(renderingEngine, viewportInputs, "volume");
			});
			observerList.current.push(resizeObserver);

			// 为每个视图容器添加监听
			viewportElements.forEach(element => {
				resizeObserver?.observe(element);
			});

			// 添加渲染完成监听
			eventTarget.addEventListener(csCoreEvents.IMAGE_VOLUME_LOADING_COMPLETED, (e: any) => {
				resolve(viewportInputs);
				const vps = [...(renderingEngine.getVolumeViewports() as VolumeViewport[]), ...getRenderingEngine("360-id")!.getVolumeViewports()];
				vps.forEach(vp => {
					fitViewportToContainer(vp);
					// if (vp.options.orientation !== "axial") {
					// vp.setOptions({
					// 	displayArea: {
					// 		imageArea: [2.5, 2.5],
					// 		imageCanvasPoint: {
					// 			imagePoint: [0.5, 0.5],
					// 			canvasPoint: [0.5, 0.5],
					// 		},
					// 	},
					// });
					// // }
					// if (vp.options.orientation === "axial") {
					// 	vp.setOptions({
					// 		displayArea: {
					// 			imageArea: [1.5, 1.5],
					// 			imageCanvasPoint: {
					// 				imagePoint: [0.5, 0.5],
					// 				canvasPoint: [0.5, 0.5],
					// 			},
					// 		},
					// 	});
					// }
					// vp.resetCamera();
					// vp.render();
				});
			});

			dicomTypeRef.current = "volume";
			registerTools(vps, renderingEngine.id);
			return viewportInputs;
		});
	};

	const initialize3DViewer = async (imageIds: string[]): Promise<PublicViewportInput[] | undefined> => {
		if (isRun3d.current) return;
		return new Promise(async (resolve, reject) => {
			await initVolume("3d-id");
			isRun3d.current = true;

			let resizeObserver: ResizeObserver | null = null;
			if (getRenderingEngine("3d")) {
				const rd = getRenderingEngine("3d");
				rd?.destroy();
			}
			const renderingEngine = new RenderingEngine("3d");
			if (!renderingEngine) return;
			const volumeId = `3d-id`;
			const viewportId = "3dDCM";
			const volume = await volumeLoader.createAndCacheVolume(volumeId, { imageIds });
			await volume.load();
			const viewportInputs: PublicViewportInput[] = [
				{
					viewportId,
					type: ViewportType.VOLUME_3D,
					element: threeViewsElementRefs.current![0].current!,
					defaultOptions: {
						orientation: Enums.OrientationAxis.CORONAL,
					},
				},
			];
			renderingEngine.setViewports(viewportInputs);
			renderingEngine.renderViewports(viewportInputs.map(v => v.viewportId));
			const vp = renderingEngine.getViewport(viewportId) as VolumeViewport3D;
			await setVolumesForViewports(renderingEngine, [{ volumeId }], [viewportId], false);

			vp.setProperties({ preset: "CT-Bone" });
			// // @ts-ignore
			const actor = vp.getDefaultActor()?.actor;
			// const prop = actor.getProperty();

			// // 克隆一份
			// const clonedProp = clonePresetProperty(
			// 	prop,
			// 	dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[0],
			// 	dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[1]
			// );

			// 应用回 actor（以后你就改 clonedProp 就行）
			// @ts-ignore
			// actor.setProperty(clonedProp);
			applyCanvasCTFToActor(
				actor,
				dicomWidgetStore.widgetData["3d"].colorPoints,
				dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[0],
				dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[1]
			);
			applyCanvasOTFToActor(
				actor,
				dicomWidgetStore.widgetData["3d"].colorPoints,
				dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[0],
				dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[1]
			);
			var mapper = actor.getMapper();
			// @ts-ignore
			mapper!.setSampleDistance(1.4);
			setViewports(vp);
			viewport3d.current = vp;
			// @ts-ignore
			mapper!.setAutoAdjustSampleDistances(true);
			// @ts-ignore
			actor.getProperty().setScalarOpacityUnitDistance(0, 20);
			// @ts-ignore

			actor.getProperty().setInterpolationTypeToLinear();
			// @ts-ignore

			actor.getProperty().setUseGradientOpacity(0, true);
			// @ts-ignore
			actor.getProperty().setGradientOpacityMinimumValue(0, 10); // 小的梯度值可以忽略
			// @ts-ignore
			actor.getProperty().setGradientOpacityMinimumOpacity(0, 0.0);
			// @ts-ignore
			actor.getProperty().setGradientOpacityMaximumValue(0, 120);
			// @ts-ignore
			actor.getProperty().setGradientOpacityMaximumOpacity(0, 1.0);
			// @ts-ignore
			actor.getProperty().setShade(true);
			// @ts-ignore
			actor.getProperty().setAmbient(0.2);
			// @ts-ignore
			actor.getProperty().setDiffuse(0.7);
			// @ts-ignore
			actor.getProperty().setSpecular(0.3);
			// @ts-ignore
			actor.getProperty().setSpecularPower(8.0);
			// @ts-ignore

			// @ts-ignore
			vp.setBlendMode(Enums.BlendModes.AVERAGE_INTENSITY_BLEND);
			vp.setZoom(0.5);
			vp.render();

			dicomTypeRef.current = "3d";
			viewport3d.current = vp;
			registerTools(vp, renderingEngine.id);
			attrChange({ type: "crop" });
			resizeObserver = new ResizeObserver(() => {
				handleResize(renderingEngine, viewportInputs, "3d");
			});
			resolve(viewportInputs);
			observerList.current.push(resizeObserver);

			threeViewsElementRefs.current.forEach(el => {
				// 为每个视图容器添加监听
				resizeObserver?.observe(el.current!);
			});

			return viewportInputs;
		});
	};
	const initialize360Viewer = async (imageIds: string[]): Promise<PublicViewportInput[] | undefined> => {
		return new Promise(async resolve => {
			await initVolume("360-id");

			let resizeObserver: ResizeObserver | null = null;
			const renderEngine = getRenderingEngine("360-id");
			if (renderEngine) {
				renderEngine.destroy();
			}
			const renderingEngine = new RenderingEngine("360-id");
			if (!renderingEngine) return;
			const imageVolumeIds = {
				axial: "volumeAXIAL",
				coronal: "volumeCORONAL",
				sagittal: "volumeSAGITTAL",
			};

			const [axialVolume, coronalVolume, sagittalVolume] = await Promise.all([
				cache.getVolume("360-id")!,
				cache.getVolume("360-id")!,
				cache.getVolume("360-id")!,
			]);
			// 获取视图容器元素
			const viewportElements = overallViewsElementRefs.current!.map(ref => ref.current!);
			// 视图配置
			const viewportInputs = [
				{
					viewportId: "360-AXIAL",
					type: ViewportType.ORTHOGRAPHIC,
					element: overallViewsElementRefs.current![0].current!,
					defaultOptions: { orientation: OrientationAxis.AXIAL },
				},
				{
					viewportId: "360-CORONAL",
					type: ViewportType.ORTHOGRAPHIC,
					element: overallViewsElementRefs.current![1].current!,
					defaultOptions: { orientation: OrientationAxis.CORONAL },
				},
				{
					viewportId: "360-SAGITTAL",
					type: ViewportType.ORTHOGRAPHIC,
					element: overallViewsElementRefs.current![2].current!,
					defaultOptions: { orientation: OrientationAxis.SAGITTAL },
				},
			];

			renderingEngine.setViewports(viewportInputs);

			// 分别将 3 个 volume 分配到不同 viewport
			setVolumesForViewports(renderingEngine, [{ volumeId: "360-id" }], ["360-AXIAL"]);
			setVolumesForViewports(renderingEngine, [{ volumeId: "360-id" }], ["360-CORONAL"]);
			setVolumesForViewports(renderingEngine, [{ volumeId: "360-id" }], ["360-SAGITTAL"]);

			renderingEngine.renderViewports(viewportInputs.map(v => v.viewportId));

			// 获取 viewport 引用
			const vps = renderingEngine.getVolumeViewports() as VolumeViewport[];

			resizeObserver = new ResizeObserver(() => {
				handleResize(renderingEngine, viewportInputs, "360");
			});

			observerList.current.push(resizeObserver);

			viewportElements.forEach(el => {
				resizeObserver!.observe(el);
			});

			const sliceGen = _.throttle((e: any) => {
				if (!e.detail.viewport.id.includes("360")) return;
				const viewport = e.detail.viewport;
				let index = 0;
				if (viewport.id === "360-AXIAL") {
					index = 0;
				} else if (viewport.id === "360-CORONAL") {
					index = 1;
				} else {
					index = 2;
				}

				rulerScaleMap.current[index] = viewport.getZoom();
				let sliceData: any;
				sliceData = e.detail.currentStepIndex;
				if (!sliceData) return;
				// if (viewport.id === "360-AXIAL") {
				// 	setSliceMap(prev => {
				// 		return {
				// 			...prev,
				// 			K: sliceData,
				// 		};
				// 	});
				// } else if (viewport.id === "360-CORONAL") {
				// 	setSliceMap(prev => {
				// 		return {
				// 			...prev,
				// 			J: sliceData,
				// 		};
				// 	});
				// } else if (viewport.id === "360-SAGITTAL") {
				// 	setSliceMap(prev => {
				// 		return {
				// 			...prev,
				// 			I: sliceData,
				// 		};
				// 	});
				// }
			}, 20);
			eventTarget.addEventListener(csCoreEvents.VOLUME_VIEWPORT_SCROLL, sliceGen);
			resolve(viewportInputs);
			setSliceMap(sliceMap);
			dicomTypeRef.current = "360";
			registerTools(vps, renderingEngine.id);
			const stackScrollTool = ToolGroupManager.getToolGroup(toolGroupIdMap[360])?.getToolInstance("StackScroll");
			stackScrollTool.setConfiguration({
				loop: true,
			});
		});
	};

	const loadingState = () => {
		let num = 0;
		const run = () => {
			num++;
			setLoadingPrecent(num);
		};

		const timer = setInterval(
			() => {
				if (num < 99) {
					run();
				} else {
					num = 99;
					clearInterval(timer);
				}
			},
			Math.max(Math.min(Math.floor((dicomFiles?.length || 0) / 2), 1000), 200)
		);
		loadingTimer.current = timer;
	};

	const renderAllView = async () => {
		console.log("开始加载");
		if (dicomTypeRef.current === "3d") await initialize3DViewer(dicmFiles.current);
		await initialize360Viewer(dicmFiles.current);
		await initializeVolumeViewer(dicmFiles.current);
		if (dicomType === "volume") {
			// @ts-ignore
			setViewports(getRenderingEngine("dicom-viewer").getViewports());
			// @ts-ignore
		} else if (dicomType === "360") {
			// @ts-ignore
			setViewports(getRenderingEngine("360-id")?.getViewports());
		} else {
			// @ts-ignore
			setViewports(getRenderingEngine("3d")?.getViewports());
		}
		if (fileInputRef.current) {
			fileInputRef.current.value = "";
		}
		dicomTypeRef.current = dicomType;

		isRunDicm.current = true;
		if (isRunInterView.current && isRunDicm.current) {
			setIsLoadingDicom(false);
			setLoadingPrecent(0);
			clearInterval(loadingTimer.current);
			isLoadSliceMap.current = false;
		}

		const vps = getRenderingEngine("dicom-viewer")!.getVolumeViewports();
		initSliceThicknessSlider(vps);
		vps.forEach(vp => {
			// vp.setZoom(0.8);
			vp.resetCamera();
			vp.render();
		});
		let nextSliceMap = {};
		const viewports = getRenderingEngine("360-id")!.getViewports();
		viewports.forEach((vp, index) => {
			const numSlices = vp.getNumberOfSlices();
			const midSlice = Math.floor(numSlices / 2);

			if (index === 0) {
				nextSliceMap = { ...nextSliceMap, K: midSlice };
			} else if (index === 1) {
				nextSliceMap = { ...nextSliceMap, J: midSlice };
			} else if (index === 2) {
				nextSliceMap = { ...nextSliceMap, I: midSlice };
			}
			vp.resetCamera();
			vp.render();
		});

		setSliceMap(prev => ({ ...prev, ...nextSliceMap }));
	};

	const registerTools = (viewportInputs: typeof viewports, reId: string = renderingEngineId) => {
		if (Array.isArray(viewportInputs) && viewportInputs.length === 0) return;
		setCurrentToolGroupId(toolGroupIdMap[dicomTypeRef.current]);
		let toolGroup = ToolGroupManager.getToolGroup(toolGroupIdMap[dicomTypeRef.current]);
		setSelectedName("move");
		const vps = Array.isArray(viewportInputs) ? viewportInputs : [viewportInputs];
		const clearToolGroupViewports = () => {
			// 清空绑定的视图
			vps.forEach(v => {
				toolGroup!.removeViewports(reId, v.id);
			});
		};

		// 如果不是第一次注册工具组
		if (toolGroup) {
			// 任需要重新绑定视图
			clearToolGroupViewports();
			vps.forEach(v => toolGroup!.addViewport(v.id, reId));
			console.log("重新绑定视图");
			return;
		}

		const manager: IAnnotationManager = {
			...annotation.state.getAnnotationManager(),
			getGroupKey(annotationGroupSelector: any) {
				const el = getEnabledElement(annotationGroupSelector);
				const key = el?.viewportId;
				if (!groupIdMap.has(key)) {
					groupIdMap.set(key, Date.now().toString());
					return groupIdMap.get(key);
				}
				return groupIdMap.get(key);
			},
		};
		annotation.state.setAnnotationManager(manager);
		toolGroup = ToolGroupManager.createToolGroup(toolGroupIdMap[dicomTypeRef.current]);
		// 重新注册工具组
		if (!toolGroup) return;
		// 绑定视图
		clearToolGroupViewports();
		vps.forEach(v => toolGroup!.addViewport(v.id, reId));

		clearToolPassive(DICOM_TOOLS, toolGroup);
		DICOM_TOOLS.forEach(toolInfo => {
			addTool(toolInfo.tool);
			if (!toolInfo.defaultEnabled) {
				toolGroup!.addTool(toolInfo.tool.toolName);
			} else {
				toolGroup!.addTool(toolInfo.tool.toolName);
			}
		});

		// 注册了3d视图的工具
		if (vps[0].id === "3dDCM") {
			clearToolPassive(DICOM_TOOLS, toolGroup);
			addTool(TrackballRotateTool);
			addTool(ZoomTool);
			addTool(PanTool);
			addTool(VolumeCroppingControlTool);
			addTool(VolumeCroppingTool);
			toolGroup.addTool(TrackballRotateTool.toolName);

			toolGroup.setToolDisabled(WindowLevelTool.toolName);

			toolGroup.setToolActive(TrackballRotateTool.toolName, {
				bindings: [
					{
						mouseButton: csToolsEnums.MouseBindings.Primary,
					},
				],
			});
			toolGroup.setToolConfiguration(TrackballRotateTool.toolName, {
				rotateSampleDistanceFactor: 10,
				rotateIncrementDegrees: 3,
			});
			toolGroup.addTool(ZoomTool.toolName);
			toolGroup.setToolActive(ZoomTool.toolName, {
				bindings: [
					{
						mouseButton: csToolsEnums.MouseBindings.Wheel,
					},
				],
			});
			toolGroup.addTool(PanTool.toolName);
			toolGroup.setToolActive(PanTool.toolName, {
				bindings: [
					{
						mouseButton: csToolsEnums.MouseBindings.Primary,
						modifierKey: csToolsEnums.KeyboardBindings.Alt,
					},
				],
			});

			// 注册裁剪工具
			toolGroup.addTool(VolumeCroppingTool.toolName, {});

			toolGroup.setToolConfiguration(VolumeCroppingTool.toolName, {
				showCornerSpheres: false,
				showHandles: false,
				initialCropFactor: 0,
				sphereColors: {
					SAGITTAL: [1.0, 1.0, 0.0], // Yellow for sagittal (X-axis) spheres
					CORONAL: [0.0, 1.0, 0.0], // Green for coronal (Y-axis) spheres
					AXIAL: [1.0, 0.0, 0.0], // Red for axial (Z-axis) spheres
					CORNERS: [0.0, 0.0, 1.0], // Blue for corner spheres
				},
				sphereRadius: 10,
				grabSpherePixelDistance: 25,
			});

			toolGroup.setToolActive(VolumeCroppingTool.toolName);
			const cropTool = toolGroup.getToolInstance(VolumeCroppingTool.toolName);
			cropTool.setHandlesVisible(false);
			// viewport3d.current!.render();
			// toolGroup.addTool(VolumeCroppingControlTool.toolName);

			console.log("注册了3d视图的工具", toolGroupIdMap[dicomTypeRef.current]);
			return;
		}
		// 其他视图的工具
		toolGroup.setToolActive(PanTool.toolName, {
			bindings: [
				{
					mouseButton: csToolsEnums.MouseBindings.Primary,
				},
			],
		});

		toolGroup.setToolActive(WindowLevelTool.toolName, {
			bindings: [
				{
					mouseButton: csToolsEnums.MouseBindings.Primary,
					modifierKey: csToolsEnums.KeyboardBindings.Alt,
				},
			],
		});
		toolGroup.setToolActive(StackScrollTool.toolName, {
			bindings: [{ mouseButton: csToolsEnums.MouseBindings.Wheel }],
		});

		toolGroup.setToolActive(PlanarRotateTool.toolName, {
			bindings: [
				{
					mouseButton: csToolsEnums.MouseBindings.Primary,
					modifierKey: csToolsEnums.KeyboardBindings.Shift,
				},
			],
		});

		console.log("成功注册工具组..." + toolGroupIdMap[dicomTypeRef.current]);
	};

	const initDicmApp = () => {
		// if (isCornerstoneInitialized()) return;
		coreInit({
			gpuTier: { tier: 4 },
			rendering: {
				useCPURendering: false,
				preferSizeOverAccuracy: false,
				strictZSpacingForVolumeViewport: true,
				renderingEngineMode: "contextPool",
				webGlContextCount: 4,
			},
			debug: {
				statsOverlay: false,
			},
		});
		dicomImageLoaderInit();
		toolsInit();

		renderingEngineListRef.current["volume"] = new RenderingEngine(renderingEngineId + 1);
		renderingEngineListRef.current["360"] = new RenderingEngine(renderingEngineId + 2);
		renderingEngineListRef.current["3d"] = new RenderingEngine(renderingEngineId + 3);
		renderingEngine.current = renderingEngineListRef.current["3d"];
		console.log("dcm组件已初始化");
	};

	// UI 交互处理
	const uploadDicmFile = () => fileInputRef.current?.click();
	const clickArea = (e: React.MouseEvent<HTMLDivElement>) => {
		const index = elementRefs.current!.findIndex(ref => ref.current === e.currentTarget);
		if (index !== -1) {
			selectedAreaIndexRef.current = index;
			setSelectedAreaIndex(index);
		}
	};

	const onDicomTypeChange = (value: DicmDisplayModeType) => {
		setDicomType(value);
		dicomTypeRef.current = value;
		switch (value) {
			case "volume":
				elementRefs.current = volumeViewsElementRefs.current;
				break;
			case "360":
				elementRefs.current = overallViewsElementRefs.current;
				break;
			case "3d":
				elementRefs.current = threeViewsElementRefs.current;
				break;
		}
		switchDcmDisplayMode(value);
	};

	async function switchDcmDisplayMode(targetMode: DicmDisplayModeType) {
		if (!renderingEngine) return;
		if (dicmFiles.current.length === 0) return;
		// @ts-ignore
		if (targetMode === "volume") {
			const vps = getRenderingEngine("dicom-viewer")!.getVolumeViewports();
			// @ts-ignore
			setViewports(vps);
		} else {
			if (targetMode === "3d") {
				await initialize3DViewer(dicmFiles.current);
				// @ts-ignore
				let vps = getRenderingEngine("3d")?.getViewports();
				// @ts-ignore
				setViewports(vps);
			} else if (targetMode === "360") {
				let vps = getRenderingEngine("360-id")?.getVolumeViewports();
				// @ts-ignore
				setViewports(vps);
			}
		}

		setCurrentToolGroupId(toolGroupIdMap[targetMode]);
		setSelectedName("move");
		// @ts-ignore

		// const modeMap = {
		// 	volume: async () => {
		// 		await initializeVolumeViewer(dicmFiles.current)!;
		// 	},
		// 	"3d": async () => {
		// 		await initialize3DViewer(dicmFiles.current)!;
		// 	},
		// 	"360": async () => {
		// 		await initialize360Viewer(dicmFiles.current)!;
		// 	},
		// };
		// await initVolume();
		// await (modeMap[targetMode] && modeMap[targetMode]());
	}

	let currentClipping = {
		x: { min: null as number | null, max: null as number | null },
		y: { min: null as number | null, max: null as number | null },
		z: { min: null as number | null, max: null as number | null },
	};

	// 更改dicm图像属性
	function attrChange(data: any) {
		// 如果视图为空 则直接返回
		if (Array.isArray(viewports) && !viewports.length) {
			if (!viewport3d.current) return;
		}
		// if (!viewport3d.current) return;

		const { value, type, index } = data;
		let actor = null;

		const controlPoints: any[] = value;
		const minPixel = dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[0];
		const maxPixel = dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[1];
		switch (type) {
			case "slabThickness":
				if (!Array.isArray(viewports)) return;
				viewports[index].setBlendMode(Enums.BlendModes.MAXIMUM_INTENSITY_BLEND);
				viewports[index].setSlabThickness(value);
				viewports[index].render();
				break;
			case "voi":
				if (!Array.isArray(viewports)) return;
				const p0 = data.value.p0 || 0;
				const p2 = data.value.p2 || 0;
				if (p0 === p2) return;
				viewports.forEach((vp: VolumeViewport) => {
					vp.setProperties({
						voiRange: {
							lower: p0 + 0.1,
							upper: p2 + 0.1,
						},
					});
					vp.render();
				});
				break;
			case "windowLevel":
				if (!Array.isArray(viewports)) return;
				if (!viewports[selectedAreaIndex]) return;

				viewports.forEach((vp: VolumeViewport) => {
					vp.setProperties({
						voiRange: {
							lower: value.p0 - 0.1,
							upper: value.p2 + 0.1,
						},
					});
					vp.render();
				});

				break;
			case "samplingDistance":
				if (!Array.isArray(viewports)) return;
				actor = viewport3d.current!.getDefaultActor().actor;
				// @ts-ignore
				var mapper = actor.getMapper();
				// @ts-ignore
				mapper!.setSampleDistance(value);
				viewport3d.current!.render();
				break;
			case "ambientLight":
				if (!Array.isArray(viewports)) return;
				actor = viewport3d.current!.getDefaultActor().actor;
				// @ts-ignore
				actor.getProperty().setAmbient(value);
				viewport3d.current!.render();
				break;
			case "diffusedLight":
				if (!Array.isArray(viewports)) return;
				actor = viewport3d.current!.getDefaultActor().actor;
				// @ts-ignore
				actor.getProperty().setDiffuse(value);
				viewport3d.current!.render();
				break;
			case "definition":
				if (!Array.isArray(viewports)) return;
				const sizeMap = {
					smooth: { factor: 0.2 }, // 极低质量，最流畅
					normal: { factor: 1 }, // 默认
					high: { factor: 2.5 }, // 高清（明显更清晰）
				};

				const canvas: HTMLCanvasElement | undefined = viewport3d.current?.getCanvas?.();
				if (!canvas) return;

				// 父容器 CSS 大小（你的宽度固定 500，高度自适应）
				const parentRect = canvas.parentElement!.getBoundingClientRect();
				const cssW = Math.round(parentRect.width); // 500
				const cssH = Math.round(parentRect.height);

				const qualityFactor = (sizeMap as any)[value]?.factor ?? 1;
				const dpr = window.devicePixelRatio || 1;

				// 保持视觉尺寸不变（CSS）
				canvas.style.width = `${cssW}px`;
				canvas.style.height = `${cssH}px`;

				// 只改物理像素：cssSize * DPR * qualityFactor
				canvas.width = Math.max(1, Math.round(cssW * dpr * qualityFactor));
				canvas.height = Math.max(1, Math.round(cssH * dpr * qualityFactor));

				// 触发重绘（最简单可靠）
				viewport3d.current?.render?.();
				break;
			case "crop":
				const actorEntry = viewport3d.current!.getActors()[0];
				if (!actorEntry || !actorEntry.actor) return;

				actor = actorEntry.actor;
				mapper = actor.getMapper();
				if (!mapper) return;

				// @ts-ignore
				const bounds = actor.getBounds(); // [xMin, xMax, yMin, yMax, zMin, zMax]
				const [xmin, xmax, ymin, ymax, zmin, zmax] = bounds;
				if (currentClipping.x.min === null) {
					currentClipping.x.min = xmin;
					currentClipping.x.max = xmax;
					currentClipping.y.min = ymin;
					currentClipping.y.max = ymax;
					currentClipping.z.min = zmin;
					currentClipping.z.max = zmax;
				}
				// // 默认情况下全部使用之前的值
				// let newXmax = xmin + (xmax - xmin) * (1 - dicomWidgetStore.widgetData["3d"].x.value / 100);
				// let newYmax = ymin + (ymax - ymin) * (1 - dicomWidgetStore.widgetData["3d"].y.value / 100);
				// let newZmax = zmin + (zmax - zmin) * (1 - dicomWidgetStore.widgetData["3d"].z.value / 100);
				// 更新某一轴
				if (index === 0) {
					currentClipping.x.max = xmin + (xmax - xmin) * (1 - value / dicomWidgetStore.widgetData["3d"].x.max);
				} else if (index === 1) {
					currentClipping.y.max = ymin + (ymax - ymin) * (1 - value / dicomWidgetStore.widgetData["3d"].y.max);
				} else if (index === 2) {
					currentClipping.z.max = zmin + (zmax - zmin) * (1 - value / dicomWidgetStore.widgetData["3d"].z.max);
				}

				const toolGroup = ToolGroupManager.getToolGroup(toolGroupIdMap["3d"]);
				if (!toolGroup) return;
				const croppingTool = toolGroup.getToolInstance(VolumeCroppingTool.toolName);
				const cx = (currentClipping.x.min! + currentClipping.x.max!) / 2;
				const cy = (currentClipping.y.min! + currentClipping.y.max!) / 2;
				const cz = (currentClipping.z.min! + currentClipping.z.max!) / 2;

				croppingTool.originalClippingPlanes = [
					{ normal: [1, 0, 0], origin: [currentClipping.x.min!, cy, cz] },
					{ normal: [-1, 0, 0], origin: [currentClipping.x.max!, cy, cz] },

					{ normal: [0, 1, 0], origin: [cx, currentClipping.y.min!, cz] },
					{ normal: [0, -1, 0], origin: [cx, currentClipping.y.max!, cz] },

					{ normal: [0, 0, 1], origin: [cx, cy, currentClipping.z.min!] },
					{ normal: [0, 0, -1], origin: [cx, cy, currentClipping.z.max!] },
				];

				croppingTool._updateClippingPlanes(viewport3d.current);

				viewport3d.current!.render();

				break;
			case "color":
				actor = viewport3d.current!.getDefaultActor().actor;
				mapper = actor.getMapper();
				applyCanvasCTFToActor(actor, value, minPixel, maxPixel);
				viewport3d.current!.render();
				break;
			case "colorOpacity":
				// 确保获取到有效的actor
				actor = viewport3d.current!.getDefaultActor()?.actor;
				if (!actor) return;
				applyCanvasOTFToActor(actor, controlPoints, minPixel, maxPixel);

				viewport3d.current!.render();
				break;
			case "colorSelect":
				// 确保获取到有效的actor
				actor = viewport3d.current!.getDefaultActor()?.actor;
				if (!actor) return;

				applyCanvasCTFToActor(actor, dicomWidgetStore.widgetData["3d"].colorPoints, minPixel, maxPixel);
				viewport3d.current!.render();
		}
	}

	const handleToolClick = (toolType: string) => {};

	useEffect(() => {
		initDicmApp();
		return () => {
			getRenderingEngine("3d")?.destroy();
			observerList.current.forEach(observer => observer.disconnect());
			renderingEngineListRef.current["volume"]?.destroy();
			renderingEngineListRef.current["360"]?.destroy();
			renderingEngineListRef.current["3d"]?.destroy();
			wadouri.dataSetCacheManager.purge();
			ToolGroupManager.destroyToolGroup(toolGroupIdMap[dicomType]);
			cache.purgeCache();
			resetViewer();
		};
	}, []);

	const onSliderChange = (index: number, value: number) => {
		const viewports = volumeRenderer.current?.getViewports();
		const newSliderValue = [...sliderValue];
		newSliderValue[index].value = value;
		// setSliderValue(newSliderValue);
		const vp = Array.isArray(viewports) ? viewports[index] : viewports;
		utilities.jumpToSlice(vp!.element, {
			imageIndex: value,
			debounceLoading: true,
		});
		vp!.render();
	};

	function initSliceThicknessSlider(viewports: IVolumeViewport[]) {
		if (isLoadSliceMap.current) return;
		isLoadSliceMap.current = true;
		console.log("初始化滚动条");
		// 1. 初始化 sliderValue`
		const initialSliderValue = viewports.map(viewport => ({
			min: 0,
			max: viewport.getNumberOfSlices(),
			value: viewport.getCurrentImageIdIndex(),
		}));
		setSliderValue(initialSliderValue);
		initialSliderValue.forEach((data, index) => {
			if (index === 0) {
				dicomWidgetStore.widgetData.volume.x.min = data.min;
				dicomWidgetStore.widgetData.volume.x.max = data.max;
				dicomWidgetStore.widgetData.volume.x.value = 1;
				dicomWidgetStore.widgetData[360].x.min = data.min;
				dicomWidgetStore.widgetData[360].x.max = data.max;
				dicomWidgetStore.widgetData[360].x.value = 1;
				dicomWidgetStore.widgetData["3d"].x.min = data.min;
				dicomWidgetStore.widgetData["3d"].x.max = data.max;
				dicomWidgetStore.widgetData["3d"].x.value = 1;
			} else if (index === 1) {
				dicomWidgetStore.widgetData.volume.y.min = data.min;
				dicomWidgetStore.widgetData.volume.y.max = data.max;
				dicomWidgetStore.widgetData.volume.y.value = 1;
				dicomWidgetStore.widgetData[360].y.min = data.min;
				dicomWidgetStore.widgetData[360].y.max = data.max;
				dicomWidgetStore.widgetData[360].y.value = 1;
				dicomWidgetStore.widgetData["3d"].y.min = data.min;
				dicomWidgetStore.widgetData["3d"].y.max = data.max;
				dicomWidgetStore.widgetData["3d"].y.value = 1;
			} else if (index === 2) {
				dicomWidgetStore.widgetData.volume.z.min = data.min;
				dicomWidgetStore.widgetData.volume.z.max = data.max;
				dicomWidgetStore.widgetData.volume.z.value = 1;
				dicomWidgetStore.widgetData[360].z.min = data.min;
				dicomWidgetStore.widgetData[360].z.max = data.max;
				dicomWidgetStore.widgetData[360].z.value = 1;
				dicomWidgetStore.widgetData["3d"].z.min = data.min;
				dicomWidgetStore.widgetData["3d"].z.max = data.max;
				dicomWidgetStore.widgetData["3d"].z.value = 1;
			}
		});
		let currentIndex: any = null;

		// 2. 防抖函数（避免频繁更新）
		const debouncedUpdate = _.throttle((index: number, imageIndex: number) => {
			setSliderValue(prev => {
				const newValue = [...prev];
				newValue[index].value = imageIndex;
				return newValue;
			});
		}, 100);

		// 3. 绑定事件监听器
		const listeners: (() => void)[] = [];
		const handleImageRendered = (e: any) => {
			if (!e.detail.viewport.id.includes("volume")) return;
			const viewport = e.detail.viewport;
			let sliceData: ImageSliceData | null = null;
			// console.log(viewport);
			try {
				sliceData = utilities.getImageSliceDataForVolumeViewport(viewport);
			} catch {}
			if (!sliceData) return;
			if (currentIndex === selectedAreaIndexRef.current) {
				currentIndex = selectedAreaIndexRef.current;
			}

			const indexMap = {
				"volume-AXIAL": 0,
				"volume-SAGITTAL": 2,
				"volume-CORONAL": 1,
			};
			// @ts-ignore
			debouncedUpdate(indexMap[viewport.id], sliceData!.imageIndex); // 使用防抖更新
		};

		eventTarget.addEventListener(csCoreEvents.VOLUME_VIEWPORT_SCROLL, handleImageRendered);
		listeners.push(() => {
			eventTarget?.removeEventListener(csCoreEvents.VOLUME_VIEWPORT_SCROLL, handleImageRendered);
		});

		// 4. 清理监听器（防止内存泄漏）
		return () => {
			listeners.forEach(cleanup => cleanup());
			debouncedUpdate.cancel(); // 清理防抖函数
		};
	}

	useEffect(() => {
		const imageBoxElements = document.getElementsByClassName(styles["image-box"]);
		const imageBoxElementsArr = Array.from(imageBoxElements);
		imageBoxElementsArr.forEach(imageBoxElement => {
			const sliderBarElement = imageBoxElement.getElementsByClassName("ant-slider-handle")?.[0];
			const sliderTextBoxElement = imageBoxElement.getElementsByClassName("slider-text-box")?.[0];
			if (sliderBarElement && sliderTextBoxElement) {
				sliderBarElement.appendChild(sliderTextBoxElement);
			}
		});

		// 设置360交叉视图slice
		// 设置默认slice为一半
		console.log(1111);
		if (Array.isArray(viewports) && dicomTypeRef.current === "360") {
			let nextSliceMap = {};
			viewports.forEach((vp, index) => {
				const numSlices = vp.getNumberOfSlices();
				const midSlice = Math.floor(numSlices / 2);

				if (index === 0) {
					nextSliceMap = { ...nextSliceMap, K: midSlice };
				} else if (index === 1) {
					nextSliceMap = { ...nextSliceMap, J: midSlice };
				} else if (index === 2) {
					nextSliceMap = { ...nextSliceMap, I: midSlice };
				}
			});

			setSliceMap(prev => ({ ...prev, ...nextSliceMap }));
		}
	}, [dicomType, viewports]);

	const updateDicomSize = useCallback(() => {
		if (dicomBoxRef.current) {
			const dicomBoxWidth = dicomBoxRef.current.clientWidth || 0;
			const dicomBoxHeight = dicomBoxRef.current.clientHeight || 0;
			setIsVertical(dicomBoxWidth < dicomBoxHeight);
		}
	}, []);

	// 使用useMemo缓存防抖函数
	const debouncedUpdateDicomSize = useMemo(() => debounce(updateDicomSize, 300), [updateDicomSize]);
	// 使用useRef存储防抖函数
	const debouncedUpdateDicomSizeRef = useRef(debounce(updateDicomSize, 300));

	const changeDicomSlice = _.debounce(
		(posIndex: number, value: number) => {
			const posIndexMap = [2, 1, 0];
			// 对于360模式，直接从renderingEngine获取viewports
			if (dicomTypeRef.current === "360") {
				const vps = getRenderingEngine("360-id")!.getVolumeViewports();
				const vp = vps[posIndexMap[posIndex]];
				utilities.jumpToSlice(vp.element, {
					imageIndex: value,
					debounceLoading: true,
				});
				if (posIndex === 0) {
					sliceMap.K = value;
					// setSliceMap(prev => ({ ...prev, K: value }));
				} else if (posIndex === 1) {
					sliceMap.J = value;
					// setSliceMap(prev => ({ ...prev, J: value }));
				} else if (posIndex === 2) {
					sliceMap.I = value;
					// setSliceMap(prev => ({ ...prev, I: value }));
				}
				vp.render();
				return;
			}
		},

		5
	);

	useEffect(() => {
		smoothScrollToTop();

		updateDicomSize();
		window.addEventListener("resize", updateDicomSize);

		const currentRef = debouncedUpdateDicomSizeRef.current;
		return () => {
			window.removeEventListener("resize", updateDicomSize);
			currentRef.cancel();

			// 页面卸载时重置相关的一些数据
			setInterViewDicomFileList(null);
			console.log("页面卸载时重置相关一些数据");
			resetViewer();
		};
	}, []);

	const onCollapsibleClick = () => {
		// debouncedUpdateDicomSize(); // 现在会正确防抖
		debouncedUpdateDicomSizeRef.current(); // 正确调用防抖函数
	};

	async function render() {
		if (dicomFileStore.interViewDicomFileList?.length && dicomFileStore.interViewDicomFileList?.length <= 10) {
			alert("数据量太少，请选择其他的数据(多于10个文件)");
			resetViewer();
			return;
		}
		// @ts-ignore
		const imageId = await createImageIdsFromFiles([...dicomFileStore.interViewDicomFileList]);

		if (dicomTypeRef.current === "3d") await initialize3DViewer(imageId);
		await initialize360Viewer(imageId);
		await initializeVolumeViewer(imageId);
		dicomTypeRef.current = dicomType;
		// @ts-ignore
		if (dicomType === "volume") {
			// @ts-ignore
			setViewports(getRenderingEngine("dicom-viewer").getViewports());
		} else if (dicomType === "3d") {
			// @ts-ignore
			setViewports(getRenderingEngine("3d")?.getViewports());
		} else {
			// @ts-ignore
			setViewports(getRenderingEngine("360-id")?.getViewports());
		}
		if (fileInputRef.current) {
			fileInputRef.current.value = "";
		}
		isRunDicm.current = true;
		if (isRunDicm.current && isRunInterView.current) {
			setIsLoadingDicom(false);
			setLoadingPrecent(0);
			clearInterval(loadingTimer.current);
			isLoadSliceMap.current = false;
		}

		const vps = getRenderingEngine("dicom-viewer")!.getVolumeViewports();
		initSliceThicknessSlider(vps);
		dicomTypeRef.current = dicomType;
		let nextSliceMap = {};
		const viewports = getRenderingEngine("360-id")!.getViewports();
		viewports.forEach((vp, index) => {
			const numSlices = vp.getNumberOfSlices();
			const midSlice = Math.floor(numSlices / 2);
			if (index === 0) {
				nextSliceMap = { ...nextSliceMap, K: midSlice };
			} else if (index === 1) {
				nextSliceMap = { ...nextSliceMap, J: midSlice };
			} else if (index === 2) {
				nextSliceMap = { ...nextSliceMap, I: midSlice };
			}
		});

		const viewportList = [...getRenderingEngine("dicom-viewer")?.getVolumeViewports()!, ...getRenderingEngine("360-id")?.getVolumeViewports()!];
		viewportList.forEach(vp => {
			// fitViewportToContainer(vp);
		});

		setSliceMap(prev => ({ ...prev, ...nextSliceMap }));
	}

	// 监听vtk图像加载
	useEffect(() => {
		if (!dicomFileStore.interViewDicomFileList?.length) return;

		resetViewer();
		dicomFileStore.setDicomLocalFileList(dicomFileStore.interViewDicomFileList);
		render();
	}, [dicomFileStore.interViewDicomFileList]);

	useEffect(() => {}, [selectedAreaIndex]);

	return (
		<div className={styles["dicom-box"]}>
			<Layout className={styles["dicom-layout"]}>
				<Header className={styles["header-box"]}>
					<HeaderContent
						selectedAreaIndex={selectedAreaIndex}
						currentToolGroupId={currentToolGroupId}
						viewports={viewports}
						onDicomTypeChange={onDicomTypeChange}
						handleToolClick={handleToolClick}
					/>
				</Header>

				<Layout className={styles["dicom-inner-layout"]}>
					<Content className={styles["content-box"]}>
						{/* <div className={styles["view-box"]}>
                            <ShowDicom showPublicDicomRef={showPublicDicomRef} showPrivateDicomRef={showPrivateDicomRef} />
                            
                            <input
                                ref={fileInputRef}
                                type="file"
                                multiple
                                accept=".dcm"
                                hidden
                                onChange={e => e.target.files && handleDicmFileUpload(e.target.files)}
                                {...{ webkitdirectory: "true" }}
                            />
                            <Button shape="round" onClick={uploadDicmFile} disabled={isLoadingDicom} className={styles["local-preview-btn"]}>
                                {t("dicom.preview_file")}
                            </Button>
                        </div> */}

						<div className={styles["view-container"]}>
							<ShowDicom fileInputRef={fileInputRef} handleDicmFileUpload={handleDicmFileUpload} />
						</div>

						{/* 根据dicomType条件渲染对应的视图 */}
						<div
							ref={dicomBoxRef}
							className={styles["dicom-container"]}
							style={{
								visibility: dicomType === "volume" ? "visible" : "hidden",
							}}
						>
							<Flex
								vertical={
									isVertical
									// (deviceSizeName === DEVICE_SIZE_NAME.tablet_size || deviceSizeName === DEVICE_SIZE_NAME.mobile_size) &&
									// deviceHeight > deviceWidth
								}
								justify="space-between"
								align="center"
								className={styles["dicom-flex-container"]}
							>
								{volumeViewsElementRefs.current.map((ref, i) => (
									<div key={`volume-${i}`} className={cs(styles["image-box"], selectedAreaIndex === i && styles["active"])}>
										<div
											className={cs(styles["image-container"])}
											onClick={clickArea}
											ref={ref} // 直接绑定ref
										/>
										<div className={styles["slider-box"]}>
											<Slider
												tooltip={{ open: false }}
												onChange={value => onSliderChange(i, value)}
												vertical
												value={sliderValue[i].value}
												min={sliderValue[i].min}
												max={sliderValue[i].max}
												className={styles["slider-container"]}
											/>
											<div
												className="slider-text-box"
												style={{
													position: "relative",
													zIndex: "9",
													width: "100%",
													height: "100%",
													pointerEvents: "none",
													overflow: "hidden",
												}}
											>
												<p
													style={{
														position: "absolute",
														top: "50%",
														left: "50%",
														transform: "translate(-50%, -50%)",
														fontSize: "14px",
														writingMode: "vertical-rl",
														pointerEvents: "none",
														zIndex: "1",
													}}
												>{`${sliderValue[i].value}/${sliderValue[i].max}`}</p>
											</div>
										</div>
									</div>
								))}
							</Flex>
						</div>

						<div
							className={styles["dicom-360-container"]}
							style={{
								visibility: dicomType === "360" ? "visible" : "hidden",
							}}
						>
							{overallViewsElementRefs.current.map((ref, index) => (
								<div className={cs(styles["dicom-360-box"])} key={index}>
									<div className={styles[`urler-container${index + 1}`]}>
										<Ruler90 scale={rulerScaleMap.current[index]} />
									</div>
									<div
										onClick={clickArea}
										key={`360-${index}`}
										className={cs(styles["dicom-360-box"], styles[`dicom-360-box${index + 1}`])}
										style={{ height: "100%", width: "100%" }}
									>
										<div style={{ height: "100%" }} ref={ref} className={cs(styles["dicom-360-box-inner"])}></div>
									</div>
								</div>
							))}
							<div onClick={clickArea} className={cs(styles["dicom-360-box"], styles[`dicom-360-box${4}`])}>
								<InterView
									onLoadEnd={() => {
										isRunInterView.current = true;
										if (isRunInterView.current && isRunDicm.current) {
											setIsLoadingDicom(false);
											setLoadingPrecent(0);
											clearInterval(loadingTimer.current);
											isLoadSliceMap.current = false;
										}
										console.log("加载完成");
									}}
									dicomType={dicomType}
									sliceMap={sliceMap}
									onChange={changeDicomSlice}
									files={dicomFiles!}
								/>
							</div>
						</div>

						<div
							className={styles["dicom-container"]}
							style={{
								visibility: dicomType === "3d" ? "visible" : "hidden",
							}}
						>
							<Flex
								vertical={
									(deviceSizeName === DEVICE_SIZE_NAME.tablet_size || deviceSizeName === DEVICE_SIZE_NAME.mobile_size) &&
									deviceHeight > deviceWidth
								}
								justify="space-between"
								align="center"
								className={styles["dicom-flex-container"]}
							>
								{threeViewsElementRefs.current.map((ref, i) => (
									<div key={`3d-${i}`} className={cs(styles["image-box"], selectedAreaIndex === i && styles["active"])}>
										<div
											className={cs(styles["image-container-3d"])}
											onClick={clickArea}
											ref={ref} // 直接绑定ref
										/>
									</div>
								))}
							</Flex>
						</div>

						{isLoadingDicom && (
							<div className={styles["loading-container"]}>
								<div className={styles["loading-box"]}>
									<p className={styles["text"]}>正在加载影像文件，请等待...</p>
									<Progress
										className={styles["progress"]}
										percent={loadingPrecent}
										size={{
											height: 10,
										}}
										strokeColor="#28E7BA"
									/>
								</div>
							</div>
						)}

						{/* {deviceWidth <= 1000 && (
							<FloatButton.Group shape="circle" className={styles["float-btn-box"]}>
								<FloatButton
									tooltip={deviceName === "Desktop" ? t("dicom.tools.name") : null}
									icon={<ToolOutlined />}
									onClick={() => setOpenToolBar(true)}
								/>
								<FloatButton
									tooltip={deviceName === "Desktop" ? t("dicom.widget.name") : null}
									icon={<SettingOutlined />}
									onClick={() => setOpenWidget(true)}
								/>
							</FloatButton.Group>
						)} */}
					</Content>

					{deviceWidth > 1000 ? (
						<Sider
							className={styles["sider-box"]}
							width={WIDGET_WIDTH}
							trigger={null}
							collapsible
							collapsed={widgetCollapsed}
							collapsedWidth={15}
						>
							<Widget showCloseIcon={true} onChange={attrChange} dicomType={dicomType} showClose={false} onClose={onCollapsibleClick} />
						</Sider>
					) : (
						<Sider
							className={styles["sider-mobile-box"]}
							width={MOBILE_WIDGET_WIDTH}
							trigger={null}
							collapsible={false}
							collapsed={false}
							collapsedWidth={0}
						>
							<div className={styles["widget-icon-box"]} onClick={() => setOpenWidget(true)}>
								<img src={imgWidget} className={styles["icon"]} alt="widget" />
								<p className={styles["text"]}>控件</p>
							</div>
							<div className={styles["measure-icon-box"]} onClick={() => setOpenToolBar(true)}>
								<img src={imgMeasure} className={styles["icon"]} alt="measure" />
								<p className={styles["text"]}>测量</p>
							</div>
						</Sider>
					)}
				</Layout>
			</Layout>

			{/* 移动端抽屉 */}
			{deviceWidth <= 1000 && (
				<>
					<Drawer
						width={80}
						placement="right"
						open={openToolBar}
						onClose={() => setOpenToolBar(false)}
						className={styles["tool-bar-drawer"]}
						closable={false}
					>
						<ToolBar
							direction="vertical"
							viewport={Array.isArray(viewports) ? viewports[selectedAreaIndex] : viewports}
							onDataUpdate={handleToolClick}
							currentDicomType={dicomType}
							currentToolGroupId={currentToolGroupId}
						/>
					</Drawer>
					<Drawer
						width={WIDGET_WIDTH}
						placement="right"
						open={openWidget}
						onClose={() => setOpenWidget(false)}
						className={styles["widget-drawer"]}
						closable={false}
					>
						<Widget
							showCloseIcon={false}
							onChange={attrChange}
							dicomType={dicomType}
							showClose={true}
							onDrawerClose={() => setOpenWidget(false)}
							onClose={onCollapsibleClick}
						/>
					</Drawer>
				</>
			)}
		</div>
	);
});

export default Dicom;
