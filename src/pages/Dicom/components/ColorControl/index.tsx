import { useStore } from "@/store";
import { ColorPointModel } from "@/stores/dicomWidgetStore";
import _ from "lodash";
import { autorun, runInAction } from "mobx";
import { observer } from "mobx-react";
import React, { useRef, useState, useEffect, useCallback } from "react";

interface ColorControlBarProps {
	onChange?: (points: ColorPointModel[]) => void;
	interval: number[]; // [absMin, absMax]
}

const MIN_DIFF = 1e-4;

const ColorControlBar: React.FC<ColorControlBarProps> = observer(({ onChange, interval }) => {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const { dicomWidgetStore } = useStore();

	// 使用 refs 保持最新值，避免闭包问题
	const pointsRef = useRef<ColorPointModel[]>(dicomWidgetStore.widgetData["3d"].colorPoints);
	const absMinRef = useRef<number>(interval[0]);
	const absMaxRef = useRef<number>(interval[1]);
	const totalMinRef = useRef<number>(dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[0]);
	const totalMaxRef = useRef<number>(dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[1]);

	// 初始 selectedIndex：严格判断，避免 `0 || null` 问题
	const initialControlPoint = dicomWidgetStore.widgetData["3d"].colorControlPoint;
	const initialIndex = typeof initialControlPoint === "number" && initialControlPoint > 0 ? Math.max(0, initialControlPoint - 1) : null;
	const [selectedIndex, setSelectedIndex] = useState<number | null>(initialIndex);

	const draggingIndexRef = useRef<number | null>(null);

	// 保证 ref 与实际 observable 同步（在 observable 数组引用改变时更新）
	useEffect(() => {
		pointsRef.current = dicomWidgetStore.widgetData["3d"].colorPoints;
	}, [dicomWidgetStore.widgetData["3d"].colorPoints]);

	// interval 与 total range 更新时同步 refs & state
	useEffect(() => {
		absMinRef.current = interval[0];
		absMaxRef.current = interval[1];
	}, [interval]);

	useEffect(() => {
		totalMinRef.current = dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[0];
		totalMaxRef.current = dicomWidgetStore.widgetData["3d"].colorTransparencyInterval[1];
	}, [dicomWidgetStore.widgetData["3d"].colorTransparencyInterval]);

	// 工具：把 colorValue(0..1) -> 画布 x(像素)
	const valueToCanvasX = useCallback((value: number, canvasWidth: number) => {
		return value * canvasWidth;
	}, []);

	// 设置 canvas 实际像素尺寸，考虑 DPR
	const resizeCanvasToDisplaySize = (canvas: HTMLCanvasElement) => {
		const dpr = window.devicePixelRatio || 1;
		const rect = canvas.getBoundingClientRect();
		const w = Math.max(1, Math.floor(rect.width));
		const h = Math.max(1, Math.floor(rect.height || 40)); // 默认高度
		const displayWidth = Math.floor(w * dpr);
		const displayHeight = Math.floor(h * dpr);
		if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
			canvas.width = displayWidth;
			canvas.height = displayHeight;
			canvas.style.width = `${w}px`;
			canvas.style.height = `${h}px`;
		}
		return dpr;
	};

	// 绘制函数：每次调用都根据 refs/read observable 绘制
	const drawCanvas = useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		const dpr = resizeCanvasToDisplaySize(canvas);
		const W = canvas.width; // 物理像素
		const H = canvas.height;
		ctx.clearRect(0, 0, W, H);

		const absMin = absMinRef.current;
		const absMax = absMaxRef.current;
		const totalMin = totalMinRef.current;
		const totalMax = totalMaxRef.current;
		const points = pointsRef.current;

		const absRange = absMax - absMin;
		if (absRange <= 0 || totalMax === totalMin) return;

		// 映射点（注意这里仅读 observable，不写）
		const mappedPoints = points.map((p, i) => {
			const absValue = p.colorValue * (totalMax - totalMin) + totalMin;
			const normX = (absValue - absMin) / absRange;
			return { p, absValue, normX, index: i };
		});

		const pointsInRange = mappedPoints.filter(({ normX }) => normX >= 0 && normX <= 1);

		// 背景渐变（注意：canvas 的坐标用 0..W）
		const grad = ctx.createLinearGradient(0, 0, W, 0);

		if (pointsInRange.length > 0) {
			const first = pointsInRange[0];
			const last = pointsInRange[pointsInRange.length - 1];
			if (first.normX > 0) grad.addColorStop(0, first.p.color);
			pointsInRange.forEach(({ normX, p }) => grad.addColorStop(Math.min(Math.max(normX, 0), 1), p.color));
			if (last.normX < 1) grad.addColorStop(1, last.p.color);
		} else {
			// 区间内无点 → 取最近点颜色填充（要保护 mappedPoints 为空）
			if (mappedPoints.length > 0) {
				let closest = mappedPoints[0];
				let dist = Math.min(Math.abs(closest.normX - 0), Math.abs(closest.normX - 1));
				for (let i = 1; i < mappedPoints.length; i++) {
					const d = Math.min(Math.abs(mappedPoints[i].normX - 0), Math.abs(mappedPoints[i].normX - 1));
					if (d < dist) {
						dist = d;
						closest = mappedPoints[i];
					}
				}
				grad.addColorStop(0, closest.p.color);
				grad.addColorStop(1, closest.p.color);
			} else {
				// 完全没有点，填充灰色
				grad.addColorStop(0, "#444");
				grad.addColorStop(1, "#444");
			}
		}

		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, W, H);

		// 横线（为了在不同 DPR 上看起来粗细一致，lineWidth 也乘以 dpr）
		ctx.beginPath();
		ctx.lineWidth = 2 * dpr;
		ctx.strokeStyle = "blue";
		ctx.moveTo(0, H / 2);
		if (pointsInRange.length > 0) {
			pointsInRange.forEach(({ normX }) => ctx.lineTo(Math.round(normX * W), H / 2));
		}
		ctx.lineTo(W, H / 2);
		ctx.stroke();

		// 控制点绘制（**不要修改 observable**，只绘制）
		pointsInRange.forEach(({ normX, p, index }) => {
			const x = Math.round(Math.min(Math.max(normX, 0), 1) * W);
			const y = Math.round(H / 2);

			ctx.beginPath();
			// 半径跟 DPR 关联
			const radius = Math.round(8 * dpr);
			ctx.arc(x, y, radius, 0, Math.PI * 2);
			ctx.fillStyle = selectedIndex === index ? "green" : p.color;
			ctx.fill();
			ctx.strokeStyle = "#fff";
			ctx.lineWidth = 1.5 * dpr;
			ctx.stroke();
		});
	}, [selectedIndex]);

	// --- 事件处理：要保持稳定引用（不随每次 render 重建） ---
	// 使用一个稳定的 throttled handler 存在于 ref 中，组件卸载时取消
	const throttledMoveRef = useRef<(((e: MouseEvent) => void) & { cancel?: () => void }) | null>(null);

	// throttle move handler
	const runChange = _.debounce((value: any) => {
		onChange?.([...value]);
	}, 100);

	useEffect(() => {
		// 只创建一次节流函数
		if (!throttledMoveRef.current) {
			const fn = _.throttle((e: MouseEvent) => {
				if (draggingIndexRef.current === null) return;
				const idx = draggingIndexRef.current;
				const canvas = canvasRef.current;
				if (!canvas) return;
				const rect = canvas.getBoundingClientRect();
				const clientX = e.clientX - rect.left;
				const dpr = window.devicePixelRatio || 1;
				const ratio = (clientX * dpr) / canvas.width;

				const absMin = absMinRef.current;
				const absMax = absMaxRef.current;
				const totalMin = totalMinRef.current;
				const totalMax = totalMaxRef.current;
				const points = pointsRef.current;

				const newAbsValue = absMin + ratio * (absMax - absMin);
				const newValue = (newAbsValue - totalMin) / (totalMax - totalMin);

				const min = idx === 0 ? 0 : points[idx - 1].colorValue + 0.01;
				const max = idx === points.length - 1 ? 1 : points[idx + 1].colorValue - 0.01;
				const clamped = Math.min(Math.max(newValue, min), max);

				if (Math.abs(points[idx].colorValue - clamped) > MIN_DIFF) {
					points[idx].setColorValue(clamped);
					// points[idx].colorValue = clamped;
					// onChange?.([...points]);
					drawCanvas();
					runChange(points);
				}
			}, 30) as any as ((e: MouseEvent) => void) & { cancel?: () => void };
			throttledMoveRef.current = fn;
		}

		return () => {
			// 组件卸载时取消节流器
			throttledMoveRef.current && (throttledMoveRef.current as any).cancel && (throttledMoveRef.current as any).cancel();
		};
		// 故意不依赖任何外部变量，使之只创建一次
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// 稳定的 mouse down / up handler（读取最新值通过 refs）
	const handleMouseDown = useCallback(
		(e: MouseEvent) => {
			const canvas = canvasRef.current;
			if (!canvas) return;
			const rect = canvas.getBoundingClientRect();
			const clientX = e.clientX - rect.left;
			const dpr = window.devicePixelRatio || 1;
			const x = clientX * dpr;
			const canvasWidth = canvas.width;

			const absMin = absMinRef.current;
			const absMax = absMaxRef.current;
			const totalMin = totalMinRef.current;
			const totalMax = totalMaxRef.current;
			const points = pointsRef.current;

			const absRange = absMax - absMin;
			if (absRange <= 0 || totalMax === totalMin) return;

			const mappedPoints = points.map((p, i) => {
				const absValue = p.colorValue * (totalMax - totalMin) + totalMin;
				const normX = (absValue - absMin) / absRange;
				return { p, normX, index: i };
			});

			const hit = mappedPoints.find(({ normX }) => Math.abs(normX * canvasWidth - x) < 10 * dpr);
			if (hit) {
				draggingIndexRef.current = hit.index;
				setSelectedIndex(hit.index);
				dicomWidgetStore.widgetData["3d"].colorControlPoint = hit.index + 1;
				drawCanvas();
			}
		},
		[dicomWidgetStore, drawCanvas]
	);

	const handleMouseUp = useCallback(() => {
		if (draggingIndexRef.current === null) return;
		const canvas = canvasRef.current;
		if (!canvas) {
			draggingIndexRef.current = null;
			return;
		}
		const absMin = absMinRef.current;
		const absMax = absMaxRef.current;
		const totalMin = totalMinRef.current;
		const totalMax = totalMaxRef.current;
		const points = pointsRef.current;

		const absRange = absMax - absMin;
		if (absRange > 0 && totalMax !== totalMin) {
			runInAction(() => {
				for (let i = 0; i < points.length; i++) {
					const p = points[i];
					const absValue = p.colorValue * (totalMax - totalMin) + totalMin;
					const normX = (absValue - absMin) / absRange;
					const newX = valueToCanvasX(Math.min(Math.max(normX, 0), 1), canvas.width);
					if (typeof p.x !== "number" || Math.abs((p.x || 0) - newX) > 1) {
						p.x = newX;
					}
				}
			});
		}

		draggingIndexRef.current = null;
	}, [valueToCanvasX]);

	// 绑定/解绑事件，事件引用稳定（throttledMoveRef 保存节流函数）
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;

		const moveHandler = (e: MouseEvent) => {
			if (throttledMoveRef.current) throttledMoveRef.current(e);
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

	// autorun 监听 store 中 color / colorValue 的变化并触发绘制（不监听 p.x）
	useEffect(() => {
		const dispose = autorun(() => {
			const pts = dicomWidgetStore.widgetData["3d"].colorPoints;
			// 读 color & colorValue 来建立依赖
			for (const p of pts) {
				// 确保访问属性（明确写两句，避免逗号表达式带来的可读性问题）
				void p.color;
				void p.colorValue;
			}
			// 同步 ref 的数组（防止外部替换引用导致闭包读取旧数组）
			pointsRef.current = pts;
			drawCanvas();
		});
		return () => dispose();
	}, [dicomWidgetStore, drawCanvas]);

	// interval 变化同步 state（用于外部控制）并触发绘制
	useEffect(() => {
		absMinRef.current = interval[0];
		absMaxRef.current = interval[1];
		drawCanvas();
	}, [interval, drawCanvas]);

	// 初始 & resize 时绘制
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

	// 当外部设置选中 index 时同步
	useEffect(() => {
		const idx = dicomWidgetStore.widgetData["3d"].colorControlPoint - 1;
		if (typeof idx === "number" && idx >= 0 && idx < pointsRef.current.length) setSelectedIndex(idx);
		else setSelectedIndex(null);
		drawCanvas();
	}, [dicomWidgetStore.widgetData["3d"].colorControlPoint, drawCanvas]);

	return (
		<div style={{ width: "100%", height: "150px", background: "#222" }}>
			<canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block", cursor: "pointer" }} />
		</div>
	);
});

export default ColorControlBar;
