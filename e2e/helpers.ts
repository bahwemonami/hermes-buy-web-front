import { expect, Page } from '@playwright/test';

export async function loginAsOperator(page: Page): Promise<void> {
  const user = process.env.E2E_ADMIN_USERNAME ?? 'e2e_admin';
  const pass = process.env.E2E_ADMIN_PASSWORD ?? 'E2eTest!2026';
  await page.goto('/login');
  await page.getByLabel('Utilisateur').fill(user);
  await page.getByLabel('Mot de passe').fill(pass);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/app/);
}
