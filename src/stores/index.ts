import languageStore, { LanguageStore } from "./languageStore";
import themeStore, { ThemeStore } from "./themeStore";
import deviceStore, { DeviceStore } from "./deviceStore";
import dicomToolStore, { DicomToolStore } from "./dicomToolStore";
import dicomRecordStore, { DicomRecordStore } from "./dicomRecordStore";
import dicomWidgetStore, { DicomWidgetStore } from "./dicomWidgetStore";
import dicomFileStore, { DicomFileStore } from "./dicomFileStore";

export type RootStore = {
	languageStore: LanguageStore;
	themeStore: ThemeStore;
	deviceStore: DeviceStore;
	dicomToolStore: DicomToolStore;
	dicomRecordStore: DicomRecordStore;
	dicomWidgetStore: DicomWidgetStore;
	dicomFileStore: DicomFileStore;
};

const rootStore: RootStore = {
	languageStore,
	themeStore,
	deviceStore,
	dicomToolStore,
	dicomRecordStore,
	dicomWidgetStore,
	dicomFileStore,
};

export default rootStore;
