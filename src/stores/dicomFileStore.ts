import { DicmDisplayModeType } from "@/types/dicom";
import { action, makeObservable, observable } from "mobx";

export class DicomFileStore {
	widgetCollapsed = false;
	isLoadingDicom = false;
	currentDicomType: DicmDisplayModeType = "volume";
	interViewDicomFileList: FileList | null = null;
	dicomLocalFileList: FileList | null = null;

	constructor() {
		makeObservable(this, {
			widgetCollapsed: observable,
			setWidgetCollapsed: action.bound,
			isLoadingDicom: observable,
			setIsLoadingDicom: action.bound,
			currentDicomType: observable,
			setCurrentDicomType: action.bound,
			interViewDicomFileList: observable,
			setInterViewDicomFileList: action.bound,
			dicomLocalFileList: observable,
			setDicomLocalFileList: action.bound,
		});
	}

	setWidgetCollapsed(value: boolean) {
		this.widgetCollapsed = value;
	}

	setIsLoadingDicom(value: boolean) {
		this.isLoadingDicom = value;
	}

	setCurrentDicomType(value: DicmDisplayModeType) {
		this.currentDicomType = value;
	}

	setInterViewDicomFileList(fileList: FileList | null) {
		this.interViewDicomFileList = fileList;
	}

	setDicomLocalFileList(fileList: FileList | null) {
		this.dicomLocalFileList = fileList;
	}

	// Remote library access was intentionally removed from the standalone viewer.
	async getFileContent(_filePath: string): Promise<any> {
		throw new Error("远程 DICOM 文件库在本地浏览器版本中不可用。");
	}

	async getFileContentWithMultiplet(_filePaths: string[]): Promise<any> {
		throw new Error("远程 DICOM 文件库在本地浏览器版本中不可用。");
	}
}

const dicomFileStore = new DicomFileStore();

export default dicomFileStore;
