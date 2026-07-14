import React, { useRef, useState, useEffect } from "react";
import styles from "./style.module.scss";

interface Ruler90Props {
	scale: number; // 图像的缩放倍数，1表示原始尺寸，2表示放大一倍
}

const Ruler90: React.FC<Ruler90Props> = ({ scale }) => {
	const containerRef = useRef<HTMLDivElement>(null);
	const [size, setSize] = useState({ width: 0, height: 0 });

	useEffect(() => {
		const el = containerRef.current?.parentElement;
		if (!el) return;

		const update = () =>
			setSize({
				width: el.clientWidth,
				height: el.clientHeight,
			});

		update();

		const ro = new ResizeObserver(update);
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	// 固定参数
	const tickLength = 8;
	const labelOffset = 12;
	const baseSpacing = 50; // 基准间距50px（scale=1时）
	const valueStep = 10; // 固定数值步长10单位

	// 计算实际视觉间距（随scale变化）
	const actualSpacing = baseSpacing * scale;

	return (
		<div className={styles["urler-box"]} ref={containerRef}>
			<svg width={size.width} height={size.height} style={{ display: "block" }}>
				{/* 左边线 */}
				<line x1={0} y1={0} x2={0} y2={size.height} stroke="yellow" strokeWidth={2} />

				{/* 底边线 */}
				<line x1={0} y1={size.height} x2={size.width} y2={size.height} stroke="yellow" strokeWidth={2} />

				{/* 垂直刻度 - 从下到上 */}
				{Array.from({ length: Math.ceil(size.height / actualSpacing) + 1 }).map((_, i) => {
					const y = size.height - i * actualSpacing;
					const value = i * valueStep; // 直接使用固定步长

					return (
						<g key={`y-${i}`}>
							<line x1={0} y1={y} x2={tickLength} y2={y} stroke="yellow" strokeWidth={1} />
							<text x={tickLength + labelOffset} y={y} fill="yellow" fontSize={10} textAnchor="start" dominantBaseline="middle">
								{value}
							</text>
						</g>
					);
				})}

				{/* 水平刻度 - 从左到右 */}
				{Array.from({ length: Math.ceil(size.width / actualSpacing) + 1 }).map((_, i) => {
					const x = i * actualSpacing;
					const value = i * valueStep; // 直接使用固定步长

					return (
						<g key={`x-${i}`}>
							<line x1={x} y1={size.height} x2={x} y2={size.height - tickLength} stroke="yellow" strokeWidth={1} />
							<text
								x={x}
								y={size.height - tickLength - labelOffset}
								fill="yellow"
								fontSize={10}
								textAnchor="middle"
								dominantBaseline="hanging"
							>
								{value}
							</text>
						</g>
					);
				})}
			</svg>
		</div>
	);
};

export default Ruler90;
