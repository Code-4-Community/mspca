import axios, { type AxiosInstance } from 'axios';
import { fetchAuthSession } from 'aws-amplify/auth';

import { isAuthEnabled } from '../auth/auth.config';
import type {
  Animal,
  AuthenticatedUser,
  ConfirmSignUpBody,
  Coordinator,
  CreateCoordinatorBody,
  CreateStaffBody,
  CreateVolunteerBody,
  CreateMatchBody,
  Match,
  Staff,
  Volunteer,
} from '../types';

const defaultBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

export class ApiClient {
  private axiosInstance: AxiosInstance;

  constructor() {
    this.axiosInstance = axios.create({ baseURL: defaultBaseUrl });

    /**
     * Attaches the Cognito ACCESS token to every outgoing request as
     * `Authorization: Bearer <access_token>`
     *
     * `fetchAuthSession()` returns the cached access token and transparently
     * refreshes it using the stored refresh token when it has expired, so the
     * default 1 hour token lifetime needs no handling here.
     */
    this.axiosInstance.interceptors.request.use(async (config) => {
      // No Cognito env vars means auth is disabled app-wide; send as-is.
      if (!isAuthEnabled()) {
        return config;
      }

      // Send the request unauthenticated if fetchAuthSession resolves with 'tokens: undefined'
      // only temporary failures reach here: network error, Cognito 5xx, throttling.
      // Expect 401 error (thrown by guard) if there is no Bearer token attached
      try {
        const { tokens } = await fetchAuthSession();
        const accessToken = tokens?.accessToken?.toString();
        if (accessToken) {
          config.headers.Authorization = `Bearer ${accessToken}`;
        }
      } catch {
        console.error(
          'Cognito session lookup failed; sending request unauthenticated',
        );
      }

      return config;
    });
  }

  public async getMe(): Promise<AuthenticatedUser> {
    return this.get('/api/auth/me') as Promise<AuthenticatedUser>;
  }

  public async getAnimals(): Promise<Animal[]> {
    return this.get('/api/animals') as Promise<Animal[]>;
  }

  public async getVolunteer(volunteerId: number): Promise<Volunteer> {
    return this.get(`/api/volunteers/${volunteerId}`) as Promise<Volunteer>;
  }

  public async createVolunteer(body: CreateVolunteerBody): Promise<Volunteer> {
    return this.post('/api/volunteers', body) as Promise<Volunteer>;
  }

  public async confirmVolunteer(body: ConfirmSignUpBody): Promise<void> {
    await this.post('/api/volunteers/confirm', body);
  }

  public async createCoordinator(
    body: CreateCoordinatorBody,
  ): Promise<Coordinator> {
    return this.post('/api/coordinators', body) as Promise<Coordinator>;
  }

  public async confirmCoordinator(body: ConfirmSignUpBody): Promise<void> {
    await this.post('/api/coordinators/confirm', body);
  }

  public async createStaff(body: CreateStaffBody): Promise<Staff> {
    return this.post('/api/staff', body) as Promise<Staff>;
  }

  public async confirmStaff(body: ConfirmSignUpBody): Promise<void> {
    await this.post('/api/staff/confirm', body);
  }

  public async createMatch(body: CreateMatchBody): Promise<Match> {
    return this.post('/api/matches', body) as Promise<Match>;
  }

  public async getHello(): Promise<string> {
    return this.get('/api') as Promise<string>;
  }

  private async get(path: string): Promise<unknown> {
    return this.axiosInstance.get(path).then((response) => response.data);
  }

  private async post(path: string, body: unknown): Promise<unknown> {
    return this.axiosInstance
      .post(path, body)
      .then((response) => response.data);
  }

  private async patch(path: string, body: unknown): Promise<unknown> {
    return this.axiosInstance
      .patch(path, body)
      .then((response) => response.data);
  }

  private async delete(path: string): Promise<unknown> {
    return this.axiosInstance.delete(path).then((response) => response.data);
  }
}

export default new ApiClient();
