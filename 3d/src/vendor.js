// 3D 引擎 three.js 需要用到的部分（由 build.js 打包成單一檔案）
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
window.THREE = THREE; window.OrbitControls = OrbitControls;
