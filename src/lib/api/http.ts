// command: http-survey-api-implementation
import { authClient } from '../auth-client';
import {
  FormType,
  Lecturer,
  Period,
  Question,
  StaffUser,
  Student,
  SubmissionAnswer,
  SurveyApi,
  SurveyStatusSummary,
} from './types';

let cachedUser: { student?: Student; staffUser?: StaffUser; isAdmin?: boolean } | null = null;

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Request failed (${res.status})`);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/csv')) {
    return (await res.text()) as unknown as T;
  }
  return res.json() as Promise<T>;
}

export async function syncSessionFromServer(): Promise<{ student?: Student; staffUser?: StaffUser; isAdmin?: boolean } | null> {
  try {
    const res = await fetch('/api/me', { credentials: 'include' });
    if (!res.ok) {
      cachedUser = null;
      return null;
    }
    const me = (await res.json()) as { student?: Student; staffUser?: StaffUser; isAdmin?: boolean };
    cachedUser = me;
    return me;
  } catch {
    cachedUser = null;
    return null;
  }
}

export const httpApi: SurveyApi = {
  async login(nim: string, password?: string) {
    const { error } = await authClient.signIn.username({
      username: nim.trim(),
      password: password || 'password123',
    });

    if (error) {
      return { error: error.message || 'NIM/username atau password salah.' };
    }

    const me = await syncSessionFromServer();
    if (!me) {
      return { error: 'Gagal memuat profil pengguna dari server.' };
    }
    return me;
  },

  async logout() {
    await authClient.signOut();
    cachedUser = null;
  },

  getCurrentUser() {
    return cachedUser;
  },

  async getActivePeriod() {
    return request<Period | null>('/api/periods/active');
  },

  async getQuestions(formType: FormType) {
    return request<Question[]>(`/api/questions?formType=${encodeURIComponent(formType)}`);
  },

  async getAllQuestions() {
    return request<Question[]>('/api/admin/questions');
  },

  async saveQuestion(question: Omit<Question, 'id'> & { id?: string }) {
    await request('/api/admin/questions', {
      method: 'POST',
      body: JSON.stringify(question),
    });
  },

  async getLecturersForStudent(_studentId: string) {
    return request<{ lecturer: Lecturer; completed: boolean }[]>('/api/lecturers');
  },

  async getSurveyStatus(_studentId: string) {
    return request<SurveyStatusSummary>('/api/survey-status');
  },

  async submitSurvey(formType: FormType, answers: SubmissionAnswer[], lecturerId?: string) {
    try {
      return await request<{ success: boolean; error?: string }>('/api/submissions', {
        method: 'POST',
        body: JSON.stringify({ formType, answers, lecturerId }),
      });
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Gagal mengirimkan survey',
      };
    }
  },

  async getPeriods() {
    return request<Period[]>('/api/admin/periods');
  },

  async setActivePeriod(periodId: string) {
    await request(`/api/admin/periods/${encodeURIComponent(periodId)}/activate`, {
      method: 'POST',
    });
  },

  async createPeriod(nama: string) {
    return request<Period>('/api/admin/periods', {
      method: 'POST',
      body: JSON.stringify({ nama }),
    });
  },

  async getMonitoringData() {
    return request<{ student: Student; status: SurveyStatusSummary }[]>('/api/admin/monitoring');
  },

  async importStudentsCSV(csvText: string) {
    return request<{ imported: number; failed: number; errors: string[] }>(
      '/api/admin/import/students-csv',
      {
        method: 'POST',
        body: JSON.stringify({ csvText }),
      }
    );
  },

  async importLecturersCSV(csvText: string) {
    return request<{ imported: number; failed: number; errors: string[] }>(
      '/api/admin/import/lecturers-csv',
      {
        method: 'POST',
        body: JSON.stringify({ csvText }),
      }
    );
  },

  async importStudentsExcel(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return request<{ imported: number; failed: number; errors: string[] }>(
      '/api/admin/import/students-excel',
      {
        method: 'POST',
        body: formData,
      }
    );
  },

  async importTendikCSV(csvText: string) {
    return request<{ imported: number; failed: number; errors: string[] }>(
      '/api/admin/import/tendik',
      {
        method: 'POST',
        body: JSON.stringify({ csvText }),
      }
    );
  },

  async importTendikExcel(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return request<{ imported: number; failed: number; errors: string[] }>(
      '/api/admin/import/tendik/excel',
      {
        method: 'POST',
        body: formData,
      }
    );
  },

  async importLecturersExcel(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return request<{ imported: number; failed: number; errors: string[] }>(
      '/api/admin/import/lecturers-excel',
      {
        method: 'POST',
        body: formData,
      }
    );
  },

  async exportSubmissionsCSV() {
    return request<string>('/api/admin/export/submissions');
  },

  async resetStudentSubmissions(studentId: string) {
    await request(`/api/admin/students/${encodeURIComponent(studentId)}/submissions`, {
      method: 'DELETE',
    });
  },

  async deleteStudent(studentId: string) {
    await request(`/api/admin/students/${encodeURIComponent(studentId)}`, {
      method: 'DELETE',
    });
  },

  async deletePeriod(periodId: string) {
    await request(`/api/admin/periods/${encodeURIComponent(periodId)}`, {
      method: 'DELETE',
    });
  },

  async deleteQuestion(questionId: string) {
    await request(`/api/admin/questions/${encodeURIComponent(questionId)}`, {
      method: 'DELETE',
    });
  },

  async bulkDeleteUsers(target: 'mahasiswa' | 'dosen' | 'tendik') {
    return request<{ deleted: number }>(`/api/admin/bulk-delete/${target}`, {
      method: 'DELETE',
    });
  },
};
