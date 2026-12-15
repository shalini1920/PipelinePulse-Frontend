
import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8081",
});

export const getBuilds = async () => {
  const response = await API.get("/api/builds");
  return response.data;
};

export const getDockerContainers = async () => {
  const response = await API.get("/api/docker/containers");
  return response.data;
};

export const getDeployments = async () => {
  const response = await API.get("/api/deployments");
  return response.data;
};

export default API;
