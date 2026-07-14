import { SYSTEM_PREFIX, TOKEN_KEY } from "@/config";

export const setLocalStorage = (key: string, value: string) => {
	if (window.localStorage) {
		window.localStorage.setItem(key, value);
	}
};

export const getLocalStorage = (key: string) => {
	if (window.localStorage) {
		return window.localStorage.getItem(key);
	}
	return null;
};

export const removeLocalStorage = (key: string) => {
	if (window.localStorage) {
		window.localStorage.removeItem(key);
	}
};

export const clearLocalStorage = () => {
	const keys: any = [];
	if (window.localStorage) {
		for (let i = 0; i < window.localStorage.length; i++) {
			const key = window.localStorage.key(i) as string;
			if (key.toLowerCase().startsWith(SYSTEM_PREFIX)) {
				keys.push(key);
			}
		}
		keys.forEach((key: string) => {
			removeLocalStorage(key);
		});
		// window.localStorage.clear()
	}
};

export const clearLocalStorageWithoutToken = () => {
	const keys: any = [];
	if (window.localStorage) {
		for (let i = 0; i < window.localStorage.length; i++) {
			const key = window.localStorage.key(i) as string;
			if (key !== TOKEN_KEY && key.toLowerCase().startsWith(SYSTEM_PREFIX)) {
				keys.push(key);
			}
		}
		keys.forEach((key: string) => {
			removeLocalStorage(key);
		});
		// window.localStorage.clear()
	}
};