export type Result<T> = {
	/** 状态码 */
	code: number;
	/** 错误码 */
	errno: number;
	/** 状态提示 */
	message: IInternational | any;
	/** 返回数据 */
	data: T;
};

export type ListData<T> = {
	records: T;
};

export type ListAndCountData<T> = {
	total: number;
	records: T;
};

export interface IInternational {
	en: string;
	zh: string;
}

export type IPixelForgeListType = "table" | "card";

export type IStatusKey = "Active" | "Deleted";


export interface IKeyPair {
    publicKey: string;
    keyId: string;
    timestamp: string;
    expiresAt: string;
}

export interface IUser {
	id: number;
	name: string;
	password?: string;
	email?: string;
	token?: string;
	role_ids?: string;
	roles?: number[];
	role_names: string[];
	language?: string;
	theme?: string;
	page_size?: number;
	delete?: boolean;
	created_at?: string;
	updated_at?: string;
}

export interface IRole {
	id: number;
	name: string;
	delete?: boolean;
}

export interface IMap {
	id: number;
	name: string;
	normal_data: number;
	disease_data: number;
}

export interface IBones {
	id: number;
	name: string;
	group: string;
	group_name: string;
	normal_data: number;
	deformation_data: number;
	disease_data: number;
}

export interface ISample {
	id: number;
	type: string;
	index: number;
	color: string;
	min: number;
	max: number;
}

export interface IDicomRecord {
	id?: number | string;
	name: string;
	imageName: string;
	value: string;
	uid: string;
	data: any;
	toolName: string;
	vp: any;
}

export interface IPublicDicomFileObj {
	name: string,
    data: IDicomFileObj[]
}

export interface IDicomFileObj {
	data: IDicomFile,
    children: IDicomFile[]
}

export interface IDicomFile {
	id: number | string;
	name: string;
	type: string;
	preview_path: string;
	folder_path: string;
    tissue_name: string | null;
    parent_id: number;
    info: any;
	upload_file_name?: string;
    tissue_type?: string;
    pathological_condition?: string;
}
