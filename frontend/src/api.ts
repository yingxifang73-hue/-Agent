import axios from 'axios';

// 本地开发用 localhost:8001，部署后前端和后端同域，用相对路径
const BASE_URL = process.env.REACT_APP_API_URL || '';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 300000,
});

export interface AnalyzeRequest {
  keyword: string;
  audience: string;
  category: string;
}

export interface ScriptRequest {
  keyword: string;
  audience: string;
  category: string;
  brand_tone?: string;
  trend_analysis?: any;
}

export const analyzeAPI = (data: AnalyzeRequest) =>
  api.post('/api/analyze', data);

export const generateScriptsAPI = (data: ScriptRequest) =>
  api.post('/api/generate-scripts', data);

export const qualityCheckAPI = (script: any, keyword: string) =>
  api.post('/api/quality-check', { script, keyword });

export const uploadMaterialsAPI = (files: File[]) => {
  const formData = new FormData();
  files.forEach(f => formData.append('files', f));
  return api.post('/api/upload-materials', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const renderVideoAPI = (
  jobId: string,
  scriptIndex: number,
  keyword: string,
  scriptsJson: string,
  voiceName: string = ''
) => {
  const formData = new FormData();
  formData.append('job_id', jobId);
  formData.append('script_index', String(scriptIndex));
  formData.append('keyword', keyword);
  formData.append('scripts_json', scriptsJson);
  formData.append('voice_name', voiceName);
  return api.post('/api/render-video', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const listVoicesAPI = () => api.get('/api/tts/voices');

export const renderStatusAPI = (renderId: string) =>
  api.get(`/api/render-status/${renderId}`, { timeout: 10000 });

export const listJobsAPI = () => api.get('/api/jobs');

export const deleteJobAPI = (filename: string) => api.delete(`/api/jobs`, { params: { filename } });

export const deletePreviewAPI = (filename: string) => api.delete(`/api/jobs/preview`, { params: { filename } });

export const saveJobAPI = (filename: string) => api.post(`/api/jobs/save`, null, { params: { filename } });

export const renameJobAPI = (oldFilename: string, newFilename: string) =>
  api.patch('/api/jobs/rename', null, { params: { old_filename: oldFilename, new_filename: newFilename } });

export const setCoverAPI = (filename: string, thumbIndex: number) =>
  api.post('/api/jobs/set-cover', null, { params: { filename, thumb_index: thumbIndex } });
