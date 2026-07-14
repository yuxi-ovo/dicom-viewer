import React from "react";
import styles from "./style.module.scss";
import { observer } from "mobx-react";
import { Col, Flex, Row, Tooltip } from "antd";
import cs from "classnames";
import { useStore } from "@/store";
import ToolBar from "./ToolBar";

import imgVolume from "@/assets/imgs/dicom/volume.png";
import imgVolumeActive from "@/assets/imgs/dicom/volume-active.png";
import img360 from "@/assets/imgs/dicom/360.png";
import img360Active from "@/assets/imgs/dicom/360-active.png";
import img3D from "@/assets/imgs/dicom/3d.png";
import img3DActive from "@/assets/imgs/dicom/3d-active.png";
import { VolumeViewport, VolumeViewport3D } from "@cornerstonejs/core";
import { DicmDisplayModeType } from "@/types/dicom";

interface IHeaderContentProps {
	selectedAreaIndex: number;
	currentToolGroupId: string;
	viewports: VolumeViewport[] | VolumeViewport3D;
	onDicomTypeChange: (value: DicmDisplayModeType) => void;
	handleToolClick: (toolType: string) => void;
}

const HeaderContent: React.FC<IHeaderContentProps> = observer(props => {
	const { deviceStore, dicomFileStore } = useStore();
	const { deviceWidth } = deviceStore;
	const { isLoadingDicom, currentDicomType, setCurrentDicomType } = dicomFileStore;

	const onDicomTypeChange = (value: DicmDisplayModeType) => {
		setCurrentDicomType(value);
		props.onDicomTypeChange(value);
	};

	const selectView = (
		<div className={styles["select-view-box"]}>
			<Tooltip title="影像视图">
				<div
					className={cs(styles["img-box"], currentDicomType === "volume" && styles.active)}
					onClick={() => !isLoadingDicom && onDicomTypeChange("volume")}
				>
					<img src={currentDicomType === "volume" ? imgVolumeActive : imgVolume} alt="影像视图" />
				</div>
			</Tooltip>
			<Tooltip title="360视图">
				<div
					className={cs(styles["img-box"], currentDicomType === "360" && styles.active)}
					onClick={() => !isLoadingDicom && onDicomTypeChange("360")}
				>
					<img src={currentDicomType === "360" ? img360Active : img360} alt="360视图" />
				</div>
			</Tooltip>
			<Tooltip title="3D视图">
				<div
					className={cs(styles["img-box"], currentDicomType === "3d" && styles.active)}
					onClick={() => !isLoadingDicom && onDicomTypeChange("3d")}
				>
					<img src={currentDicomType === "3d" ? img3DActive : img3D} alt="3D视图" />
				</div>
			</Tooltip>
		</div>
	);

	return (
		<div className={styles["header-content-box"]}>
			{deviceWidth > 1000 ? (
				<Row wrap={false} className={styles["header-row"]}>
					<Col flex="none" className={styles["header-col1"]}>
						<Flex justify="space-between" align="center" style={{ height: "100%" }}>
							<div className={styles.logo}>DICOM</div>
						</Flex>
					</Col>
					<Col flex="auto">
						<ToolBar
							direction="horizontal"
							viewport={Array.isArray(props.viewports) ? props.viewports[props.selectedAreaIndex] : props.viewports}
							onDataUpdate={props.handleToolClick}
							currentDicomType={currentDicomType}
							currentToolGroupId={props.currentToolGroupId}
						/>
					</Col>
					<Col flex="none" className={styles["header-col3"]}>
						<Flex justify="space-between" align="center" style={{ height: "100%" }}>
							{selectView}
							<div style={{ width: 130, flexShrink: 0 }} />
						</Flex>
					</Col>
				</Row>
			) : (
				<Row wrap={false} className={styles["header-row"]}>
					<Col flex="auto" className={styles["header-small-col1"]}>
						<Flex justify="space-between" align="center" style={{ height: "100%" }}>
							<div className={styles["logo-box"]}>
								<div className={styles.logo}>DICOM</div>
							</div>
							{selectView}
							<div className={styles["user-box"]} />
						</Flex>
					</Col>
				</Row>
			)}
		</div>
	);
});

export default HeaderContent;
