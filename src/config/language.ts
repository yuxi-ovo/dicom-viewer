import { SYSTEM_PREFIX } from ".";

export const LANGUAGE_KEY = `${SYSTEM_PREFIX}-language`;
export const DEFAULT_LANGUAGE = "zh";
export const LANGUAGE_ITEM: {label: string, value: string}[] = [
    { label: "En", value: "en" },
	{ label: "中文", value: "zh" }
];

export type ILanguageKey = "en" | "zh";