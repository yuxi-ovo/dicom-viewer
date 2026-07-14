import i18n from "i18next";
import enUsTrans from "./locales/en.json";
import zhCnTrans from "./locales/zh.json";
import { initReactI18next } from "react-i18next";
import { DEFAULT_LANGUAGE } from "./config/language";
import { getLanguage } from "./utils/language";

i18n.use(initReactI18next).init({
    resources: {
        en: {
            translation: enUsTrans,
        },
        zh: {
            translation: zhCnTrans,
        },
    },
    lng: getLanguage() || DEFAULT_LANGUAGE,
    //默认语言
    fallbackLng: getLanguage() || DEFAULT_LANGUAGE,
    debug: false,
    interpolation: {
        escapeValue: false,
    },
});

export default i18n;
