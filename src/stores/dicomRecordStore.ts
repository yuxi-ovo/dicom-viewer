import { IDicomRecord } from "@/types";
import { observable, action, makeObservable } from "mobx";

export class DicomRecordStore {
	recordList: IDicomRecord[] = [];

	constructor() {
		makeObservable(this, {
			recordList: observable,
			addRecord: action.bound,
		});
	}

	addRecord(value: IDicomRecord) {
		this.recordList.unshift({
            ...value,
            id: this.recordList.length + 1
        });
	}
}

const dicomRecordStore = new DicomRecordStore();

export default dicomRecordStore;
