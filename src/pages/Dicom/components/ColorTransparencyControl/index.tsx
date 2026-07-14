import { useStore } from "@/store";
import { ColorPointModel } from "@/stores/dicomWidgetStore";
import _ from "lodash";
import { autorun, runInAction } from "mobx";
import { observer } from "mobx-react";
import React, { useRef, useEffect, useState, useCallback } from "react";

interface ColorControlBarProps {
	onChange?: (points: ColorPointModel[]) => void;
	interval: number[]; // [absMin, absMax]
}

const HIT_RADIUS = 12; // 逻辑像素（会乘以 dpr）
const MIN_DIFF = 1e-4;

const ColorControlBar: React.FC<ColorControlBarProps> = observer(({ onChange, interval }) => {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const { dicomWidgetStore } = useStore();

	// refs 保存最新数据，避免闭包读旧值
	const pointsRef = useRef<ColorPointModel[]>([...dicomWidgetStore.widgetData["3d"].colorPoints]);
	const absMinRef = useRef<number>(interval[0]);
	const absMaxRef = useRef<number>(interval[1]);
	const totalMinRef = useRef<number>(dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[0]);
	const totalMaxRef = useRef<number>(dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[1]);

	const draggingIndexRef = useRef<number | null>(null);
	const [selectedIndex, setSelectedIndex] = useState<number | null>(
		// @ts-ignore
		(dicomWidgetStore.widgetData["3d"].transparencyControlPoint || 0) - 1 ?? null
	);

	// helpers
	const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
	const dpr = () => window.devicePixelRatio || 1;

	/**
	 * value -> canvasX
	 */
	const valueToCanvasX = useCallback((value: number, canvasWidth: number) => {
		const totalMin = totalMinRef.current;
		const totalMax = totalMaxRef.current;
		const absMin = absMinRef.current;
		const absMax = absMaxRef.current;
		const totalRange = totalMax - totalMin;
		const absRange = absMax - absMin;
		if (totalRange === 0 || absRange === 0) return 0;
		const absValue = value * totalRange + totalMin;
		const normX = (absValue - absMin) / absRange; // 允许 <0 或 >1
		return Math.round(normX * canvasWidth);
	}, []);

	/**
	 * canvasX -> value
	 */
	const canvasXToValue = useCallback((x: number, canvasWidth: number) => {
		const absMin = absMinRef.current;
		const absMax = absMaxRef.current;
		const totalMin = totalMinRef.current;
		const totalMax = totalMaxRef.current;
		const absRange = absMax - absMin;
		const totalRange = totalMax - totalMin;
		if (absRange === 0 || totalRange === 0) return 0;
		const normX = x / canvasWidth; // 可能 <0 或 >1
		const absValue = absMin + normX * absRange;
		const value = (absValue - totalMin) / totalRange;
		return value; // 不 clamp
	}, []);

	// canvas DPR 设置
	const resizeCanvasToDisplaySize = (canvas: HTMLCanvasElement) => {
		const ratio = dpr();
		const rect = canvas.getBoundingClientRect();
		const w = Math.max(1, Math.floor(rect.width));
		const h = Math.max(1, Math.floor(rect.height || 40));
		const displayW = Math.floor(w * ratio);
		const displayH = Math.floor(h * ratio);
		if (canvas.width !== displayW || canvas.height !== displayH) {
			canvas.width = displayW;
			canvas.height = displayH;
			canvas.style.width = `${w}px`;
			canvas.style.height = `${h}px`;
		}
		return ratio;
	};

	// 绘制函数（使用 refs）
	const drawCanvas = useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		const ratio = resizeCanvasToDisplaySize(canvas);
		const W = canvas.width;
		const H = canvas.height;

		ctx.clearRect(0, 0, W, H);

		const points = pointsRef.current.slice().sort((a, b) => (a.value ?? 0) - (b.value ?? 0));
		const absMin = absMinRef.current;
		const absMax = absMaxRef.current;
		const totalMin = totalMinRef.current;
		const totalMax = totalMaxRef.current;
		const absRange = absMax - absMin;
		const totalRange = totalMax - totalMin;

		// 构建 mappedPoints
		const mapped = points.map((p, i) => {
			const absV = (p.value ?? 0) * totalRange + totalMin;
			const normX = absRange === 0 ? 0 : (absV - absMin) / absRange;
			return { p, normX, i, absV };
		});

		const pointsInRange = mapped.filter(m => m.normX >= 0 && m.normX <= 1);

		// 背景颜色渐变
		const colorGrad = ctx.createLinearGradient(0, 0, W, 0);
		if (pointsInRange.length > 0) {
			const first = pointsInRange[0];
			const last = pointsInRange[pointsInRange.length - 1];
			if (first.normX > 0) colorGrad.addColorStop(0, first.p.color);
			pointsInRange.forEach(({ normX, p }) => colorGrad.addColorStop(Math.min(Math.max(normX, 0), 1), p.color));
			if (last.normX < 1) colorGrad.addColorStop(1, last.p.color);
		} else {
			if (mapped.length > 0) {
				let closest = mapped[0];
				let bestDist = Math.min(Math.abs(closest.normX - 0), Math.abs(closest.normX - 1));
				for (let i = 1; i < mapped.length; i++) {
					const d = Math.min(Math.abs(mapped[i].normX - 0), Math.abs(mapped[i].normX - 1));
					if (d < bestDist) {
						bestDist = d;
						closest = mapped[i];
					}
				}
				colorGrad.addColorStop(0, closest.p.color);
				colorGrad.addColorStop(1, closest.p.color);
			} else {
				colorGrad.addColorStop(0, "#444");
				colorGrad.addColorStop(1, "#444");
			}
		}
		ctx.fillStyle = colorGrad;
		ctx.fillRect(0, 0, W, H);

		// 透明度渐变
		const opGrad = ctx.createLinearGradient(0, 0, W, 0);
		if (points.length > 0) {
			for (const p of points) {
				const norm = p.value ?? 0;
				const alpha = clamp01(1 - (p.opacityValue ?? 0));
				opGrad.addColorStop(clamp01(norm), `rgba(0,0,0,${alpha})`);
			}
		}
		ctx.fillStyle = opGrad;
		ctx.fillRect(0, 0, W, H);

		// 连线
		if (points.length > 1) {
			ctx.beginPath();
			ctx.lineWidth = Math.max(1, 2 * ratio);
			ctx.strokeStyle = "rgba(255,255,255,0.75)";
			const x0 = valueToCanvasX(points[0].value ?? 0, W);
			const y0 = Math.round((1 - (points[0].opacityValue ?? 0)) * H);
			ctx.moveTo(x0, y0);
			for (let i = 1; i < points.length; i++) {
				const xi = valueToCanvasX(points[i].value ?? 0, W);
				const yi = Math.round((1 - (points[i].opacityValue ?? 0)) * H);
				ctx.lineTo(xi, yi);
			}
			ctx.stroke();
		}

		// 控制点绘制
		points.forEach((p, i) => {
			const x = valueToCanvasX(p.value ?? 0, W);
			const y = Math.round((1 - (p.opacityValue ?? 0)) * H);

			// 初始化或校正像素缓存
			try {
				if (!Number.isFinite((p as any).opacityX) || Math.abs((p as any).opacityX - x) > 1) {
					p.setOpacityX && p.setOpacityX(x);
				}
				if (!Number.isFinite((p as any).opacityY) || Math.abs((p as any).opacityY - y) > 1) {
					p.setOpacityY && p.setOpacityY(y);
				}
			} catch {
				// ignore
			}

			ctx.beginPath();
			const radius = Math.round(8 * ratio);
			ctx.arc(x, y, radius, 0, Math.PI * 2);
			ctx.fillStyle = p.isSelected ? "lime" : p.color;
			ctx.fill();
			ctx.strokeStyle = "#fff";
			ctx.lineWidth = Math.max(1, 1.5 * ratio);
			ctx.stroke();

			// 控制杆
			ctx.beginPath();
			ctx.moveTo(x, y);
			ctx.lineTo(x, H);
			ctx.strokeStyle = "rgba(255,255,255,0.28)";
			ctx.lineWidth = Math.max(1, 2 * ratio);
			ctx.stroke();
		});
	}, []);

	// throttle move handler
	const runChange = _.debounce((value: any) => {
		onChange?.([...value]);
	}, 100);
	const throttledMoveRef = useRef<any>(null);
	useEffect(() => {
		if (!throttledMoveRef.current) {
			throttledMoveRef.current = _.throttle((e: MouseEvent) => {
				if (draggingIndexRef.current === null) return;
				const idx = draggingIndexRef.current;
				const canvas = canvasRef.current;
				if (!canvas) return;
				const rect = canvas.getBoundingClientRect();
				const ratio = dpr();
				const mouseX = (e.clientX - rect.left) * ratio;
				const mouseY = (e.clientY - rect.top) * ratio;
				const W = canvas.width;
				const H = canvas.height;

				const points = pointsRef.current;
				const newValueRaw = canvasXToValue(mouseX, W);
				const minV = idx === 0 ? 0 : (points[idx - 1].value ?? 0) + 0.01;
				const maxV = idx === points.length - 1 ? 1 : (points[idx + 1].value ?? 1) - 0.01;
				const clampedVal = Math.min(maxV, Math.max(minV, newValueRaw));

				const newOp = clamp01(1 - mouseY / H);

				if (Math.abs((points[idx].value ?? 0) - clampedVal) > MIN_DIFF || Math.abs((points[idx].opacityValue ?? 0) - newOp) > MIN_DIFF) {
					points[idx].setValue(clampedVal);
					points[idx].setOpacityValue(newOp);
					points[idx].setOpacityX && points[idx].setOpacityX(valueToCanvasX(clampedVal, W));
					points[idx].setOpacityY && points[idx].setOpacityY((1 - newOp) * H);
					drawCanvas();
					runChange(points);
				}
			}, 30);
		}
		return () => {
			throttledMoveRef.current && throttledMoveRef.current.cancel && throttledMoveRef.current.cancel();
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// mousedown
	const handleMouseDown = useCallback(
		(e: MouseEvent) => {
			const canvas = canvasRef.current;
			if (!canvas) return;
			const rect = canvas.getBoundingClientRect();
			const ratio = dpr();
			const mouseX = (e.clientX - rect.left) * ratio;
			const mouseY = (e.clientY - rect.top) * ratio;
			const W = canvas.width;
			const H = canvas.height;

			const points = pointsRef.current;
			let hitIdx = -1;
			for (let i = 0; i < points.length; i++) {
				const px = valueToCanvasX(points[i].value ?? 0, W);
				const py = Math.round((1 - (points[i].opacityValue ?? 0)) * H);
				const dist = Math.hypot(px - mouseX, py - mouseY);
				if (dist < HIT_RADIUS * ratio) {
					hitIdx = i;
					break;
				}
			}
			if (hitIdx !== -1) {
				draggingIndexRef.current = hitIdx;
				runInAction(() => {
					for (let i = 0; i < points.length; i++) {
						points[i].isSelected = i === hitIdx;
					}
					dicomWidgetStore.widgetData["3d"].transparencyControlPoint = hitIdx + 1;
				});
				setSelectedIndex(hitIdx);
				drawCanvas();
			}
		},
		[drawCanvas, dicomWidgetStore]
	);

	// mouseup
	const handleMouseUp = useCallback(() => {
		if (draggingIndexRef.current === null) return;
		const canvas = canvasRef.current;
		if (canvas) {
			const W = canvas.width;
			const H = canvas.height;
			const points = pointsRef.current;
			try {
				runInAction(() => {
					for (let i = 0; i < points.length; i++) {
						const p = points[i];
						const x = valueToCanvasX(p.value ?? 0, W);
						const y = (1 - (p.opacityValue ?? 0)) * H;
						if (p.setOpacityX) p.setOpacityX(x);
						if (p.setOpacityY) p.setOpacityY(y);
					}
				});
			} catch {
				// ignore
			}
		}
		draggingIndexRef.current = null;
	}, [drawCanvas]);

	// 绑定事件
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const moveHandler = (e: MouseEvent) => {
			throttledMoveRef.current && throttledMoveRef.current(e);
		};

		canvas.addEventListener("mousedown", handleMouseDown as any);
		window.addEventListener("mousemove", moveHandler as any);
		window.addEventListener("mouseup", handleMouseUp as any);

		canvas.addEventListener("touchstart", handleMouseDown as any);
		window.addEventListener("touchmove", moveHandler as any);
		window.addEventListener("touchend", handleMouseUp as any);

		return () => {
			canvas.removeEventListener("mousedown", handleMouseDown as any);
			window.removeEventListener("mousemove", moveHandler as any);
			window.removeEventListener("mouseup", handleMouseUp as any);
			canvas.removeEventListener("touchstart", handleMouseDown as any);
			window.removeEventListener("touchmove", moveHandler as any);
			window.removeEventListener("touchend", handleMouseUp as any);
		};
	}, [handleMouseDown, handleMouseUp]);

	// autorun 监听 store
	useEffect(() => {
		const dispose = autorun(() => {
			const pts = dicomWidgetStore.widgetData["3d"].colorPoints;
			for (const p of pts) {
				void p.value;
				void p.opacityValue;
				void p.color;
			}
			pointsRef.current = pts;
			drawCanvas();
		});
		return () => dispose();
	}, [dicomWidgetStore, drawCanvas]);

	// interval / totalRange 同步
	useEffect(() => {
		absMinRef.current = interval[0];
		absMaxRef.current = interval[1];
		drawCanvas();
	}, [interval, drawCanvas]);

	useEffect(() => {
		totalMinRef.current = dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[0];
		totalMaxRef.current = dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[1];
		drawCanvas();
	}, [dicomWidgetStore.widgetData["3d"].colorTransparencyInterval]);

	// 外部选中点变化
	useEffect(() => {
		const idx = dicomWidgetStore.widgetData["3d"].transparencyControlPoint - 1;
		if (typeof idx === "number" && idx >= 0 && idx < pointsRef.current.length) {
			setSelectedIndex(idx);
			runInAction(() => {
				pointsRef.current.forEach((p, i) => (p.isSelected = i === idx));
			});
		} else {
			setSelectedIndex(null);
		}
		drawCanvas();
	}, [dicomWidgetStore.widgetData["3d"].transparencyControlPoint, drawCanvas]);

	// 初始 & resize
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const resize = () => {
			const container = canvas.parentElement;
			if (container) {
				canvas.style.width = `${container.clientWidth}px`;
				canvas.style.height = `${container.clientHeight}px`;
			}
			drawCanvas();
		};

		const ob = new IntersectionObserver(entries => {
			if (entries[0].isIntersecting) {
				resize();
			}
		});

		ob.observe(canvas.parentElement as Element);

		window.addEventListener("resize", resize);
		resize();
		return () => {
			window.removeEventListener("resize", resize);
			ob.disconnect();
		};
	}, [drawCanvas]);

	// 初始同步
	useEffect(() => {
		pointsRef.current = [...dicomWidgetStore.widgetData["3d"].colorPoints];
		const sel = dicomWidgetStore.widgetData["3d"].transparencyControlPoint - 1;
		if (sel >= 0 && sel < pointsRef.current.length) {
			pointsRef.current.forEach((p, i) => (p.isSelected = i === sel));
			setSelectedIndex(sel);
		}
		drawCanvas();
		dicomWidgetStore.canvasRef = canvasRef.current;
	}, []);

	return (
		<div style={{ width: "100%", height: "100px", background: "#222" }}>
			<canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block", cursor: "pointer" }} />
		</div>
	);
});

export default ColorControlBar;
