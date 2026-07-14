import { useStore } from "@/store";
import _ from "lodash";
import { observer } from "mobx-react";
import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";

const MIN_DIFF = 1e-2;

interface LUTControlProps {
	onChange?: (v: { p0: number; p2: number }) => void;
	interval: number[];
	width?: number;
	height?: number;
	level: number;
	windowWidth: number;
}

export default observer(function LUTControl({ onChange, interval, level, windowWidth }: LUTControlProps) {
	const { dicomWidgetStore } = useStore();
	const { widgetData } = dicomWidgetStore;

	const [abs_min, setAbsMin] = useState(interval[0]);
	const [abs_max, setAbsMax] = useState(interval[1]);
	const [top, setTop] = useState(abs_max);
	const [bottom, setBottom] = useState(abs_min);
	const middle = (top + bottom) / 2;
	const [hoveredIndex, setHoveredIndex] = useState<0 | 1 | 2 | null>(null);
	const [focusedIndex, setFocusedIndex] = useState<0 | 1 | 2 | null>(null);

	const canvasRef = useRef<HTMLCanvasElement>(null);
	const draggingRef = useRef<0 | 1 | 2 | null>(null);
	const dragStartRef = useRef({ x: 0, top, bottom });
	const isUpdatingFromStore = useRef(false);

	const lastIntervalRef = useRef(interval);
	const intervalUpdateTimeoutRef = useRef<NodeJS.Timeout | null>(null);

	const valueToX = useCallback(
		(v: number, widthCssPx: number) => {
			const range = abs_max - abs_min;
			if (range === 0 || !Number.isFinite(range)) return widthCssPx / 2;
			const result = ((v - abs_min) / range) * widthCssPx;
			return Number.isFinite(result) ? result : widthCssPx / 2;
		},
		[abs_min, abs_max]
	);

	const clamp = useCallback((v: number, min: number, max: number) => Math.max(min, Math.min(max, v)), []);

	const updateValues = _.debounce((newBottom: number, newTop: number) => {
		if (isUpdatingFromStore.current) return;
		setBottom(newBottom);
		setTop(newTop);
		onChange?.({ p0: newBottom, p2: newTop });
	}, 1);

	// === 修改后的拖拽逻辑：端点联动对称移动 ===
	const handleDrag = useCallback(
		(index: 0 | 1 | 2, deltaValue: number) => {
			const { top: oldTop, bottom: oldBottom } = dragStartRef.current;

			if (index === 0) {
				// 移动 bottom，top 对称移动
				const newBottom = oldBottom + deltaValue;
				const shift = newBottom - oldBottom;
				const newTop = oldTop - shift;
				if (newTop - newBottom > MIN_DIFF) {
					updateValues(newBottom, newTop);
				}
			} else if (index === 2) {
				// 移动 top，bottom 对称移动
				const newTop = oldTop + deltaValue;
				const shift = newTop - oldTop;
				const newBottom = oldBottom - shift;
				if (newTop - newBottom > MIN_DIFF) {
					updateValues(newBottom, newTop);
				}
			} else if (index === 1) {
				// 中间点拖动 -> 整个窗口平移
				const newBottom = oldBottom + deltaValue;
				const newTop = oldTop + deltaValue;
				updateValues(newBottom, newTop);
			}
		},
		[updateValues]
	);

	const resizeCanvasToDisplaySize = useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const rect = canvas.getBoundingClientRect();
		const dpr = window.devicePixelRatio || 1;
		canvas.width = Math.max(1, Math.round(rect.width * dpr));
		canvas.height = Math.max(1, Math.round(rect.height * dpr));
		canvas.style.width = `${rect.width}px`;
		canvas.style.height = `${rect.height}px`;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	}, []);

	const drawEdgeArrow = (ctx: CanvasRenderingContext2D, x: number, y: number, dir: "left" | "right") => {
		const size = 8;
		ctx.beginPath();
		if (dir === "left") {
			ctx.moveTo(x + size, y - size);
			ctx.lineTo(x - size, y);
			ctx.lineTo(x + size, y + size);
		} else {
			ctx.moveTo(x - size, y - size);
			ctx.lineTo(x + size, y);
			ctx.lineTo(x - size, y + size);
		}
		ctx.closePath();
		ctx.fill();
	};

	const drawCanvas = useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		const rect = canvas.getBoundingClientRect();
		const W = rect.width;
		const H = rect.height;

		ctx.clearRect(0, 0, W, H);

		const bottomPos = valueToX(bottom, W);
		const middlePos = valueToX(middle, W);
		const topPos = valueToX(top, W);

		const grad = ctx.createLinearGradient(0, 0, W, 0);
		const safeClamp = (v: number) => {
			if (!Number.isFinite(v)) return 0.5;
			return Math.max(0, Math.min(1, v));
		};

		let start = safeClamp(valueToX(bottom, W) / W);
		let end = safeClamp(valueToX(top, W) / W);
		if (Math.abs(end - start) < 0.001) {
			const center = (start + end) / 2;
			start = Math.max(0, center - 0.0005);
			end = Math.min(1, center + 0.0005);
		}
		if (start >= end) {
			const temp = start;
			start = Math.max(0, end - 0.001);
			end = Math.min(1, temp + 0.001);
		}

		grad.addColorStop(0, "#000");
		grad.addColorStop(start, "#000");
		grad.addColorStop(end, "#fff");
		grad.addColorStop(1, "#fff");
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, W, H);

		// 曲线
		ctx.strokeStyle = "#3498db";
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.moveTo(bottomPos, H);
		ctx.lineTo(middlePos, H / 2);
		ctx.lineTo(topPos, 0);
		ctx.stroke();

		// 控制点
		[
			{ x: bottomPos, y: H, idx: 0 },
			{ x: middlePos, y: H / 2, idx: 1 },
			{ x: topPos, y: 0, idx: 2 },
		].forEach(({ x, y, idx }) => {
			ctx.beginPath();
			ctx.arc(x, y, 12, 0, Math.PI * 2);
			ctx.fillStyle = hoveredIndex === idx || focusedIndex === idx ? "rgba(52, 152, 219, 0.2)" : "rgba(52, 152, 219, 0.1)";
			ctx.fill();

			ctx.beginPath();
			ctx.arc(x, y, 8, 0, Math.PI * 2);
			ctx.fillStyle = hoveredIndex === idx || focusedIndex === idx ? "#e74c3c" : "#3498db";
			ctx.fill();
		});
	}, [valueToX, bottom, middle, top, hoveredIndex, focusedIndex]);

	// === 事件处理 ===
	const eventHandlers = useMemo(() => {
		const getPointFromEvent = (e: MouseEvent | TouchEvent) => {
			const canvas = canvasRef.current;
			if (!canvas) return { x: 0, y: 0 };
			const rect = canvas.getBoundingClientRect();
			const clientX = "touches" in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
			const clientY = "touches" in e ? e.touches[0].clientY : (e as MouseEvent).clientY;
			return { x: clientX - rect.left, y: clientY - rect.top };
		};

		const findControlPointIndex = (p: { x: number; y: number }): 0 | 1 | 2 | null => {
			const canvas = canvasRef.current;
			if (!canvas) return null;
			const rect = canvas.getBoundingClientRect();
			const W = rect.width;
			const H = rect.height;
			const points = [
				{ x: valueToX(bottom, W), y: H },
				{ x: valueToX(middle, W), y: H / 2 },
				{ x: valueToX(top, W), y: 0 },
			];
			for (let i = 0; i < points.length; i++) {
				const pt = points[i];
				if (Math.hypot(pt.x - p.x, pt.y - p.y) < 12) return i as 0 | 1 | 2;
			}
			return null;
		};

		const onPointerDown = (e: MouseEvent | TouchEvent) => {
			const point = getPointFromEvent(e);
			const index = findControlPointIndex(point);
			if (index !== null) {
				draggingRef.current = index;
				dragStartRef.current = { x: point.x, top, bottom };
				setFocusedIndex(index);
			}
		};

		const onPointerMove = _.throttle((e: MouseEvent | TouchEvent) => {
			const point = getPointFromEvent(e);
			const canvas = canvasRef.current;
			if (!canvas) return;
			const rect = canvas.getBoundingClientRect();
			const W = rect.width;

			if (draggingRef.current === null) {
				setHoveredIndex(findControlPointIndex(point));
				return;
			}

			const deltaX = point.x - dragStartRef.current.x;
			const deltaValue = (deltaX / W) * (abs_max - abs_min);
			handleDrag(draggingRef.current, deltaValue);
		}, 16);

		const onPointerUp = () => {
			draggingRef.current = null;
			setFocusedIndex(null);
		};

		return { onPointerDown, onPointerMove, onPointerUp };
	}, [top, bottom, middle, abs_min, abs_max, valueToX, handleDrag]);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const { onPointerDown, onPointerMove, onPointerUp } = eventHandlers;
		canvas.addEventListener("mousedown", onPointerDown);
		canvas.addEventListener("mousemove", onPointerMove);
		window.addEventListener("mouseup", onPointerUp);
		canvas.addEventListener("touchstart", onPointerDown, { passive: true });
		window.addEventListener("touchmove", onPointerMove);
		window.addEventListener("touchend", onPointerUp);
		return () => {
			canvas.removeEventListener("mousedown", onPointerDown);
			canvas.removeEventListener("mousemove", onPointerMove);
			window.removeEventListener("mouseup", onPointerUp);
			canvas.removeEventListener("touchstart", onPointerDown);
			window.removeEventListener("touchmove", onPointerMove);
			window.removeEventListener("touchend", onPointerUp);
		};
	}, [eventHandlers]);

	// useEffect(() => {
	// 	const onResize = () => {
	// 		resizeCanvasToDisplaySize();
	// 		drawCanvas();
	// 	};
	// 	resizeCanvasToDisplaySize();
	// 	drawCanvas();
	// 	window.addEventListener("resize", onResize);
	// 	return () => {
	// 		window.removeEventListener("resize", onResize);
	// 	};
	// }, [resizeCanvasToDisplaySize, drawCanvas]);

	useEffect(() => {
		drawCanvas();
	}, [drawCanvas]);

	useEffect(() => {
		const newMin = interval[0];
		const newMax = interval[1];
		const lastMin = lastIntervalRef.current[0];
		const lastMax = lastIntervalRef.current[1];

		if (newMin !== lastMin || newMax !== lastMax) {
			lastIntervalRef.current = interval;
			isUpdatingFromStore.current = true;

			setAbsMin(newMin);
			setAbsMax(newMax);
			setTimeout(() => {
				isUpdatingFromStore.current = false;
			}, 80);
		}
	}, [interval, drawCanvas]);

	useEffect(() => {
		isUpdatingFromStore.current = true;
		const newBottom = level - windowWidth / 2;
		const newTop = level + windowWidth / 2;
		setBottom(newBottom);
		setTop(newTop);
		setTimeout(() => {
			isUpdatingFromStore.current = false;
		}, 50);
	}, [windowWidth, level]);

	useEffect(() => {
		const ob = new IntersectionObserver(entries => {
			if (entries[0].isIntersecting) {
				isUpdatingFromStore.current = true;
				const newBottom = level - windowWidth / 2;
				const newTop = level + windowWidth / 2;
				setBottom(newBottom);
				setTop(newTop);
				setTimeout(() => {
					isUpdatingFromStore.current = false;
				}, 50);
			}
		});
		ob.observe(canvasRef.current as Element);

		return () => {
			ob.disconnect();
		};
	}, []);

	return (
		<div className="lut-control" style={{ width: "100%" }}>
			<canvas ref={canvasRef} tabIndex={0} aria-label="对比度调节控制器" role="slider" />
		</div>
	);
});
