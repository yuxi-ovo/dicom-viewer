import { observable, action, makeObservable } from 'mobx';
import { DEVICE_NAME, DEVICE_SIZE_NAME } from '@/config/device';

export class DeviceStore {
    deviceWidth: number = 0;
    deviceHeight: number = 0;
    deviceName: string = DEVICE_NAME.desktop;
    deviceSizeName: string = DEVICE_SIZE_NAME.desktop_size;

    constructor() {
        makeObservable(this, {
            deviceWidth: observable,
            deviceHeight: observable,
            deviceName: observable,
            deviceSizeName: observable,
            setDeviceWidth: action.bound,
            setDeviceHeight: action.bound,
            setDeviceName: action.bound,
            setDeviceSizeName: action.bound,
        });
    }

    setDeviceWidth(value: number){
        this.deviceWidth = value;
    }

    setDeviceHeight(value: number){
        this.deviceHeight = value;
    }

    setDeviceName(value: string){
        this.deviceName = value;
    }

    setDeviceSizeName(value: string){
        this.deviceSizeName = value;
    }

}

const deviceStore = new DeviceStore();

export default deviceStore;
