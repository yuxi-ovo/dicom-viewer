import { observable, action, makeObservable } from "mobx";

export class DicomToolStore {
	selectedName: string = "";

	constructor() {
		makeObservable(this, {
			selectedName: observable,
			setSelectedName: action.bound,
		});
	}

	setSelectedName(value: string) {
		this.selectedName = value;
	}
}

const dicomToolStore = new DicomToolStore();

export default dicomToolStore;
