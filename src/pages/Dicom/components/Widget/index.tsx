import React, { useEffect, useState } from "react";

import styles from "./style.module.scss";
import { observer } from "mobx-react";
import { Empty, Flex, Tabs } from "antd";
import { BackwardOutlined, CloseOutlined, ForwardOutlined } from "@ant-design/icons";
import "@/i18n";
import { useTranslation } from "react-i18next";
import PixelForgeScroll from "@/components/PixelForgeScroll";
import WidgetDicom from "../WidgetDicom";
import Widget360 from "../Widget360";
import Widget3D from "../Widget3D";
import { useStore } from "@/store";
import { DEVICE_NAME } from "@/config/device";
import { DEFAULT_SCROLL_MOBILE_PADDING, DEFAULT_SCROLL_PADDING } from "@/config";
import cs from "classnames";
import { IDicomRecord } from "@/types";
import { DicmDisplayModeType } from "@/types/dicom";
import { annotation } from "@cornerstonejs/tools";

const recordObj: any = {
	"volume-AXIAL": {
		name: "横断面",
		color: "#22c9f3",
	},
	"volume-SAGITTAL": {
		name: "矢状面",
		color: "#ff4d4f",
	},
	"volume-CORONAL": {
		name: "冠状面",
		color: "#28E7BA",
	},
	"360-AXIAL": {
		name: "横断面",
		color: "#22c9f3",
	},
	"360-SAGITTAL": {
		name: "矢状面",
		color: "#ff4d4f",
	},
	"360-CORONAL": {
		name: "冠状面",
		color: "#28E7BA",
	},
};

interface IWidgetProps {
	showCloseIcon: boolean;
	dicomType: DicmDisplayModeType;
	showClose: boolean;
	onDrawerClose?: Function;
	onChange: (data: any) => void;
	onClose: Function;
}

const Widget: React.FC<IWidgetProps> = observer(props => {
	const { t } = useTranslation();
	const { deviceStore, dicomRecordStore, dicomFileStore } = useStore();
	const { deviceName } = deviceStore;
	const { dicomWidgetStore } = useStore();
	const { widgetData } = dicomWidgetStore;
	const { recordList, addRecord } = dicomRecordStore;
	const { widgetCollapsed, setWidgetCollapsed } = dicomFileStore;

	const [activeItem, setActiveItem] = useState("widget");

	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		dicomWidgetStore.setWidgetData({
			...widgetData,
			[e.target.name]: e.target.value,
		});
	};

	const onCollapsibleClick = () => {
		setWidgetCollapsed(!widgetCollapsed);
		props.onClose();
	};

	return (
		<div className={styles["widget-box"]}>
			<div className={styles["header-box"]}>
				<Tabs
					className={styles["widget-tabs"]}
					defaultActiveKey="widget"
					type="card"
					tabBarGutter={0}
					tabBarExtraContent={
						<>
							{props.showCloseIcon && (
								<ForwardOutlined
									onClick={onCollapsibleClick}
									style={{
										cursor: "pointer",
										marginRight: "6px",
										fontSize: "16px",
									}}
								/>
							)}
						</>
					}
					items={[
						{
							label: t("dicom.widget.widget"),
							key: "widget",
							forceRender: true,
							children: (
								<div className={styles["content-box"]}>
									<PixelForgeScroll
										contentPadding={deviceName === DEVICE_NAME.mobile ? DEFAULT_SCROLL_MOBILE_PADDING : DEFAULT_SCROLL_PADDING}
									>
										{props.dicomType === "volume" && <WidgetDicom onChange={data => props.onChange(data)} />}
										{props.dicomType === "360" && <Widget360 onChange={data => props.onChange(data)} />}
										{props.dicomType === "3d" && <Widget3D onChange={data => props.onChange(data)} />}
									</PixelForgeScroll>
								</div>
							),
						},
						{
							label: t("dicom.record.name"),
							key: "record",
							forceRender: true,
							children: (
								<div className={styles["content-box"]}>
									<PixelForgeScroll
										contentPadding={deviceName === DEVICE_NAME.mobile ? DEFAULT_SCROLL_MOBILE_PADDING : DEFAULT_SCROLL_PADDING}
									>
										{recordList.length > 0 ? (
											recordList.map((record: IDicomRecord, index: number) => {
												return (
													<div key={record.id}>
														<Flex justify="space-between" align="center" style={{ height: "100%", padding: "4px 0" }}>
															<span
																style={{
																	width: "25px",
																}}
															>
																{/* {record.id} */}
																{index + 1}
															</span>
															<span
																style={{
																	width: "50px",
																	color: recordObj[record.vp.id].color,
																}}
															>
																{recordObj[record.vp.id].name}
															</span>
															<span
																style={{
																	width: "60px",
																}}
															>
																{record.imageName}
															</span>
															<span
																style={{
																	width: "120px",
																}}
															>
																{record.toolName === "PlanarFreehandROI" ? record.data : record.value}
																{}
															</span>
														</Flex>
													</div>
												);
											})
										) : (
											<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
										)}
									</PixelForgeScroll>
								</div>
							),
						},
					]}
					onChange={value => {
						if (value === "widget") {
							dicomWidgetStore.isShow = true;
						} else {
							dicomWidgetStore.isShow = false;
						}
					}}
				/>
				{props.showCloseIcon && widgetCollapsed && (
					<div className={styles["close-box"]} onClick={onCollapsibleClick}>
						<BackwardOutlined className={styles["close-icon"]} />
					</div>
				)}
			</div>
		</div>
	);
});

export default Widget;
