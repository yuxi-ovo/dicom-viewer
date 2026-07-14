import React, { useEffect, useRef, useState } from "react";

import styles from "./style.module.scss";
import { observer } from "mobx-react";
import "@/i18n";
import { useTranslation } from "react-i18next";
import { Col, Divider, Flex, InputNumber, Row, Slider, SliderSingleProps } from "antd";
import { useStore } from "@/store";
import WindowLevelControl from "../Widget/WindowLevelControl";
import _ from "lodash";

const marks: SliderSingleProps["marks"] = {
	1: "1",
	25: "25",
	50: "50",
	75: "75",
	100: "100",
};

interface IWidgetDicomProps {
	onChange: (data: any) => void;
}

const WidgetDicom: React.FC<IWidgetDicomProps> = observer(props => {
	const { t } = useTranslation();
	const { dicomWidgetStore, dicomFileStore } = useStore();
	const { widgetData } = dicomWidgetStore;
	const { isLoadingDicom } = dicomFileStore;

	const [interval, setInterval] = useState([0, 100]);

	const handleSliderChange = _.throttle((name: string, value: number | number[], index?: number) => {
		const keys = name.split(".");
		if (keys.length >= 2) {
			// @ts-ignore
			widgetData["360"][keys[0]][keys[1]] = value;
			props.onChange({ type: "slabThickness", value, index });
		} else {
			// @ts-ignore
			dicomWidgetStore.setInterval("360", value);
			return;
		}
		// dicomWidgetStore.setWidgetData({
		// 	volume: {
		// 		...widgetData["volume"],
		// 	},
		// 	"360": {
		// 		...widgetData["360"],
		// 	},
		// 	"3d": {
		// 		...widgetData["3d"],
		// 	},
		// });
	}, 100);

	const handleInputChange = (name: string, value: number | null) => {
		dicomWidgetStore.setWidgetData({
			volume: {
				...widgetData["volume"],
			},
			"360": {
				...widgetData["360"],
				[name]: value!,
			},
			"3d": {
				...widgetData["3d"],
			},
		});
		const data = {
			p0: dicomWidgetStore.widgetData[360].level,
			p2: dicomWidgetStore.widgetData[360].windowWidth,
		};
		props.onChange?.({ type: "windowLevel", value: data });
	};

	const windowLevelChange = (data: any) => {
		props.onChange?.({ type: "windowLevel", value: data });
		dicomWidgetStore.widgetData[360].windowWidth = Math.floor(data.p2 - data.p0);
		dicomWidgetStore.widgetData[360].level = Math.floor((data.p0 + data.p2) / 2);
		// dicomWidgetStore.setWidgetData({
		// 	volume: {
		// 		...widgetData["volume"],
		// 	},
		// 	"360": {
		// 		...widgetData["360"],
		// 		windowWidth: Math.floor(data.p2 - data.p0),
		// 		level: Math.floor((data.p0 + data.p2) / 2),
		// 	},
		// 	"3d": {
		// 		...widgetData["3d"],
		// 	},
		// });
	};

	useEffect(() => {
		setInterval([dicomWidgetStore.widgetData["360"].interval[0], dicomWidgetStore.widgetData["360"].interval[1]]);
	}, [dicomWidgetStore.widgetData[360]]);

	return (
		<div className={styles["widget-360-box"]}>
			<p>{t("dicom.widget.widget_dicom.sheet_thickness")}</p>
			<Row wrap={false} className={styles["slider-box"]}>
				<Col flex="none">
					<p className={styles["text"]}>X</p>
				</Col>
				<Col flex="auto">
					<Slider
						marks={{
							1: "1",
							[widgetData["360"].x.max]: `${widgetData["360"].x.max}`,
						}}
						value={widgetData["360"].x.value}
						min={1}
						max={widgetData["360"].x.max}
						onChange={value => {
							handleSliderChange("x.value", value, 0);
						}}
                        disabled={isLoadingDicom}
					/>
				</Col>
			</Row>
			<Row wrap={false} className={styles["slider-box"]}>
				<Col flex="none">
					<p className={styles["text"]}>Y</p>
				</Col>
				<Col flex="auto">
					<Slider
						marks={{
							1: "1",
							[widgetData["360"].y.max]: `${widgetData["360"].y.max}`,
						}}
						value={widgetData["360"].y.value}
						min={1}
						max={widgetData["360"].y.max}
						onChange={value => {
							handleSliderChange("y.value", value, 1);
						}}
                        disabled={isLoadingDicom}
					/>
				</Col>
			</Row>
			<Row wrap={false} className={styles["slider-box"]}>
				<Col flex="none">
					<p className={styles["text"]}>Z</p>
				</Col>
				<Col flex="auto">
					<Slider
						marks={{
							1: "1",
							[widgetData["360"].z.max]: `${widgetData["360"].z.max}`,
						}}
						value={widgetData["360"].z.value}
						min={1}
						max={widgetData["360"].z.max}
						onChange={value => {
							handleSliderChange("z.value", value, 2);
						}}
                        disabled={isLoadingDicom}
					/>
				</Col>
			</Row>
			<Divider className={styles["divider"]}></Divider>
			<p>{t("dicom.widget.widget_dicom.level_window_width")}</p>
			<Flex justify="space-between" align="center" className={styles["input-box"]}>
				<div>
					<span className={styles["input-text"]}>{t("dicom.widget.widget_dicom.level")}</span>
					<InputNumber
						min={widgetData["360"].interval[0]}
						max={widgetData["360"].interval[1]}
						value={widgetData["360"].level}
						onChange={value => {
							handleInputChange("level", value);
						}}
                        disabled={isLoadingDicom}
					/>
				</div>
				<div>
					<span className={styles["input-text"]}>{t("dicom.widget.widget_dicom.window_width")}</span>
					<InputNumber
						min={widgetData["360"].interval[0]}
						max={widgetData["360"].interval[1]}
						value={widgetData["360"].windowWidth}
						onChange={value => {
							handleInputChange("windowWidth", value);
						}}
                        disabled={isLoadingDicom}
					/>
				</div>
			</Flex>
			<WindowLevelControl
				interval={dicomWidgetStore.widgetData["360"].interval}
				onChange={data => windowLevelChange(data)}
				level={widgetData["360"].level}
				windowWidth={widgetData["360"].windowWidth}
			></WindowLevelControl>
			<Row wrap={false} className={styles["slider-box2"]}>
				<Col flex="none">
					<p className={styles["text"]}>{t("dicom.widget.widget_dicom.interval")}</p>
				</Col>
				<Col flex="auto">
					<Slider
						marks={{
							[widgetData["360"].interval[0]]: widgetData["360"].interval[0],
							[widgetData["360"].interval[1]]: widgetData["360"].interval[1],
						}}
						range={{ draggableTrack: true }}
						value={widgetData["360"].interval}
						min={interval[0]}
						max={interval[1]}
						onChange={_.debounce((value: number[]) => {
							// if (value[0] === interval[0]) {
							// 	value[0] = interval[0] + 1;
							// }
							// if (value[1] === interval[1]) {
							// 	value[1] = interval[1] - 1;
							// }
							if (value[1] <= widgetData["360"].interval[0] + 10) {
								value[1] = value[1] + 10;
							}
							if (value[0] >= widgetData["360"].interval[1] - 10) {
								value[0] = value[0] - 10;
							}
							dicomWidgetStore.widgetData["360"].interval = value;
						}, 0)}
                        disabled={isLoadingDicom}
					/>
				</Col>
			</Row>
		</div>
	);
});

export default WidgetDicom;
