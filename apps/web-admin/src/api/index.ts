import { createApiClient } from '@carelink/api-client';

type Session = {
  getToken: () => string | null;
  onUnauthorized: () => void;
};

let session: Session | undefined;

export function configureApiSession(value: Session) {
  session = value;
}

export const http = createApiClient({
  baseURL: '/api',
  getToken: () => session?.getToken() ?? null,
  onUnauthorized: () => session?.onUnauthorized(),
});
