import "./style.css";

import * as THREE from "three";

import { SceneManager } from "./core/SceneManager";
import { Room } from "./objects/Room";
import { Chair } from "./objects/Chair";

// Initialize Scene
const sceneManager = new SceneManager();
const scene = sceneManager.getScene();

// Create Room
const room = new Room();
room.create(scene);

// Create Chair
const chair = new Chair();
chair.create(scene);

// Lighting
const ambientLight = new THREE.HemisphereLight(0xffffff, 0x444444, 2.0);

scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 3.0);

directionalLight.position.set(3, 7, 4);
directionalLight.castShadow = true;

directionalLight.shadow.mapSize.set(2048, 2048);

scene.add(directionalLight);
