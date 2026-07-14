import React, { useRef, useEffect, useState, use } from "react";
import vtkFullScreenRenderWindow from "@kitware/vtk.js/Rendering/Misc/FullScreenRenderWindow";
import vtkImageMapper from "@kitware/vtk.js/Rendering/Core/ImageMapper";
import vtkImageSlice from "@kitware/vtk.js/Rendering/Core/ImageSlice";
import { readImageDicomFileSeries, setPipelinesBaseUrl } from "@itk-wasm/dicom";
import vtkITKHelper from "@kitware/vtk.js/Common/DataModel/ITKHelper";

// import "@kitware/vtk.js/favicon";
import "@kitware/vtk.js/Rendering/Profiles/Volume";
import vtkWidgetManager from "@kitware/vtk.js/Widgets/Core/WidgetManager";
// @ts-ignore
import vtkImageCroppingWidget from "@kitware/vtk.js/Widgets/Widgets3D/ImageCroppingWidget";
import vtkLineManipulator from "@kitware/vtk.js/Widgets/Manipulators/LineManipulator";

import vtkRenderWindow from "@kitware/vtk.js/Rendering/Core/RenderWindow";
import { Vector3 } from "vtk.js/Sources/types";
import vtkOutlineFilter from "@kitware/vtk.js/Filters/General/OutlineFilter";
import vtkMapper from "@kitware/vtk.js/Rendering/Core/Mapper";
import vtkActor from "@kitware/vtk.js/Rendering/Core/Actor";
import { DicmDisplayModeType } from "@/types/dicom";
import _ from "lodash";
import vtkRenderer from "@kitware/vtk.js/Rendering/Core/Renderer";
import { useStore } from "@/store";
import { observer } from "mobx-react";

export interface SliceMap {
	I: number;
	J: number;
	K: number;
}

interface Props {
	files: FileList;
	sliceMap: SliceMap;
	onChange: (posIndex: number, value: number) => void;
	dicomType: DicmDisplayModeType;
	onLoadEnd: () => void;
}

const App: React.FC<Props> = observer(props => {
	const containerRef = useRef<HTMLDivElement>(null);
	const [imageData, setImageData] = useState<any>(null);

	const imageMapperKStateRef = useRef<vtkImageMapper | null>(null);
	const imageMapperJStateRef = useRef<vtkImageMapper | null>(null);
	const imageMapperIStateRef = useRef<vtkImageMapper | null>(null);

	const [rendererWindow, setRendererWindow] = useState<vtkRenderWindow>();
	const renderEngine = useRef<vtkRenderer | null>(null);
	const renderMain = useRef<any>(null);
	const [dicms, setDims] = useState<Vector3>();
	const widgetIRef = useRef<any>(null);
	const widgetJRef = useRef<any>(null);
	const widgetKRef = useRef<any>(null);
	const isRun = useRef<Boolean>(true);
	const isProgrammatic = useRef(false);
	const [fileList, setFileList] = useState<FileList | null>(null);
	const [containerKey, setContainerKey] = useState(0);
	const vtkImgData = useRef<any>(null);
	const fileListRef = useRef<any | null>([]);

	// --- 新增 refs 用于在 cleanup 中可见并删除 ---
	const widgetManagerRef = useRef<any>(null);
	const outlineRef = useRef<any>(null);
	const mapperRef = useRef<any>(null);
	const actorRef = useRef<any>(null);
	const imageActorIRef = useRef<any>(null);
	const imageActorJRef = useRef<any>(null);
	const imageActorKRef = useRef<any>(null);
	const manipulatorsRef = useRef<any[]>([]);
	const canvasHandlersRef = useRef<{ restored?: any; lost?: any }>({});
	const cropStateIRef = useRef<any>(null);
	const cropStateJRef = useRef<any>(null);
	const cropStateKRef = useRef<any>(null);
	// -------------------------------------------
	const isLocalLoad = useRef(false);

	/* Remote URL conversion was removed; this viewer accepts local FileList input only. */
	/*
	async function urlsToFilesOld(urls: string[]): Promise<FileList> {
		const files: File[] = [];
		for (const url of urls) {
			const response = await fetch(url.replace("wadouri:", ""));
			const blob = await response.blob();

            const filename = url.split("/").pop() || "file.dat";
            const contentType = blob.type || "application/octet-stream";

            const file = new File([blob], filename, { type: contentType });
            files.push(file);
		}

		const dataTransfer = new DataTransfer();

		files.forEach(file => {
			dataTransfer.items.add(file);
		});
		dataTransferRef.current = dataTransfer;

		return dataTransfer.files;
	}

	async function urlsToFiles(urls: string[]): Promise<FileList> {
		const files: File[] = [];

		for (const url of urls) {
            const result = await dicomFileStore.getFileContent(url.replace("wadouri:", ""));

            if(result.code === 200 && result.errno === 0){
                const fileContent = result.data.fileContent;

                const { filename, type, size, lastModified, content } = fileContent;

                // 将 base64 解码为 ArrayBuffer
                const binaryString = atob(content);
                const arrayBuffer = new ArrayBuffer(binaryString.length);
                const uint8Array = new Uint8Array(arrayBuffer);
                for (let i = 0; i < binaryString.length; i++) {
                    uint8Array[i] = binaryString.charCodeAt(i);
                }
                
                const file = new File([arrayBuffer], filename, { type: type });
                files.push(file);
            }
		}

		const dataTransfer = new DataTransfer();

		files.forEach(file => {
			dataTransfer.items.add(file);
		});
		dataTransferRef.current = dataTransfer;

		return dataTransfer.files;
	}

	async function urlsToFilesWithMultiple(urls: string[]) {
		const files: File[] = [];

        for(let i = 0; i < urls.length; i = i+10){
            const filePaths: string[] = [];
            for(let j = 0; j < 10; j++){
                if(urls[i+j]){
                    filePaths.push(urls[i+j].replace("wadouri:", ""))
                }
            }
            const result = await dicomFileStore.getFileContentWithMultiplet(filePaths);

            if(result.code === 200 && result.errno === 0){
                const fileContents = result.data.fileContents;
                for(let k = 0; k < fileContents.length; k++){
                    const { filename, type, size, content } = fileContents[k];

                    // 将 base64 解码为 ArrayBuffer
                    const binaryString = atob(content);
                    const arrayBuffer = new ArrayBuffer(binaryString.length);
                    const uint8Array = new Uint8Array(arrayBuffer);
                    for (let i = 0; i < binaryString.length; i++) {
                        uint8Array[i] = binaryString.charCodeAt(i);
                    }
                    
                    const file = new File([arrayBuffer], filename, { type: type });
                    files.push(file);
                }
            }
        }

		const dataTransfer = new DataTransfer();

		files.forEach(file => {
			dataTransfer.items.add(file);
		});
		dataTransferRef.current = dataTransfer;

		return dataTransfer.files;
	}
*/

	useEffect(() => {
		if (props.files?.length > 10) {
			isLocalLoad.current = true;
			setFileList(props.files as FileList);
			fileListRef.current = props.files;
		}
	}, [props.files]);

	useEffect(() => {
		return () => {
			cleanupVtk();
		};
	}, []);

	async function renderView() {
		isRun.current = true;
		if (!containerRef.current) {
			console.warn("VTK 容器未准备好，跳过渲染");
			return;
		}
		try {
			const pipelinesBaseUrl = `${window.location.origin}${process.env.PUBLIC_URL}/pipelines`;
			const fileUrl = `${pipelinesBaseUrl}`;
			vtkImgData.current = undefined;

			setPipelinesBaseUrl(fileUrl);
			if (!vtkImgData.current) {
				// @ts-ignore
				let sampledFiles = [];
				if (fileListRef.current.length > 1000) {
					sampledFiles = [...fileListRef.current].filter((_, i) => i % 2 === 0);
				} else {
					sampledFiles = [...fileListRef.current];
				}

				let data = await readImageDicomFileSeries({ inputImages: sampledFiles });
				data.webWorkerPool?.terminateWorkers();

				if (fileListRef.current.length > 1000) {
					data.outputImage.spacing[2] *= 2;
				}
				vtkImgData.current = data;
				// @ts-ignore
				data = null;
			}
			const img = vtkITKHelper.convertItkToVtkImage(vtkImgData.current.outputImage);

			setImageData(img);

			const fullScreenRenderer = vtkFullScreenRenderWindow.newInstance({
				container: containerRef.current,
				background: [0, 0, 0, 0],
				containerStyle: {
					width: "100%",
					height: "100%",
				},
			});
			renderMain.current = fullScreenRenderer;

			const renderer = fullScreenRenderer.getRenderer();

			renderEngine.current = renderer;
			const renderWindow = fullScreenRenderer.getRenderWindow();
			setRendererWindow(renderWindow);

			const widgetManager = vtkWidgetManager.newInstance();
			widgetManager.setRenderer(renderer);
			widgetManagerRef.current = widgetManager;

			// 为每个切片创建独立的widget，并配置只显示相关的控制点
			const widgetI = vtkImageCroppingWidget.newInstance({
				faceHandlesEnabled: false,
				edgeHandlesEnabled: false,
				cornerHandlesEnabled: false,
			});

			const widgetJ = vtkImageCroppingWidget.newInstance({
				faceHandlesEnabled: false,
				edgeHandlesEnabled: false,
				cornerHandlesEnabled: false,
			});

			const widgetK = vtkImageCroppingWidget.newInstance({
				faceHandlesEnabled: false,
				edgeHandlesEnabled: false,
				cornerHandlesEnabled: false,
			});
			widgetIRef.current = widgetI;
			widgetJRef.current = widgetJ;
			widgetKRef.current = widgetK;
			// I 轴方向（X 轴）
			const lineI = vtkLineManipulator.newInstance();
			lineI.setUserNormal([1, 0, 0]);
			widgetI.setEdgeManipulator(lineI);

			// J 轴方向（Y 轴）
			const lineJ = vtkLineManipulator.newInstance();
			lineJ.setUserNormal([0, 1, 0]);
			widgetJ.setEdgeManipulator(lineJ);

			// K 轴方向（Z 轴）
			const lineK = vtkLineManipulator.newInstance();
			lineK.setUserNormal([0, 0, 1]);
			widgetK.setEdgeManipulator(lineK);
			manipulatorsRef.current = [lineI, lineJ, lineK];

			// @ts-ignore
			function widgetRegistration() {
				const action = "addWidget";

				// 添加所有三个widget
				// @ts-ignore
				const viewWidgetI = widgetManager[action](widgetI);
				// @ts-ignore
				const viewWidgetJ = widgetManager[action](widgetJ);
				// @ts-ignore
				const viewWidgetK = widgetManager[action](widgetK);

				if (viewWidgetI || viewWidgetJ || viewWidgetK) {
					renderer.resetCamera();
					renderer.resetCameraClippingRange();
				}
				widgetManager.enablePicking();
				renderWindow.render();
			}

			widgetRegistration();

			const outline = vtkOutlineFilter.newInstance();
			outline.setInputData(img);
			outlineRef.current = outline;
			const mapper = vtkMapper.newInstance();
			mapper.setInputConnection(outline.getOutputPort());
			mapperRef.current = mapper;

			// 创建 Actor
			const actor = vtkActor.newInstance();
			actor.setMapper(mapper);
			actor.getProperty().set({ lineWidth: 2, color: [255, 255, 255] }); // 可加颜色调试
			actorRef.current = actor;

			const image = img;
			const dims = image.getDimensions();
			setDims(dims);

			const imageActorI = vtkImageSlice.newInstance();
			const imageActorJ = vtkImageSlice.newInstance();
			const imageActorK = vtkImageSlice.newInstance();
			imageActorIRef.current = imageActorI;
			imageActorJRef.current = imageActorJ;
			imageActorKRef.current = imageActorK;

			renderer.addActor(imageActorK);
			renderer.addActor(imageActorJ);
			renderer.addActor(imageActorI);
			renderer.addActor(actor);
			// renderEngine.current = renderer;

			const imageMapperK = vtkImageMapper.newInstance();
			imageMapperK.setInputData(image);
			imageMapperK.setKSlice(dims![2] / 2);
			imageActorK.setMapper(imageMapperK);
			imageMapperKStateRef.current = imageMapperK;

			const imageMapperJ = vtkImageMapper.newInstance();
			imageMapperJ.setInputData(image);
			imageMapperJ.setJSlice(dims![1] / 2);
			imageActorJ.setMapper(imageMapperJ);
			imageMapperJStateRef.current = imageMapperJ;

			const imageMapperI = vtkImageMapper.newInstance();
			imageMapperI.setInputData(image);
			imageMapperI.setISlice(dims![0] / 2);
			imageActorI.setMapper(imageMapperI);
			imageMapperIStateRef.current = imageMapperI;
			// 为每个widget设置图像数据;
			widgetI.copyImageDataDescription(image);
			widgetJ.copyImageDataDescription(image);
			widgetK.copyImageDataDescription(image);

			// 配置每个widget只显示相关的边缘控制点
			// I轴widget只显示YZ平面的边缘控制点
			widgetI.set({
				faceHandlesEnabled: false,
				edgeHandlesEnabled: true,
				cornerHandlesEnabled: true,
				xEdgeHandlesEnabled: false,
				yEdgeHandlesEnabled: true,
				zEdgeHandlesEnabled: true,
			});

			// J-widget: 法向为 Y（控制 J 切片），显示 X 与 Z 的边
			widgetJ.set({
				faceHandlesEnabled: false,
				edgeHandlesEnabled: true,
				cornerHandlesEnabled: true,
				xEdgeHandlesEnabled: true,
				yEdgeHandlesEnabled: false,
				zEdgeHandlesEnabled: true,
			});

			// K-widget: 法向为 Z（控制 K 切片），显示 X 与 Y 的边
			widgetK.set({
				faceHandlesEnabled: false,
				edgeHandlesEnabled: true,
				cornerHandlesEnabled: true,
				xEdgeHandlesEnabled: true,
				yEdgeHandlesEnabled: true,
				zEdgeHandlesEnabled: false,
			});

			// 设置每个widget只控制对应的轴
			const cropStateI = widgetI.getWidgetState().getCroppingPlanes();
			const cropStateJ = widgetJ.getWidgetState().getCroppingPlanes();
			const cropStateK = widgetK.getWidgetState().getCroppingPlanes();

			// 初始化每个widget的裁剪平面，严格对齐切片位置
			const initialPlanesI = [
				Math.floor(dims[0] / 2),
				Math.floor(dims[0] / 2), // I方向平面在中间
				0,
				dims[1] - 1, // J方向全范围
				0,
				dims[2] - 1, // K方向全范围
			];

			// J 轴：只在 J 方向固定，取中间切片 dimJ/2
			const initialPlanesJ = [
				0,
				dims[0] - 1, // I方向全范围
				Math.floor(dims[1] / 2),
				Math.floor(dims[1] / 2), // J方向平面在中间
				0,
				dims[2] - 1, // K方向全范围
			];

			// K 轴：只在 K 方向固定，取中间切片 dimK/2
			const initialPlanesK = [
				0,
				dims[0] - 1, // I方向全范围
				0,
				dims[1] - 1, // J方向全范围
				Math.floor(dims[2] / 2),
				Math.floor(dims[2] / 2), // K方向平面在中间
			];

			cropStateI.setPlanes(initialPlanesI);
			cropStateJ.setPlanes(initialPlanesJ);
			cropStateK.setPlanes(initialPlanesK);
			cropStateIRef.current = cropStateI;
			cropStateJRef.current = cropStateJ;
			cropStateKRef.current = cropStateK;

			// I轴 - 边控制点
			const handleStatesI = widgetI.getWidgetState().getStatesWithLabel("edges");
			handleStatesI.forEach((handle: any) => {
				handle.setColor(0.5);
				handle.setScale1(15);
				const manipulator = handle.getManipulator();
				if (manipulator && manipulator.setNormal) {
					manipulator.setNormal([1, 0, 0]); // X方向
				}
				if (typeof handle.setVisible === "function") handle.setVisible(true);
			});

			// I轴 - 角控制点
			const cornerStatesI = widgetI.getWidgetState().getStatesWithLabel("corners");
			cornerStatesI.forEach((handle: any) => {
				handle.setColor(0.5);
				handle.setScale1(15);
				const manipulator = handle.getManipulator();
				if (manipulator && manipulator.setNormal) {
					manipulator.setNormal([1, 0, 0]); // 依旧沿X方向
				}
				if (typeof handle.setVisible === "function") handle.setVisible(true);
			});

			// J轴 - 边控制点
			const handleStatesJ = widgetJ.getWidgetState().getStatesWithLabel("edges");
			handleStatesJ.forEach((handle: any) => {
				handle.setColor(0);
				handle.setScale1(15);
				const manipulator = handle.getManipulator();
				if (manipulator && manipulator.setNormal) {
					manipulator.setNormal([0, 1, 0]); // Y方向
				}
			});

			// J轴 - 角控制点
			const cornerStatesJ = widgetJ.getWidgetState().getStatesWithLabel("corners");
			cornerStatesJ.forEach((handle: any) => {
				handle.setColor(0); // 草绿色
				handle.setScale1(15);
				const manipulator = handle.getManipulator();
				if (manipulator && manipulator.setNormal) {
					manipulator.setNormal([0, 1, 0]); // Y方向
				}
			});

			// K轴 - 边控制点
			const handleStatesK = widgetK.getWidgetState().getStatesWithLabel("edges");
			handleStatesK.forEach((handle: any) => {
				handle.setColor(0.3);
				handle.setScale1(15);
				const manipulator = handle.getManipulator();
				if (manipulator && manipulator.setNormal) {
					manipulator.setNormal([0, 0, 1]); // Z方向
				}
			});

			// K轴 - 角控制点
			const cornerStatesK = widgetK.getWidgetState().getStatesWithLabel("corners");
			cornerStatesK.forEach((handle: any) => {
				handle.setColor(0.3);
				handle.setScale1(15);
				const manipulator = handle.getManipulator();
				if (manipulator && manipulator.setNormal) {
					manipulator.setNormal([0, 0, 1]); // Z方向
				}
			});

			// I轴widget只控制I切片;
			cropStateI.onModified(() => {
				const planes = cropStateI.getPlanes();
				const iSlice = Math.round((planes[0] + planes[1]) / 2);
				const clampedSlice = Math.max(0, Math.min(iSlice, dims[0] - 1));
				imageMapperI.setISlice(clampedSlice);
				props.onChange(0, clampedSlice);
				// 确保控制点位置严格对齐切片，其他轴保持不变
				const alignedPlanes = [clampedSlice, clampedSlice, 0, dims[1] - 1, 0, dims[2] - 1];
				cropStateI.setPlanes(alignedPlanes);

				renderWindow.render();
			});

			// J轴widget只控制J切片
			cropStateJ.onModified(() => {
				const planes = cropStateJ.getPlanes();
				const jSlice = Math.round((planes[2] + planes[3]) / 2);
				const clampedSlice = Math.max(0, Math.min(jSlice, dims[1] - 1));
				props.onChange(1, clampedSlice);
				imageMapperJ.setJSlice(clampedSlice);

				// 确保控制点位置严格对齐切片，其他轴保持不变
				const alignedPlanes = [0, dims[0] - 1, clampedSlice, clampedSlice, 0, dims[2] - 1];
				cropStateJ.setPlanes(alignedPlanes);

				renderWindow.render();
			});

			// K轴widget只控制K切片
			cropStateK.onModified(() => {
				const planes = cropStateK.getPlanes();
				const kSlice = Math.round((planes[4] + planes[5]) / 2);
				const clampedSlice = Math.max(0, Math.min(kSlice, dims[2] - 1));
				imageMapperK.setKSlice(clampedSlice);
				props.onChange(2, clampedSlice);

				// 确保控制点位置严格对齐切片，其他轴保持不变
				const alignedPlanes = [0, dims[0] - 1, 0, dims[1] - 1, clampedSlice, clampedSlice];
				cropStateK.setPlanes(alignedPlanes);

				renderWindow.render();
			});

			renderer.resetCamera();
			renderer.resetCameraClippingRange();
			const camera = renderer.getActiveCamera();
			camera.zoom(2);

			const bounds = actor.getBounds(); // [xmin, xmax, ymin, ymax, zmin, zmax]
			const center = [(bounds[0] + bounds[1]) / 2, (bounds[2] + bounds[3]) / 2, (bounds[4] + bounds[5]) / 2];
			camera.setFocalPoint(center[0], center[1], center[2]);
			renderWindow.render();
			props.onLoadEnd();
		} catch (err) {
			throw err;
		}
	}

	function cleanupVtk() {
		try {
			const rw = renderMain.current?.getRenderWindow?.() || rendererWindow;
			const interactor = rw?.getInteractor?.() || renderMain.current?.getInteractor?.();
			if (interactor) {
				// 如果有 container 且已经 bind 过，先 unbind
				try {
					if (interactor.getContainer && interactor.getContainer()) {
						interactor.unbindEvents?.();
					} else {
						// 有时候 model.container 已经为 null，但 unbindEvents 仍可能依赖它 -> guard
						interactor.unbindEvents?.(); // try anyway
					}
				} catch (e) {
					/* 忽略 unbind 抛错 */
				}
				// 断开 interactor 与 view 的引用
				try {
					interactor.setView?.(null);
				} catch (e) {}
				try {
					interactor.delete?.();
				} catch (e) {}
			}
		} catch (e) {
			console.warn("强解绑 interactor 失败：", e);
		}
		try {
			console.log("正在清理 vtk 资源...");
			// 标记并清理图片/状态
			vtkImgData.current = null;
			isLocalLoad.current = false;

			// 先移除 cropState 的监听并删除
			try {
				if (cropStateIRef.current) cropStateIRef.current.onModified?.(() => {});
			} catch (e) {}

			try {
				if (cropStateIRef.current?.delete) cropStateIRef.current.delete();
				if (cropStateJRef.current?.delete) cropStateJRef.current.delete();
				if (cropStateKRef.current?.delete) cropStateKRef.current.delete();
			} catch (e) {
				console.warn("删除 cropState 失败：", e);
			}
			cropStateIRef.current = cropStateJRef.current = cropStateKRef.current = null;

			// 移除 canvas 事件监听（如果有注册）
			try {
				const canvas = renderMain.current?.getRenderWindow?.()?.getViews?.()?.[0]?.getCanvas?.();
				if (canvas) {
					if (canvasHandlersRef.current.restored) canvas.removeEventListener("webglcontextrestored", canvasHandlersRef.current.restored);
					if (canvasHandlersRef.current.lost) canvas.removeEventListener("webglcontextlost", canvasHandlersRef.current.lost);
				}
			} catch (e) {
				console.warn("移除 canvas 事件监听失败：", e);
			}
			canvasHandlersRef.current = {};

			// 彻底处理 widgetManager / widgets / manipulators：先 disablePicking / removeAllWidgets（防止事件继续触发）
			try {
				if (widgetManagerRef.current) {
					try {
						widgetManagerRef.current.disablePicking?.();
					} catch (e) {}
					try {
						widgetManagerRef.current.removeAllWidgets?.();
					} catch (e) {}
					try {
						widgetManagerRef.current.setRenderer?.(null);
					} catch (e) {}
					try {
						widgetManagerRef.current.delete?.();
					} catch (e) {}
					widgetManagerRef.current = null;
				}

				// 单独 delete 每个 widget（如果还存在）
				try {
					widgetIRef.current?.delete?.();
					widgetJRef.current?.delete?.();
					widgetKRef.current?.delete?.();
				} catch (e) {
					console.warn("删除 widgets 失败：", e);
				}
				widgetIRef.current = widgetJRef.current = widgetKRef.current = null;

				// 删除 manipulators
				manipulatorsRef.current.forEach(m => {
					try {
						m?.delete?.();
					} catch (e) {
						/* ignore */
					}
				});
				manipulatorsRef.current = [];
			} catch (e) {
				console.warn("清理 widgetManager/widget 出错：", e);
			}

			// 删除 actors / mappers / outline
			try {
				if (imageActorIRef.current) {
					imageActorIRef.current.delete?.();
					imageActorIRef.current = null;
				}
				if (imageActorJRef.current) {
					imageActorJRef.current.delete?.();
					imageActorJRef.current = null;
				}
				if (imageActorKRef.current) {
					imageActorKRef.current.delete?.();
					imageActorKRef.current = null;
				}

				if (actorRef.current) {
					actorRef.current.delete?.();
					actorRef.current = null;
				}
				if (mapperRef.current) {
					mapperRef.current.delete?.();
					mapperRef.current = null;
				}
				if (outlineRef.current) {
					outlineRef.current.delete?.();
					outlineRef.current = null;
				}
			} catch (e) {
				console.warn("删除 actor/mapper/outline 失败：", e);
			}

			// 删除 image mappers
			try {
				imageMapperIStateRef.current?.removeAllClippingPlanes?.();
				imageMapperIStateRef.current?.delete?.();
				imageMapperIStateRef.current = null;

				imageMapperJStateRef.current?.removeAllClippingPlanes?.();
				imageMapperJStateRef.current?.delete?.();
				imageMapperJStateRef.current = null;

				imageMapperKStateRef.current?.removeAllClippingPlanes?.();
				imageMapperKStateRef.current?.delete?.();
				imageMapperKStateRef.current = null;
			} catch (e) {
				console.warn("删除 imageMapper 失败：", e);
			}

			// 删除 renderEngine / renderMain / renderWindow —— 在删除前确保已 disablePicking
			try {
				if (renderEngine.current) {
					try {
						renderEngine.current.removeAllActors?.();
						renderEngine.current.removeAllVolumes?.();
					} catch (e) {}
					try {
						renderEngine.current.delete?.();
					} catch (e) {}
					renderEngine.current = null;
				}

				if (rendererWindow) {
					try {
						rendererWindow.delete?.();
					} catch (e) {}
					setRendererWindow(undefined);
				}

				if (renderMain.current) {
					try {
						// 尝试清理 view 上的 canvas 引用，防止残留
						const renderWindowObj = renderMain.current.getRenderWindow?.();
						const views = renderWindowObj?.getViews?.() || [];
						views.forEach((v: any) => {
							try {
								const canvas = v.getCanvas?.();
								if (canvas && canvas.parentNode) {
									// 不直接 remove DOM（React 管理 DOM），但解除引用
									// 可尝试清空尺寸避免残留 GPU 资源
									canvas.width = 0;
									canvas.height = 0;
								}
							} catch (e) {}
						});
						renderMain.current.delete?.();
					} catch (e) {
						console.warn("删除 renderMain 失败：", e);
					}
					renderMain.current = null;
				}
			} catch (e) {
				console.warn("删除 render window/engine 失败：", e);
			}

			// imageData delete
			try {
				if (imageData) {
					imageData.delete?.();
					setImageData(null);
				}
			} catch (e) {
				console.warn("删除 imageData 失败：", e);
			}

			setDims(undefined);
			console.log("vtk 资源清理完成 ✅");
		} catch (e) {
			console.warn("清理 vtk 资源时出错：", e);
		}
	}

	async function render() {
		cleanupVtk();
		await renderView();
	}

	useEffect(() => {
		if (!fileList) return;
		if (rendererWindow) {
			render();
		} else {
			render();
		}
	}, [fileList]);

	// useEffect(() => {
	// 	if (containerRef.current && dicomFileStore.dicomLocalFileList) {
	// 		fileListRef.current = dicomFileStore.dicomLocalFileList;
	// 		render();
	// 	}
	// }, [containerRef.current]);

	return (
		<div style={{ width: "100%", height: "100%" }}>
			<div
				key={containerKey} // ⭐️ 新增的 key 控制组件卸载重
				id="dicom-container"
				ref={containerRef}
				style={{
					width: "70%",
					height: "100%",
					margin: "0 auto",
					background: "#333333",
				}}
			/>
		</div>
	);
});

export default App;
