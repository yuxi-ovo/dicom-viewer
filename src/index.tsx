// import process from 'process';
// import { Buffer } from 'buffer';
import React from 'react';
import ReactDOM from 'react-dom/client';
import '@ant-design/v5-patch-for-react-19';
// 使用normalize.css会导致input输入框出现白色背景等问题
// import 'normalize.css';
import './index.css';
import App from './App';
import { StoreProvider } from './store';
// window.process = process;
// window.Buffer = Buffer;

const root = ReactDOM.createRoot(
    document.getElementById('root') as HTMLElement
);
root.render(
    <StoreProvider>
        <App />
    </StoreProvider>
);
