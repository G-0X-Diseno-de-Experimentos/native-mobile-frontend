import MockAdapter from 'axios-mock-adapter';
import {authApi, batchesApi} from '@/api';
import {apiClient, normalizeApiError, setAuthToken} from '@/api/client';

describe('typed API modules', () => {
  const mock = new MockAdapter(apiClient);

  afterEach(() => {
    mock.reset();
    setAuthToken(null);
  });

  it('serializes sign in and returns the authenticated user', async () => {
    mock.onPost('/api/v1/authentication/sign-in').reply(config => {
      expect(JSON.parse(config.data)).toEqual({
        email: 'user@textilflow.pe',
        password: 'Secret1',
      });
      return [
        200,
        {
          id: 7,
          name: 'Jorge Diaz',
          email: 'user@textilflow.pe',
          role: 'BUSINESSMAN',
          token: 'jwt-token',
        },
      ];
    });
    await expect(
      authApi.signIn('user@textilflow.pe', 'Secret1'),
    ).resolves.toMatchObject({id: 7, role: 'BUSINESSMAN'});
  });

  it('adds the bearer token to protected requests', async () => {
    setAuthToken('jwt-token');
    mock.onGet('/api/v1/batches/businessman/7').reply(config => {
      expect(config.headers?.Authorization).toBe('Bearer jwt-token');
      return [200, []];
    });
    await expect(batchesApi.byBusinessman(7)).resolves.toEqual([]);
  });

  it('normalizes backend failures', () => {
    const error = {
      isAxiosError: true,
      response: {status: 409, data: {message: 'Correo ya registrado'}},
      message: 'Request failed',
      toJSON: () => ({}),
      name: 'AxiosError',
      config: {},
    };
    expect(normalizeApiError(error)).toEqual({
      message: 'Correo ya registrado',
      status: 409,
      fields: undefined,
    });
  });
});
