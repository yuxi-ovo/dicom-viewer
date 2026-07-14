import { observable, action, makeObservable, reaction } from 'mobx';
import { removeTheme, setTheme } from '@/utils/theme';
import { DEFAULT_THEME } from '@/config/theme';

export class ThemeStore {
    currentTheme: string = DEFAULT_THEME;

    constructor() {
        makeObservable(this, {
            currentTheme: observable,
            setTheme: action.bound,
        });
        // // 当currentTheme值未变时不会触发setTheme更新，退出登录时不会更新localStorage
        // reaction(
        //     () => this.currentTheme,
        //     currentTheme => {
        //         if (currentTheme) {
        //             setTheme(currentTheme);
        //         } else {
        //             removeTheme();
        //         }
        //     }
        // );
    }

    setTheme(value: string){
        this.currentTheme = value;
        if (value) {
            setTheme(value);
        } else {
            removeTheme();
        }
    }

}

const themeStore = new ThemeStore();

export default themeStore;
