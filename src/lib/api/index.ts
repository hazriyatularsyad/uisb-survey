// command: api-provider-switch
import { mockApi } from './mock';
import { httpApi, syncSessionFromServer } from './http';

const useMock = import.meta.env.VITE_USE_MOCK === 'true';

export const api = useMock ? mockApi : httpApi;

export async function restoreAuthSession() {
  if (useMock) {
    return mockApi.getCurrentUser();
  }
  return syncSessionFromServer();
}
