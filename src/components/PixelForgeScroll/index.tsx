import React from "react";

import styles from './style.module.scss';
import { observer } from "mobx-react";
import { useStore } from "@/store";
import { DEVICE_NAME } from "@/config/device";

interface IPixelForgeScrollProps {
    // 内容内边距，滚动条边距为内容内边距的一半
    contentPadding: number;
    // 自定义设置滚动条边距。当有此选项时。使用该选项值覆盖滚动条边距
    scrollPadding?: number;
    children?: React.ReactNode;
}

const PixelForgeScroll: React.FC<IPixelForgeScrollProps> = observer((props) => {
    const { deviceStore } = useStore();
    const { deviceName } = deviceStore;
    return (
        <div className={styles["pixel-forge-scroll-container"]} style={{
            padding: `${props.contentPadding}px ${deviceName === DEVICE_NAME.desktop ? props.contentPadding / 2 : 0}px ${props.contentPadding}px ${props.contentPadding}px`
        }}>
            <div className={styles["pixel-forge-scroll-box"]} style={{
                paddingRight: props.scrollPadding === undefined ? `${deviceName === DEVICE_NAME.desktop ? props.contentPadding / 2 : props.contentPadding}px` : `${props.scrollPadding}px`
            }}>
                {
                    props.children
                }
            </div>
        </div>
    );
});

export default PixelForgeScroll;
