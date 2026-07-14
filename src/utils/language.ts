import { LANGUAGE_KEY } from "@/config/language";
import i18n from "@/i18n";
import {setLocalStorage, getLocalStorage, removeLocalStorage} from "./localStorage"

export const setLanguage = (language: string) => {
    setLocalStorage(LANGUAGE_KEY, language)
    i18n.changeLanguage(language)
};

export const getLanguage = () => {
    return getLocalStorage(LANGUAGE_KEY);
};

export const removeLanguage = () => {
    removeLocalStorage(LANGUAGE_KEY);
};