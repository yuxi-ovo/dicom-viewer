import React from "react";
import { Button, Flex } from "antd";
import { FolderOpenOutlined } from "@ant-design/icons";
import styles from "./style.module.scss";

interface IShowDicomProps {
	fileInputRef: React.RefObject<HTMLInputElement | null>;
	handleDicmFileUpload: (files: FileList) => void;
}

const ShowDicom: React.FC<IShowDicomProps> = ({ fileInputRef, handleDicmFileUpload }) => (
	<div>
		<Flex justify="flex-start" align="center" className={styles["show-dicom-box"]}>
			<Button type="primary" className={styles["show-btn"]} icon={<FolderOpenOutlined />} onClick={() => fileInputRef.current?.click()}>
				选择 DICOM 文件夹
			</Button>
		</Flex>
		<input
			ref={fileInputRef}
			type="file"
			multiple
			accept=".dcm"
			hidden
			onChange={event => event.target.files && handleDicmFileUpload(event.target.files)}
			{...({ webkitdirectory: "" } as React.InputHTMLAttributes<HTMLInputElement>)}
		/>
	</div>
);

export default ShowDicom;
