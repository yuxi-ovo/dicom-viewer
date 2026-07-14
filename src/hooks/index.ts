import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { DEVICE_NAME, DEVICE_SIZE_NAME } from "@/config/device";
import { IPixelForgeListType } from "@/types";
import { useStore } from "@/store";

/**
 * 获取屏幕尺寸
 * @returns 屏幕尺寸对应的缩写对象
 */
export const useBreakpoint = () => {
	const [screenSize, setScreenSize] = useState({
		xs: false,
		sm: false,
		md: false,
		lg: false,
		xl: false,
		xxl: false,
	});

	useEffect(() => {
		const handleResize = () => {
			const width = window.innerWidth;
			setScreenSize({
				// Mobile
				xs: width < 576,
				// Tablet
				sm: width >= 576,
				// Desktop Small
				md: width >= 768,
				// Desktop Medium
				lg: width >= 992,
				// Desktop Large
				xl: width >= 1200,
				// Desktop Extra Large
				xxl: width >= 1600,
			});
		};

		handleResize();
		window.addEventListener("resize", handleResize);
		return () => window.removeEventListener("resize", handleResize);
	}, []);

	return screenSize;
};

/**
 * 根据屏幕尺寸获取设备类型名称
 * @returns 设备类型名称(Mobile | Tablet | Desktop)和设备尺寸类型名称(Mobile-Size | Tablet-Size | Desktop-Size)
 * 放到App组件里面直接用比较好，这样只需要执行一次。如果当做Hooks那么每次调用都要在执行一次
 */
export const useDeviceInfo = () => {
	// Mobile Tablet Desktop
	const [deviceName, setDeviceName] = useState(DEVICE_NAME.desktop);
	// Mobile-Size Tablet-Size Desktop-Size
	const [deviceSizeName, setDeviceSizeName] = useState(DEVICE_SIZE_NAME.desktop_size);

	useEffect(() => {
        const checkDeviceNameAndSize = () => {
			const width = window.innerWidth;
            let currentDeviceName = DEVICE_NAME.desktop;
            let currentDeviceSizeName = DEVICE_SIZE_NAME.desktop_size;

            const userAgent = navigator.userAgent.toLowerCase();
            const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent);
            const isTablet = /(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk|(puffin(?!.*(IP|AP|WP))))/i.test(userAgent);
            
            // 检测触摸能力
            const hasTouchScreen = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    
            if (isTablet || (hasTouchScreen && width >= 768 && width < 1024)) {
                currentDeviceName = DEVICE_NAME.tablet;
            } else if (isMobile || hasTouchScreen) {
                currentDeviceName = DEVICE_NAME.mobile;
            } else {
                currentDeviceName = DEVICE_NAME.desktop;
            }

			if (width < 576) {
				currentDeviceSizeName = DEVICE_SIZE_NAME.mobile_size;
			} else if (width < 768) {
				currentDeviceSizeName = DEVICE_SIZE_NAME.tablet_size;
			} else {
				currentDeviceSizeName = DEVICE_SIZE_NAME.desktop_size;
			}

            return {
                currentDeviceName,
                currentDeviceSizeName
            }
        };

        const setDeviceNameAndSize = () => {
            const { currentDeviceName, currentDeviceSizeName } = checkDeviceNameAndSize();
            setDeviceName(currentDeviceName);
            setDeviceSizeName(currentDeviceSizeName);
            
            // // 在body标签上添加设备类型和设备尺寸类名
            // for (const key in DEVICE_NAME) {
            //     const keyName = key as keyof typeof DEVICE_NAME;
            //     if(currentDeviceName !== DEVICE_NAME[keyName]){
            //         document.body.classList.remove(DEVICE_NAME[keyName]);
            //     }
            // }
            // for (const key in DEVICE_SIZE_NAME) {
            //     const keyName = key as keyof typeof DEVICE_SIZE_NAME;
            //     if(currentDeviceSizeName !== DEVICE_SIZE_NAME[keyName]){
            //         document.body.classList.remove(DEVICE_SIZE_NAME[keyName]);
            //     }
            // }
            // document.body.classList.add(currentDeviceName)
            // document.body.classList.add(currentDeviceSizeName)

            document.documentElement.dataset.device = currentDeviceName;
            document.documentElement.dataset.device_size = currentDeviceSizeName;
        }

        setDeviceNameAndSize()
		window.addEventListener("resize", setDeviceNameAndSize);

		return () => window.removeEventListener("resize", setDeviceNameAndSize);
	}, []);

	return { deviceName, deviceSizeName };
};

/**
 * React建议：如果你正在编写一个 自定义 Hook，建议将它返回的任何函数包裹在 useCallback 中
 * 解析地址栏参数
 * @returns 操作地址栏参数的方法
 */
export const useQueryParams = () => {
	const [searchParams, setSearchParams] = useSearchParams();

	const getQueryParam = useCallback((key: string): string => {
        return searchParams.get(key) || "";
    }, [searchParams]);

	const setQueryParam = useCallback((key: string, value?: string | null): void => {
        const newParams = new URLSearchParams(searchParams);
        if (value == null || value.trim() === "") {
            newParams.delete(key);
        } else {
            newParams.set(key, value);
        }
        setSearchParams(newParams);
    }, [searchParams, setSearchParams]);

	const setQueryParams = useCallback((params: Record<string, string | null | undefined>): void => {
        const newParams = new URLSearchParams(searchParams);
        Object.entries(params).forEach(([key, value]) => {
            if (value == null || value.trim() === "") {
                newParams.delete(key);
            } else {
                newParams.set(key, value);
            }
        });
        setSearchParams(newParams);
    }, [searchParams, setSearchParams]);

	const paramToObject = useCallback((): Record<string, string> => {
        return Object.fromEntries(searchParams);
    }, [searchParams]);

	const paramToString = useCallback((data: Record<string, string>): string => {
        return new URLSearchParams(data).toString();
    }, []);

	return {
		getQueryParam,
		setQueryParam,
		setQueryParams,
		paramToObject,
        paramToString,
		searchParams,
	};
}

/**
 * 
 * @returns 根据屏幕尺寸返回列表类型
 */
export const useListType = () => {
    const { deviceStore } = useStore();
    const { deviceSizeName } = deviceStore

    const [listType, setListType] = useState<IPixelForgeListType>(deviceSizeName !== DEVICE_SIZE_NAME.desktop_size ? "card" : "table");
    
    useEffect(() => {
        setListType(deviceSizeName !== DEVICE_SIZE_NAME.desktop_size ? "card" : "table");
    }, [deviceSizeName])

	return { listType, setListType };
};

/**
 * 
 * @returns 根据屏幕尺寸宽度返回列表类型
 */
export const useListTypeWithWidth = (switchWidth: number) => {
    const { deviceStore } = useStore();
    const { deviceWidth } = deviceStore

    const [listType, setListType] = useState<IPixelForgeListType>(deviceWidth <= switchWidth ? "card" : "table");
    
    useEffect(() => {
        setListType(deviceWidth <= switchWidth ? "card" : "table");
    }, [deviceWidth, switchWidth])

	return { listType, setListType };
};