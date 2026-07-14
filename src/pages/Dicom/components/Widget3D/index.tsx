import React, { useCallback, useEffect, useMemo, useState } from "react";

import styles from "./style.module.scss";
import { observer } from "mobx-react";
import "@/i18n";
import { useTranslation } from "react-i18next";
import { Button, Col, ColorPicker, Divider, Flex, InputNumber, Radio, RadioChangeEvent, Row, Select, Slider, SliderSingleProps } from "antd";
import { useStore } from "@/store";
import Checkbox, { CheckboxGroupProps } from "antd/es/checkbox";
import ColorControl from "../ColorControl";
import { AggregationColor } from "antd/es/color-picker/color";
import ColorTransparencyControl from "../ColorTransparencyControl";
import { Dicm3dWidgetDataKeys } from "@/stores/dicomWidgetStore";
import _ from "lodash";
import { runInAction } from "mobx";

const marks: SliderSingleProps["marks"] = {
	1: "1",
	25: "25",
	50: "50",
	75: "75",
	100: "100",
};

interface IWidget3DProps {
	onChange: (data: object) => void;
}

const Widget3D: React.FC<IWidget3DProps> = observer(props => {
	const { t } = useTranslation();
	const { dicomWidgetStore, dicomFileStore } = useStore();
	const { widgetData } = dicomWidgetStore;
	const { isLoadingDicom } = dicomFileStore;

	const [interval, setInterval] = useState([0, 100]);

	const handleSliderChange = (name: string, value: number | number[], index?: number) => {
		props.onChange({ type: name, value, index });
		if (index === 0) {
			dicomWidgetStore.widgetData["3d"].x.value = value as number;
			return;
		} else if (index === 1) {
			dicomWidgetStore.widgetData["3d"].y.value = value as number;
			return;
		} else if (index === 2) {
			dicomWidgetStore.widgetData["3d"].z.value = value as number;
			return;
		}
		dicomWidgetStore.setWidgetData({
			volume: {
				...widgetData["volume"],
			},
			"360": {
				...widgetData["360"],
			},
			"3d": {
				...widgetData["3d"],
				[name]: value,
			},
		});
	};

	const handleInputChange = (name: Dicm3dWidgetDataKeys, value: number | null, index?: number, key?: "x" | "y") => {
		if (name === "colorOpacity") {
			dicomWidgetStore.setColorPointPos(index!, key!, value!);
			props.onChange({ type: name, value: dicomWidgetStore.widgetData["3d"].colorPoints, index });
			return;
		} else if (name === "colorPoints") {
			dicomWidgetStore.widgetData["3d"].colorPoints[index!].x = value!;
			props.onChange({ type: name, value: dicomWidgetStore.widgetData["3d"].colorPoints, index });
			return;
		} else {
			dicomWidgetStore.setWidgetData({
				volume: {
					...widgetData["volume"],
				},
				"360": {
					...widgetData["360"],
				},
				"3d": {
					...widgetData["3d"],
					[name]: value,
				},
			});
		}
	};

	const handleDefinitionChange = (event: RadioChangeEvent) => {
		props.onChange({ type: "definition", value: event.target.value });
		dicomWidgetStore.widgetData["3d"].definition = event.target.value;
	};

	const handleColorControlChange = _.debounce((name: string, data: Object) => {
		props.onChange({ type: name, value: data });
	}, 1);

	const handleColorPickerChange = (value: AggregationColor) => {
		const index = widgetData["3d"].colorControlPoint - 1;
		dicomWidgetStore.widgetData["3d"].colorPoints[index].color = value.toHexString();
		props.onChange({ type: "colorSelect" });
	};

	const debouncedOnChange = useMemo(
		() =>
			_.debounce((type: string, value: number, index: number) => {
				props.onChange({ type, value, index });
			}, 300), // 300ms 防抖
		[props.onChange]
	);

	const throttledOnChange = useMemo(
		() =>
			_.throttle((type: string, value: number, index: number) => {
				props.onChange({ type, value, index });
			}, 300), // 300ms 防抖
		[props.onChange]
	);

	useEffect(() => {
		setInterval([dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[0], dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[1]]);
	}, [dicomWidgetStore.widgetData["3d"].colorTransparencyInterval]);
	return (
		<div className={styles["widget-3d-box"]}>
			<p>{t("dicom.widget.widget_3d.cropping")}</p>
			<Row wrap={false} className={styles["slider-box"]}>
				<Col flex="none">
					<p className={styles["text"]}>X</p>
				</Col>
				<Col flex="auto">
					<Slider
						marks={{
							1: "1",
							[widgetData["3d"].x.max]: `${widgetData["3d"].x.max}`,
						}}
						value={widgetData["3d"].x.value}
						min={1}
						max={widgetData["3d"].x.max}
						onChange={value => {
							runInAction(() => {
								dicomWidgetStore.widgetData["3d"].x.value = value as number;
							});
							// handleSliderChange("crop", value, 0);
							debouncedOnChange("crop", value, 0);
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
							[widgetData["3d"].y.max]: `${widgetData["3d"].y.max}`,
						}}
						value={widgetData["3d"].y.value}
						min={1}
						max={widgetData["3d"].y.max}
						onChange={value => {
							runInAction(() => {
								dicomWidgetStore.widgetData["3d"].y.value = value as number;
							}); // handleSliderChange("crop", value, 0);
							debouncedOnChange("crop", value, 1);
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
							[widgetData["3d"].z.max]: `${widgetData["3d"].z.max}`,
						}}
						value={widgetData["3d"].z.value}
						min={1}
						max={widgetData["3d"].z.max}
						onChange={value => {
							runInAction(() => {
								dicomWidgetStore.widgetData["3d"].z.value = value as number;
							}); // handleSliderChange("crop", value, 0);
							debouncedOnChange("crop", value, 2);
						}}
                        disabled={isLoadingDicom}
					/>
				</Col>
			</Row>
			<Divider className={styles["divider"]}></Divider>
			<p>{t("dicom.widget.widget_3d.color_transparency")}</p>
			<Flex justify="space-between" align="center" className={styles["input-box"]}>
				<div>
					<span className={styles["input-text"]}>{t("dicom.widget.widget_3d.control_point")}</span>
					<InputNumber
						min={1}
						max={widgetData["3d"].colorPoints.length}
						value={widgetData["3d"].transparencyControlPoint}
						onChange={value => {
							handleInputChange("transparencyControlPoint", value);
						}}
						style={{ width: "60px" }}
                        disabled={isLoadingDicom}
					/>
				</div>
				<div>
					<span className={styles["input-text"]}>X</span>
					<InputNumber
						min={-2000}
						max={3000}
						value={widgetData["3d"].colorPoints[widgetData["3d"].transparencyControlPoint - 1].opacityX}
						onChange={value => {
							handleInputChange("colorOpacity", value, widgetData["3d"].transparencyControlPoint - 1, "x");
						}}
						style={{ width: "70px", marginRight: "5px" }}
                        disabled={isLoadingDicom}
					/>
					<InputNumber
						step={0.1}
						min={0}
						max={1}
						value={+widgetData["3d"].colorPoints[widgetData["3d"].transparencyControlPoint - 1].opacityValue.toFixed(2)}
						onChange={value => {
							handleInputChange("colorOpacity", value, widgetData["3d"].transparencyControlPoint - 1, "y");
						}}
						style={{ width: "70px" }}
                        disabled={isLoadingDicom}
					/>
				</div>
			</Flex>
			<ColorTransparencyControl
				interval={interval}
				onChange={data => handleColorControlChange("colorOpacity", data)}
			></ColorTransparencyControl>
			<Flex justify="space-between" align="center" className={styles["input-box"]}>
				<div>
					<span className={styles["input-text"]}>{t("dicom.widget.widget_3d.control_point")}</span>
					<InputNumber
						min={1}
						max={widgetData["3d"].colorPoints.length}
						value={widgetData["3d"].colorControlPoint}
						onChange={value => {
							handleInputChange("colorControlPoint", value);
						}}
						style={{ width: "60px" }}
                        disabled={isLoadingDicom}
					/>
				</div>
				<div>
					<span className={styles["input-text"]}>X</span>
					<InputNumber
						min={-2000}
						max={3000}
						value={+widgetData["3d"].colorPoints[widgetData["3d"].colorControlPoint - 1].x.toFixed(0)}
						onChange={value => {
							handleInputChange("colorPoints", value, widgetData["3d"].colorControlPoint - 1, "x");
						}}
						style={{ width: "70px", marginRight: "5px" }}
                        disabled={isLoadingDicom}
					/>
				</div>
				<div>
					<ColorPicker
						onChangeComplete={value => handleColorPickerChange(value)}
						value={widgetData["3d"].colorPoints[widgetData["3d"].colorControlPoint - 1].color}
                        disabled={isLoadingDicom}
					/>
				</div>
			</Flex>
			<ColorControl interval={interval} onChange={data => handleColorControlChange("color", data)}></ColorControl>
			<Row wrap={false} className={styles["slider-box2"]}>
				<Col flex="none">
					<p className={styles["text"]}>{t("dicom.widget.widget_3d.interval")}</p>
				</Col>
				<Col flex="auto">
					<Slider
						marks={{
							[widgetData["3d"].colorTransparencyInterval[0]]: widgetData["3d"].colorTransparencyInterval[0],
							[widgetData["3d"].colorTransparencyInterval[1]]: widgetData["3d"].colorTransparencyInterval[1],
						}}
						range={{ draggableTrack: true }}
						value={interval}
						min={widgetData["3d"].colorTransparencyInterval[0]}
						max={widgetData["3d"].colorTransparencyInterval[1]}
						onChange={_.debounce((value: number[]) => {
							if (value[1] <= widgetData["3d"].colorTransparencyInterval[0] + 10) {
								value[1] = value[1] + 10;
							}
							if (value[0] >= widgetData["3d"].colorTransparencyInterval[1] - 10) {
								value[0] = value[0] - 10;
							}
							setInterval(value);
						}, 1)}
                        disabled={isLoadingDicom}
					/>
				</Col>
			</Row>
			<Divider className={styles["divider"]}></Divider>
			<p>{t("dicom.widget.widget_3d.option")}</p>
			<Row wrap={false} className={styles["slider-box"]}>
				<Col flex="none">
					<p className={styles["text"]}>{t("dicom.widget.widget_3d.sampling_distance")}</p>
				</Col>
				<Col flex="auto">
					<Slider
						marks={{
							0.2: 0.2,
							3: 3,
						}}
						value={widgetData["3d"].samplingDistance}
						min={0.2}
						max={3}
						step={0.1}
						onChange={value => {
							dicomWidgetStore.setWidgetData({
								volume: {
									...widgetData["volume"],
								},
								"360": {
									...widgetData["360"],
								},
								"3d": {
									...widgetData["3d"],
									["samplingDistance"]: value,
								},
							});
						}}
						onChangeComplete={value => {
							debouncedOnChange("samplingDistance", value, 0);
						}}
                        disabled={isLoadingDicom}
					/>
				</Col>
			</Row>
			<Row wrap={false} className={styles["slider-box"]}>
				<Col flex="none">
					<p className={styles["text"]}>{t("dicom.widget.widget_3d.ambient_light")}</p>
				</Col>
				<Col flex="auto">
					<Slider
						marks={{
							0: 0,
							1: 1,
						}}
						value={widgetData["3d"].ambientLight}
						min={0}
						max={1}
						step={0.1}
						onChange={value => {
							dicomWidgetStore.setWidgetData({
								volume: {
									...widgetData["volume"],
								},
								"360": {
									...widgetData["360"],
								},
								"3d": {
									...widgetData["3d"],
									["ambientLight"]: value,
								},
							});
						}}
						onChangeComplete={value => {
							debouncedOnChange("ambientLight", value, 0);
						}}
                        disabled={isLoadingDicom}
					/>
				</Col>
			</Row>
			<Row wrap={false} className={styles["slider-box"]}>
				<Col flex="none">
					<p className={styles["text"]}>{t("dicom.widget.widget_3d.diffused_light")}</p>
				</Col>
				<Col flex="auto">
					<Slider
						marks={{
							0.3: 0.3,
							1.5: 1.5,
						}}
						value={widgetData["3d"].diffusedLight}
						min={0.3}
						max={1.5}
						step={0.1}
						onChange={value => {
							dicomWidgetStore.setWidgetData({
								volume: {
									...widgetData["volume"],
								},
								"360": {
									...widgetData["360"],
								},
								"3d": {
									...widgetData["3d"],
									["diffusedLight"]: value,
								},
							});
						}}
						onChangeComplete={value => {
							debouncedOnChange("diffusedLight", value, 0);
						}}
                        disabled={isLoadingDicom}
					/>
				</Col>
			</Row>
			<Row wrap={false} className={styles["radio-box"]}>
				<Col flex="none">
					<p className={styles["text"]}>{t("dicom.widget.widget_3d.definition")}</p>
				</Col>
				<Col flex="auto">
					<Radio.Group block className={styles["radio-container"]} onChange={handleDefinitionChange} value={widgetData["3d"].definition}>
						<Col flex="auto">
							<Radio value="smooth" disabled={isLoadingDicom}>{t("dicom.widget.widget_3d.smooth")}</Radio>
						</Col>
						<Col flex="auto" style={{ textAlign: "center" }}>
							<Radio value="normal" disabled={isLoadingDicom}>{t("dicom.widget.widget_3d.normal")}</Radio>
						</Col>
						<Col flex="auto" style={{ textAlign: "right" }}>
							<Radio value="high" disabled={isLoadingDicom}>{t("dicom.widget.widget_3d.high")}</Radio>
						</Col>
					</Radio.Group>
				</Col>
			</Row>
			<Divider className={styles["divider"]}></Divider>
			<p>{t("dicom.widget.widget_3d.stl")}</p>
			<Flex justify="space-between" align="center" className={styles["input-box"]}>
				<Checkbox disabled>显示STL</Checkbox>
				<Select
					defaultValue="ai_all"
					style={{ width: 115 }}
					options={[
						{ value: "mCube", label: "mCube分割" },
						{ value: "ai_all", label: "AI整体分割" },
						{ value: "ai_spine", label: "AI脊柱分割" },
					]}
					disabled
				/>
				<Button type="primary" size="small" disabled>
					生成STL
				</Button>
			</Flex>
			<Row wrap={false} className={styles["stl-box2"]}>
				<Col flex="none">
					<p className={styles["text"]}>{t("dicom.widget.widget_3d.interval")}</p>
				</Col>
				<Col flex="auto">
					<Slider defaultValue={300} min={116} max={952} disabled />
				</Col>
			</Row>
		</div>
	);
});

export default Widget3D;
