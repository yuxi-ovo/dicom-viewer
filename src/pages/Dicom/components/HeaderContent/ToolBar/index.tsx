import React, { useEffect, useRef } from "react";

import styles from "./style.module.scss";
import { observer } from "mobx-react";
import { Flex } from "antd";
import _ from "lodash";
import cs from "classnames";
import "@/i18n";
import { useTranslation } from "react-i18next";
import { useStore } from "@/store";
import { eventTarget, getRenderingEngine, StackViewport, Viewport, VolumeViewport } from "@cornerstonejs/core";
import { DicomToolsType, DICOM_TOOLS, ToolListType, NO_SELECTED_TOOLS_ITEM, DicmDisplayModeType } from "@/types/dicom";
import {
	ToolGroupManager,
	LengthTool,
	AngleTool,
	RectangleROITool,
	annotation,
	Enums as csToolsEnums,
	PanTool,
	TrackballRotateTool,
	addTool,
	PlanarFreehandROITool,
	Enums,
	AnnotationTool,
} from "@cornerstonejs/tools";
import { clearToolPassive } from "@/utils/dicom";
import PixelForgeScroll from "@/components/PixelForgeScroll";
import { DEFAULT_SCROLL_MOBILE_PADDING } from "@/config";
import { IDicomRecord } from "@/types";

import imgLength from "@/assets/imgs/dicom/length.png";
import imgAngle from "@/assets/imgs/dicom/angle.png";
import imgDelete from "@/assets/imgs/dicom/delete.png";
import imgFlipHorizontal from "@/assets/imgs/dicom/flip_horizontal.png";
import imgFlipVertical from "@/assets/imgs/dicom/flip_vertical.png";
import imgAmplify from "@/assets/imgs/dicom/amplify.png";
import imgReduce from "@/assets/imgs/dicom/reduce.png";
import imgRotate from "@/assets/imgs/dicom/rotate.png";
import imgStroke from "@/assets/imgs/dicom/stroke.png";

const toolList: ToolListType[] = [
	{
		name: "length",
		icons: [<img src={imgLength} className={styles["icon"]} alt="length" />],
	},
	{
		name: "angle",
		icons: [<img src={imgAngle} className={styles["icon"]} alt="angle" />],
	},
	{
		name: "stroke",
		icons: [<img src={imgStroke} className={styles["icon"]} alt="stroke" />],
	},
	{
		name: "delete",
		icons: [<img src={imgDelete} className={styles["icon"]} alt="delete" />],
	},
	{
		name: "flip_horizontal",
		icons: [<img src={imgFlipHorizontal} className={styles["icon"]} alt="flip_horizontal" />],
	},
	{
		name: "flip_vertical",
		icons: [<img src={imgFlipVertical} className={styles["icon"]} alt="flip_vertical" />],
	},
	{
		name: "rotate",
		icons: [<img src={imgRotate} className={styles["icon"]} alt="rotate" />],
	},
	{
		name: "amplify",
		icons: [<img src={imgAmplify} className={styles["icon"]} alt="amplify" />],
	},
	{
		name: "reduce",
		icons: [<img src={imgReduce} className={styles["icon"]} alt="reduce" />],
	},
	// {
	// 	name: "move",
	// 	icons: [<img src={imgAngle} className={styles["icon"]} alt="angle" />],
	// },
];

interface IToolBarProps {
	direction: string;
	onDataUpdate: (toolType: string) => void;
	viewport: VolumeViewport | StackViewport | Viewport;
	currentDicomType: DicmDisplayModeType;
	currentToolGroupId: string;
}

const ToolBar: React.FC<IToolBarProps> = observer(props => {
	const { t } = useTranslation();
	const { dicomToolStore, dicomRecordStore, dicomFileStore } = useStore();
	const { currentDicomType } = dicomFileStore;
	const { selectedName } = dicomToolStore;
	const vp = useRef<VolumeViewport | StackViewport | Viewport | undefined>(undefined);
	const isDeleteToolShow = useRef<boolean>(false);

	/**
	 * 激活工具
	 * @param type 工具类型
	 * @returns
	 */
	const activeTool = (type: DicomToolsType, isActive: boolean) => {
		const vp = props.viewport;
		const toolGroup = ToolGroupManager.getToolGroup(props.currentToolGroupId);
		if (!vp) return;
		const viewInfo = vp.getViewPresentation();
		console.log(type, isActive);
		isDeleteToolShow.current = false;
		switch (type) {
			case "move":
				if (props.currentDicomType === "volume" || props.currentDicomType === "360") {
					const panTool = DICOM_TOOLS.find(tool => tool.tool === PanTool);
					clearToolPassive(DICOM_TOOLS, toolGroup!);
					if (panTool) {
						toolGroup!.setToolActive(PanTool.toolName, {
							bindings: [
								{
									mouseButton: csToolsEnums.MouseBindings.Primary,
								},
							],
						});
					}
				} else if (props.currentDicomType === "3d") {
					clearToolPassive(DICOM_TOOLS, toolGroup!);
					addTool(TrackballRotateTool);
					toolGroup!.setToolActive(TrackballRotateTool.toolName, {
						bindings: [
							{
								mouseButton: csToolsEnums.MouseBindings.Primary,
							},
						],
					});
				}
				break;
			case "amplify":
				const zoom = vp.getZoom();
				vp.setZoom(zoom + 0.1);
				vp.render();
				break;
			case "reduce":
				const zoom2 = vp.getZoom();
				vp.setZoom(zoom2 - 0.1);
				vp.render();
				break;
			case "rotate":
				vp.setViewPresentation({ rotation: viewInfo.rotation! + 36 });
				vp.render();
				break;
			case "flip_vertical":
				// 垂直翻转
				const { flipVertical } = vp.getCamera();
				vp.setCamera({ flipVertical: !flipVertical });
				vp.render();
				break;
			case "flip_horizontal":
				// 水平翻转
				const { flipHorizontal } = vp.getCamera();
				vp.setCamera({ flipHorizontal: !flipHorizontal });
				vp.render();
				break;
			case "length":
				// 长度工具
				const lengthTool = DICOM_TOOLS.find(toolInfo => toolInfo.tool === LengthTool);
				if (lengthTool) {
					clearToolPassive(DICOM_TOOLS, toolGroup!);
					if (isActive) {
						toolGroup?.setToolActive(LengthTool.toolName, {
							bindings: [
								{
									mouseButton: csToolsEnums.MouseBindings.Primary,
								},
							],
						});
					}
				}
				break;
			case "angle":
				// 角度工具
				const angleTool = DICOM_TOOLS.find(toolInfo => toolInfo.tool === AngleTool);
				if (angleTool) {
					clearToolPassive(DICOM_TOOLS, toolGroup!);
					if (isActive) {
						toolGroup?.setToolActive(AngleTool.toolName, {
							bindings: [
								{
									mouseButton: csToolsEnums.MouseBindings.Primary,
								},
							],
						});
					}
				}
				break;
			case "stroke":
				// 描边工具
				const rectangleROITool = DICOM_TOOLS.find(toolInfo => toolInfo.tool === PlanarFreehandROITool);
				if (rectangleROITool) {
					clearToolPassive(DICOM_TOOLS, toolGroup!);
					if (isActive) {
						toolGroup?.setToolActive(PlanarFreehandROITool.toolName, {
							bindings: [
								{
									mouseButton: csToolsEnums.MouseBindings.Primary,
								},
							],
						});
						toolGroup?.setToolConfiguration(PlanarFreehandROITool.toolName, {
							calculateStats: true,
						});
					}
				}
				break;
			case "delete":
				// 删除工具
				isDeleteToolShow.current = isActive;
			// clearToolPassive(DICOM_TOOLS, toolGroup!);
			// vp.element.style.cursor = "";
			// activeTool("move", true);
			// activeTool("move", true);
		}
	};

	useEffect(() => {
		vp.current = props.viewport;
	}, [props.viewport]);

	eventTarget.addEventListener(Enums.Events.ANNOTATION_COMPLETED, (evt: any) => {
		// debugger;
		// debugger;
		if (!vp.current || isDeleteToolShow.current) return;

		if (dicomRecordStore.recordList.some(r => r.uid === evt.detail.annotation.annotationUID)) return;
		const an = evt.detail.annotation;
		const d = dicomRecordStore.recordList.find(r => r.uid === evt.detail.annotation.annotationUID);

		if (an.metadata.toolName === "PlanarFreehandROI" && Object.values(an.data.cachedStats)) {
			if (d) {
				d.data = an.data.cachedStats;
				console.log(d);
			}
		}
		const toolTypeMap = {
			Angle: "角度",
			Length: "长度",
			PlanarFreehandROI: "矩形",
		};
		const valueMap = {
			Angle: "angle",
			Length: "length",
			PlanarFreehandROI: "area",
		};
		const record: IDicomRecord = {
			uid: an.annotationUID,
			name: vp.current.id,
			imageName: "切片" + vp.current.getCurrentImageIdIndex(),
			value: "",
			data: "",
			toolName: an.metadata.toolName,
			vp: vp.current,
		};

		let timer: any;
		if (an.metadata.toolName === "PlanarFreehandROI") {
			timer = setInterval(() => {
				if (Object.values(an.data.cachedStats).length !== 0) {
					// @ts-ignore
					dicomRecordStore.recordList.find(r => r.uid === evt.detail.annotation.annotationUID).data =
						// @ts-ignore
						Object.values(an.data.cachedStats)[0].area.toFixed(0) + "mm²";
					clearInterval(timer);
				}
			}, 100);
		} else {
			if (an.metadata.toolName === "Angle") {
				record.value =
					toolTypeMap[an.metadata.toolName as keyof typeof toolTypeMap] +
					": " +
					// @ts-ignore
					Object.values(an.data.cachedStats)[0][valueMap[an.metadata.toolName]].toFixed(1) +
					"°";
			} else if (an.metadata.toolName === "Length") {
				record.value =
					toolTypeMap[an.metadata.toolName as keyof typeof toolTypeMap] +
					": " +
					// @ts-ignore
					Object.values(an.data.cachedStats)[0][valueMap[an.metadata.toolName]].toFixed(0) +
					" " +
					// @ts-ignore
					Object.values(an.data.cachedStats)[0]["unit"];
			}
		}
		dicomRecordStore.addRecord(record);
	});
	eventTarget.addEventListener(Enums.Events.ANNOTATION_ADDED, (evt: any) => {
		const renderEngine = getRenderingEngine(evt.detail.renderingEngineId);
		vp.current = renderEngine?.getViewport(evt.detail.viewportId);
	});
	eventTarget.addEventListener(Enums.Events.ANNOTATION_SELECTION_CHANGE, (evt: any) => {
		if (isDeleteToolShow.current) {
			const selectionId = evt.detail.selection[0];
			const an = annotation.state.getAnnotation(selectionId);
			if (an) {
				annotation.visibility.setAnnotationVisibility(an.annotationUID!, false);
				vp.current?.render();
				// vp.current!.element.style.cursor = "";

				dicomRecordStore.recordList = dicomRecordStore.recordList.filter(r => r.uid !== selectionId);
			}
		}
	});

	// useEffect(() => {
	// 	activeTool(selectedName as DicomToolsType, true);
	// }, [selectedName]);

	useEffect(() => {
		if (dicomToolStore.selectedName === "") {
			activeTool("move", true);
		}
	}, [dicomToolStore.selectedName]);

	const handleToolClick = (value: DicomToolsType) => {
		if (currentDicomType === "volume") {
			if (NO_SELECTED_TOOLS_ITEM.includes(value)) {
				dicomToolStore.setSelectedName("");
				activeTool(value, true);
			} else {
				if (value === selectedName) {
					dicomToolStore.setSelectedName("");
					activeTool(value, false);
				} else {
					dicomToolStore.setSelectedName(value);
					activeTool(value, true);
				}
			}
			props.onDataUpdate(value);
		}
	};

	return (
		<PixelForgeScroll contentPadding={DEFAULT_SCROLL_MOBILE_PADDING}>
			<Flex
				vertical={props.direction === "vertical"}
				justify="center"
				align="center"
				className={cs(styles["tool-bar-box"], props.direction === "vertical" && styles["tool-bar-box-vertical"])}
			>
				{toolList.map(tool => {
					return (
						<span
							key={tool.name}
							className={cs(
								styles["icon-box"],
								selectedName === tool.name && styles["active"],
								currentDicomType !== "volume" && styles["disable"]
							)}
							onClick={() => {
								handleToolClick(tool.name);
							}}
						>
							{tool.icons[0]}
							<p className={styles["text"]}>{t(`dicom.tools.${tool.name}`)}</p>
						</span>
					);
				})}
			</Flex>
		</PixelForgeScroll>
	);
});

export default ToolBar;
