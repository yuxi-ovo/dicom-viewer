import React, { useEffect } from "react";
import { ConfigProvider, theme } from "antd";
import "@/i18n";
import { DEFAULT_THEME, THEME } from "@/config/theme";
import { DEVICE_NAME, DEVICE_SIZE_NAME } from "@/config/device";
import { DEFAULT_LANGUAGE } from "@/config/language";
import { getLanguage } from "@/utils/language";
import { getTheme } from "@/utils/theme";
import languageStore from "@/stores/languageStore";
import themeStore from "@/stores/themeStore";
import { useStore } from "@/store";
import { observer } from "mobx-react";
import Dicom from "@/pages/Dicom";

languageStore.setLanguage(getLanguage() || DEFAULT_LANGUAGE);
themeStore.setTheme(getTheme() || DEFAULT_THEME);

const App: React.FC = observer(() => {
	const { themeStore, deviceStore } = useStore();

	useEffect(() => {
		document.getElementById("global-dicom_viewer-loading")?.remove();

		const setDeviceNameAndSize = () => {
			const width = window.innerWidth;
			const height = window.innerHeight;
			const userAgent = navigator.userAgent.toLowerCase();
			const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent);
			const isTablet = /(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk|(puffin(?!.*(IP|AP|WP))))/i.test(userAgent);

			deviceStore.setDeviceWidth(width);
			deviceStore.setDeviceHeight(height);
			deviceStore.setDeviceName(isTablet ? DEVICE_NAME.tablet : isMobile ? DEVICE_NAME.mobile : DEVICE_NAME.desktop);
			deviceStore.setDeviceSizeName(
				width <= 576 ? DEVICE_SIZE_NAME.mobile_size : width <= 768 ? DEVICE_SIZE_NAME.tablet_size : DEVICE_SIZE_NAME.desktop_size
			);
		};

		setDeviceNameAndSize();
		window.addEventListener("resize", setDeviceNameAndSize);
		return () => window.removeEventListener("resize", setDeviceNameAndSize);
	}, [deviceStore]);

	return (
		<ConfigProvider
			theme={{
				token: THEME[themeStore.currentTheme]?.token,
				components: THEME[themeStore.currentTheme]?.components,
				algorithm: themeStore.currentTheme === "dark" ? [theme.darkAlgorithm] : [theme.defaultAlgorithm],
			}}
		>
			<Dicom />
		</ConfigProvider>
	);
});

export default App;
