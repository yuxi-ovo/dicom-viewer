// 如果用换肤，需要给body标签添加class="Dark-Theme"，防止antd生成的元素不在root元素标签里面
import { SYSTEM_PREFIX } from ".";

export const THEME_KEY = `${SYSTEM_PREFIX}-theme`;
export const DEFAULT_THEME: "dark" | "light" = "dark";
export const THEME_OPTION = [
    { label: "Dark", value: "dark" },
    { label: "Light", value: "light" }
];
export const MENU_THEME_ITEM: any = {
    dark: "Dark-Theme",
    light: "Light-Theme"
}

export const THEME: any = {
    dark: {
        token: {
            colorPrimary: '#28E7BA', // 自定义主色
            colorBgContainer: '#1f1f1f', // 自定义容器背景色
            colorBgLayout: '#000000', // 自定义背景色
            colorText: '#ffffff', // 自定义 Layout 背景色
            colorLink: '#28E7BA',
            colorBgMask: 'rgba(0,0,0,0.65)'
        },
        components: {
            Menu: {
                subMenuItemBg: "rgba(14, 24, 51, 0.7)",
                popupBg: "rgba(14, 24, 51, 0.7)",
                darkSubMenuItemBg: "unset",
                darkPopupBg: "rgba(14, 24, 51, 0.7)",
                algorithm: true,
                // menu底部border分割线的颜色
                colorSplit: "rgba(5,5,5,0.06)"
            },
            Carousel: {
                arrowSize: 30
            },
            Card: {
                bodyPadding: 16,
                bodyPaddingSM: 10
            }
        }
    },
    light: {
        token: {
            colorPrimary: '#1677ff', // 自定义主色
            colorBgContainer: '#ffffff', // 自定义容器背景色
            colorBgLayout: '#555555', // 自定义背景色
            colorText: '#000000', // 自定义文本颜色
            colorLink: '#1677ff',
            colorBgMask: 'rgba(0,0,0,0.55)'
        },
        components: {
            Menu: {
                subMenuItemBg: "#ffffff",
                popupBg: "#ffffff",
                darkSubMenuItemBg: "#ffffff",
                darkPopupBg: "#ffffff",
                algorithm: true,
                // menu底部border分割线的颜色
                colorSplit: "rgba(5,5,5,0.06)"
            },
            Carousel: {
                arrowSize: 30
            },
            Card: {
                bodyPadding: 16,
                bodyPaddingSM: 10
            }
        }
    }
}
