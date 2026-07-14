import { observable, action, makeObservable, reaction } from 'mobx';
import { removeLanguage, setLanguage } from '@/utils/language';
import { DEFAULT_LANGUAGE } from '@/config/language';

export class LanguageStore {
    language: string = DEFAULT_LANGUAGE;

    constructor() {
        makeObservable(this, {
            language: observable,
            // 使用.bound后会强制this永远指向类的实例对象。这样在其他地方解构出方法后，就可以直接调用。否则调用时this可能指向undefined(严格模式)或者windows(非严格模式)
            setLanguage: action.bound,
        });
        // // 当language值未变时不会触发setLanguage更新，退出登录时不会更新localStorage
        // reaction(
        //     () => this.language,
        //     language => {
        //         if (language) {
        //             setLanguage(language);
        //         } else {
        //             removeLanguage();
        //         }
        //     }
        // );
    }

    setLanguage(value: string){
        this.language = value;
        if (value) {
            setLanguage(value);
        } else {
            removeLanguage();
        }
    }

}

const languageStore = new LanguageStore();

export default languageStore;
