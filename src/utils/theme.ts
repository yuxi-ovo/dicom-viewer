import { MENU_THEME_ITEM, THEME_KEY } from "@/config/theme";
import {setLocalStorage, getLocalStorage, removeLocalStorage} from "./localStorage"

export const setTheme = (theme: string) => {
    // for (const key in MENU_THEME_ITEM) {
    //     if(theme !== key){
    //         document.body.classList.remove(MENU_THEME_ITEM[key]);
    //     }
    // }
    // document.body.classList.add(MENU_THEME_ITEM[theme])
    document.documentElement.dataset.theme = MENU_THEME_ITEM[theme];
    
    setLocalStorage(THEME_KEY, theme);
};

export const getTheme = () => {
    return getLocalStorage(THEME_KEY);
};

export const removeTheme = () => {
    removeLocalStorage(THEME_KEY);
};