// src/config/axiosConfig.js
import axios from 'axios';

// Configurează axios să trimită automat token-ul
const token = localStorage.getItem('token'); // sau sessionStorage, sau din Redux/Context

if (token) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

// Interceptor pentru a adăuga token-ul la toate cererile
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor pentru a gestiona răspunsurile 401
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expirat sau invalid - redirecționează la login
      localStorage.removeItem('token');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default axios;