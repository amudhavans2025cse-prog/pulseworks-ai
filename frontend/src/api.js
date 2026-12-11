import axios from "axios"

export const API_URL = (import.meta.env.VITE_API_URL).replace(/\/$/, " https://pulseworks-ai-2-a1mw.onrender.com")

const api = axios.create({ baseURL: API_URL })

api.interceptors.request.use((config)=>{
    const token = localStorage.getItem("token")
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

export default api


api.interceptors.response.use(
    (response) => response,
    (error) => {
        const isLoginRequest = error.config?.url?.includes("/api/auth/");
        if (error.response?.status === 401 && !isLoginRequest) {
            localStorage.removeItem("token");
            window.location.assign("/login");
        }
        return Promise.reject(error);
    }
)