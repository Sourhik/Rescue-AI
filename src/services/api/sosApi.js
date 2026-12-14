import { apiClient } from './apiClient';
import { formatCreateSOSPayload, normalizeSOSFromBackend } from './backendAdapter';

/**
 * Emergency Reports & SOS API Service connecting directly to Express + MongoDB backend
 */
export const sosApi = {
  /**
   * Check if backend server is online
   */
  async checkHealth() {
    try {
      const res = await apiClient.get('/api/health', { timeout: 3000 });
      return { online: true, data: res };
    } catch (err) {
      return { online: false, error: err.message };
    }
  },

  /**
   * Create a new Emergency Report / SOS record
   * POST /api/emergency-reports
   */
  async createSOS(frontendFormData) {
    const payload = formatCreateSOSPayload(frontendFormData);
    const rawResponse = await apiClient.post('/api/emergency-reports', payload);

    const backendDoc = rawResponse?.data || rawResponse?.sos || rawResponse;

    let finalDoc = backendDoc;
    if (frontendFormData.mediaFiles && frontendFormData.mediaFiles.length > 0 && backendDoc?._id) {
      try {
        const uploadRes = await this.uploadAttachments(backendDoc._id, frontendFormData.mediaFiles);
        finalDoc = uploadRes?.data || uploadRes?.sos || uploadRes || backendDoc;
      } catch (uploadErr) {
        console.warn('Failed to upload media attachments:', uploadErr);
      }
    }

    return normalizeSOSFromBackend(finalDoc, frontendFormData);
  },

  /**
   * List all Emergency Reports
   * GET /api/emergency-reports
   */
  async getAllSOS(filters = {}) {
    let query = '';
    const params = new URLSearchParams();

    if (filters.status) params.append('status', filters.status);
    if (filters.department) params.append('department', filters.department);
    if (filters.userId) params.append('userId', filters.userId);

    const queryString = params.toString();
    if (queryString) {
      query = `?${queryString}`;
    }

    const rawResponse = await apiClient.get(`/api/emergency-reports${query}`);
    const items = Array.isArray(rawResponse)
      ? rawResponse
      : Array.isArray(rawResponse?.data)
      ? rawResponse.data
      : [];

    return items.map((doc) => normalizeSOSFromBackend(doc));
  },

  /**
   * Get one Emergency Report by MongoDB _id or emergencyId
   */
  async getSOSById(id) {
    if (!id) throw new Error('Emergency ID is required');
    const rawResponse = await apiClient.get(`/api/emergency-reports/${id}`);
    const doc = rawResponse?.data || rawResponse?.sos || rawResponse;
    return normalizeSOSFromBackend(doc);
  },

  /**
   * Update report status
   * PATCH /api/emergency-reports/:id/status
   */
  async updateSOSStatus(id, newStatus, extra = {}) {
    if (!id) throw new Error('Emergency ID is required');
    if (!newStatus) throw new Error('Status is required');

    const rawResponse = await apiClient.patch(`/api/emergency-reports/${id}/status`, {
      status: newStatus,
      ...extra,
    });
    const doc = rawResponse?.data || rawResponse?.sos || rawResponse;
    return normalizeSOSFromBackend(doc);
  },

  /**
   * Dual arrival confirmation by citizen ('user') or department ('staff')
   * POST /api/emergency-reports/:id/arrive
   */
  async confirmArrival(id, { role = 'user', deptId, actorName } = {}) {
    if (!id) throw new Error('Emergency ID is required');
    const rawResponse = await apiClient.post(`/api/emergency-reports/${id}/arrive`, {
      role,
      deptId,
      actorName,
    });
    const doc = rawResponse?.data || rawResponse?.sos || rawResponse;
    return normalizeSOSFromBackend(doc);
  },

  /**
   * Submit post-rescue ratings for Rescue Team (1-5) and Website (1-5)
   * POST /api/emergency-reports/:id/rating
   */
  async submitRating(id, { rescueTeamRating, websiteRating, comment = '', submittedBy = '' }) {
    if (!id) throw new Error('Emergency ID is required');
    const rawResponse = await apiClient.post(`/api/emergency-reports/${id}/rating`, {
      rescueTeamRating,
      websiteRating,
      comment,
      submittedBy,
    });
    const doc = rawResponse?.data || rawResponse?.sos || rawResponse;
    return normalizeSOSFromBackend(doc);
  },

  /**
   * Soft cancel an emergency report
   * DELETE /api/emergency-reports/:id
   */
  async cancelSOS(id) {
    if (!id) throw new Error('Emergency ID is required');
    const rawResponse = await apiClient.delete(`/api/emergency-reports/${id}`);
    const doc = rawResponse?.data || rawResponse?.sos || rawResponse;
    return normalizeSOSFromBackend(doc);
  },

  /**
   * Link an additional department to an existing Incident ID
   * POST /api/emergency-reports/:id/departments
   */
  async linkDepartment(id, departmentId) {
    if (!id || !departmentId) return null;
    const rawResponse = await apiClient.post(`/api/emergency-reports/${id}/departments`, {
      departmentId,
    });
    const doc = rawResponse?.data || rawResponse;
    return normalizeSOSFromBackend(doc);
  },

  /**
   * Attach up to 5 photos/videos
   * POST /api/emergency-reports/:id/attachments
   */
  async uploadAttachments(id, files) {
    if (!id) throw new Error('Emergency ID is required for attachment upload');
    if (!files || !files.length) return null;

    const formData = new FormData();
    const filesToUpload = Array.isArray(files) ? files : [files];

    filesToUpload.slice(0, 5).forEach((fileItem) => {
      const rawFile = fileItem.file || fileItem;
      if (rawFile instanceof File || rawFile instanceof Blob) {
        formData.append('files', rawFile, rawFile.name || 'attachment');
      }
    });

    return apiClient.post(`/api/emergency-reports/${id}/attachments`, formData);
  },
};
