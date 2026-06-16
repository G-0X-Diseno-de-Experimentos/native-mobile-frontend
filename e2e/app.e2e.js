/* eslint-env jest */
/* global device, element, by */

describe('TextilFlow Mobile', () => {
  beforeAll(async () => {
    await device.launchApp({newInstance: true});
  });

  it('opens the role selection screen', async () => {
    await expect(element(by.text('Soy Empresario'))).toBeVisible();
    await expect(element(by.text('Soy Distribuidor'))).toBeVisible();
  });

  it('opens the sign in form', async () => {
    await element(by.text('Inicia sesión')).tap();
    await expect(element(by.text('Correo electrónico'))).toBeVisible();
    await expect(element(by.text('Contraseña'))).toBeVisible();
  });
});
