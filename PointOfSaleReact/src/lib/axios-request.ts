import axios, { type AxiosInstance } from "axios";

// Production (same-origin deploy): the backend serves this app,
// so a relative "/api" works with no CORS. In `vite dev` the API is on :8000.
const axiosInstance: AxiosInstance = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.PROD ? "/api" : "http://localhost:8000/api"),
  withCredentials: true, // httpOnly cookies pathauna must
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

export default axiosInstance;
