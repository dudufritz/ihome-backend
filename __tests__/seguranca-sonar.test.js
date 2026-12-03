/**
 * Regressões dos apontamentos de segurança do SonarCloud:
 *  - caminho da API Tuya validado antes de virar URL;
 *  - valores vindos do cliente escapados no log;
 *  - cabeçalho X-Powered-By desligado.
 */
const { tuyaRequest } = require('../src/services/tuya.service');
const { asyncHandler } = require('../src/utils/http');
const { app } = require('../src/app');

describe('tuyaRequest recusa caminhos fora do padrão', () => {
  test.each([
    '../../etc/passwd',
    '/v1.0/iot-03/devices/../../x',
    'https://evil.example/v1.0/x',
    '/admin/devices',
  ])('rejeita %s', async (path) => {
    await expect(tuyaRequest('GET', path, 'id', 'secret', 'https://openapi.tuyaus.com'))
      .rejects.toThrow('Caminho de API Tuya inválido');
  });
});

describe('asyncHandler escapa valores no log', () => {
  test('quebra de linha vinda da URL não forja nova linha no console', async () => {
    const erro = jest.spyOn(console, 'error').mockImplementation(() => {});
    const handler = asyncHandler(async () => { throw new Error('falhou\nFAKE LOG'); });
    const res = { headersSent: false, status() { return this; }, json() { return this; } };
    const req = { method: 'GET', originalUrl: '/x\r\nINJECTED' };
    await new Promise((resolve) => { handler(req, res, () => {}); setTimeout(resolve, 10); });
    const linha = erro.mock.calls[0].join(' ');
    expect(linha).not.toMatch(/[\r\n]/);
    expect(linha).toContain('\\r\\nINJECTED');
    erro.mockRestore();
  });
});

describe('cabeçalhos', () => {
  test('X-Powered-By não é enviado', async () => {
    const request = require('supertest');
    const resp = await request(app).get('/nao-existe-xyz');
    expect(resp.headers['x-powered-by']).toBeUndefined();
  });
});
