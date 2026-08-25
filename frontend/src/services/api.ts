import axios from 'axios';
import { User, Project, Rubbing, Character, Tag, Review, CharacterVersion, DashboardStats } from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (username: string, password: string) =>
    api.post<{ token: string; user: User }>('/auth/login', { username, password }),
  register: (username: string, password: string, email: string) =>
    api.post<{ token: string; user: User }>('/auth/register', { username, password, email }),
};

export const projectAPI = {
  getAll: () => api.get<Project[]>('/projects'),
  getById: (id: number) => api.get<Project>(`/projects/${id}`),
  create: (data: { name: string; description: string }) =>
    api.post<Project>('/projects', data),
  update: (id: number, data: { name: string; description: string; status: string }) =>
    api.put<Project>(`/projects/${id}`, data),
  delete: (id: number) => api.delete(`/projects/${id}`),
};

export const rubbingAPI = {
  getAll: (projectId?: number) =>
    api.get<Rubbing[]>('/rubbings', { params: projectId ? { project_id: projectId } : {} }),
  getById: (id: number) => api.get<Rubbing>(`/rubbings/${id}`),
  create: (data: { project_id: number; name: string; image_url: string }) =>
    api.post<Rubbing>('/rubbings', data),
  update: (id: number, data: { name: string; image_url: string; status: string }) =>
    api.put<Rubbing>(`/rubbings/${id}`, data),
  delete: (id: number) => api.delete(`/rubbings/${id}`),
};

export const characterAPI = {
  getAll: (rubbingId?: number, status?: string) =>
    api.get<Character[]>('/characters', { params: { rubbing_id: rubbingId, status } }),
  getById: (id: number) => api.get<Character>(`/characters/${id}`),
  create: (data: Partial<Character>) =>
    api.post<Character>('/characters', data),
  update: (id: number, data: Partial<Character>) =>
    api.put<Character>(`/characters/${id}`, data),
  delete: (id: number) => api.delete(`/characters/${id}`),
  getVersions: (id: number) => api.get<CharacterVersion[]>(`/characters/${id}/versions`),
  addTag: (id: number, tagId: number) =>
    api.post(`/characters/${id}/tags`, { tag_id: tagId }),
  removeTag: (id: number, tagId: number) =>
    api.delete(`/characters/${id}/tags/${tagId}`),
};

export const tagAPI = {
  getAll: () => api.get<Tag[]>('/tags'),
  create: (data: { name: string; color: string }) =>
    api.post<Tag>('/tags', data),
  update: (id: number, data: { name: string; color: string }) =>
    api.put<Tag>(`/tags/${id}`, data),
  delete: (id: number) => api.delete(`/tags/${id}`),
};

export const reviewAPI = {
  getByCharacter: (characterId: number) =>
    api.get<Review[]>(`/reviews/character/${characterId}`),
  create: (data: { character_id: number; comment: string; status?: string }) =>
    api.post<Review>('/reviews', data),
  delete: (id: number) => api.delete(`/reviews/${id}`),
};

export const dashboardAPI = {
  getStats: () => api.get<DashboardStats>('/dashboard'),
};

export default api;
