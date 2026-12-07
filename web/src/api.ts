const TOKEN_KEY = 'amigosecreto.token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('No hay conexión. Revisa tu internet e inténtalo de nuevo.', 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const raw = data?.message;
    const message =
      res.status === 429
        ? 'Demasiados intentos. Espera un momento.'
        : (Array.isArray(raw) ? raw[0] : raw) || 'Algo salió mal. Inténtalo de nuevo.';
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  isGuest: boolean;
  securityQuestion: string | null;
}

export interface Session {
  token: string;
  user: User;
}

export interface Wish {
  text: string;
  note?: string | null;
}

export interface RoomView {
  code: string;
  name: string;
  message: string | null;
  eventDate: string;
  eventTime: string | null;
  place: string | null;
  budgetMin: number;
  budgetMax: number;
  maxOptions: number;
  joinDeadline: string | null;
  joinDeadlineTime: string | null;
  joinClosed: boolean;
  status: 'open' | 'drawn';
  drawnAt: string | null;
  ownerName: string;
  isOwner: boolean;
  minParticipants: number;
  starterName: string | null;
  participants: { id: string; name: string; ready: boolean; isMe: boolean; isOwner: boolean; seen: boolean | null }[];
  me: {
    id: string;
    firstName: string;
    lastName: string;
    observations: string | null;
    ready: boolean;
    wishes: Wish[];
  } | null;
  match: { name: string; observations: string | null; wishes: Wish[] } | null;
}

export interface RoomSummary {
  code: string;
  name: string;
  eventDate: string;
  eventTime: string | null;
  place: string | null;
  status: 'open' | 'drawn';
  isOwner: boolean;
  isParticipant: boolean;
  participants: number;
}

export interface RoomInput {
  name: string;
  message?: string;
  eventDate: string;
  eventTime?: string;
  place?: string;
  budgetMin: number;
  budgetMax: number;
  maxOptions: number;
  joinDeadline?: string;
  joinDeadlineTime?: string;
  ownerParticipates?: boolean;
}
