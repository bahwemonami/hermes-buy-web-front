import { test, expect } from './fixtures';
import { loginAsOperator } from './helpers';

test.describe('Authentification', () => {
  test('affiche la page de connexion et accepte les identifiants E2E', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Hermès Buy' })).toBeVisible();
    await loginAsOperator(page);
    await expect(page.getByText('Tableau de bord')).toBeVisible();
  });
});

test.describe('Console protégée — toutes les routes', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsOperator(page);
  });

  test('accueil (tableau de bord)', async ({ page }) => {
    await page.goto('/app');
    await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Indicateurs' }).getByText('Campagnes')).toBeVisible();
  });

  test('installation / paramètres globaux', async ({ page }) => {
    await page.goto('/app/settings');
    await expect(page.getByRole('heading', { name: 'Paramètres globaux' })).toBeVisible();
    const save = page.getByRole('button', { name: 'Enregistrer' });
    await expect(save).toBeVisible();
    await save.click();
    await expect(page.getByText('Enregistré')).toBeVisible({ timeout: 10_000 });
  });

  test('profils Hermès — import bulk sans 405', async ({ page }) => {
    await page.goto('/app/hermes');
    await expect(page.getByRole('heading', { name: 'Profils Hermès' })).toBeVisible();

    const uniqueEmail = `e2e_${Date.now()}@example.com`;
    await page.getByLabel(/Lignes/).fill(`${uniqueEmail}:E2E_Test_Password_!`);

    const bulkResponse = page.waitForResponse(
      (res) =>
        res.url().includes('/api/profiles/hermes/bulk') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Importer dans Hermès Buy' }).click();
    const resp = await bulkResponse;
    expect(resp.status(), `corps: ${(await resp.text()).slice(0, 400)}`).not.toBe(405);
    expect(resp.ok(), `HTTP ${resp.status()}`).toBeTruthy();

    await expect(page.getByText(/Créés\s*:/)).toBeVisible({ timeout: 15_000 });
  });

  test('profils mail — chargement et formulaire', async ({ page }) => {
    await page.goto('/app/mail');
    await expect(page.getByRole('heading', { name: 'Profils mail' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Créer' })).toBeVisible();
  });

  test('profils proxy — chargement', async ({ page }) => {
    await page.goto('/app/proxy');
    await expect(page.getByRole('heading', { name: 'Profils proxy' })).toBeVisible();
  });

  test('paiement repli — chargement', async ({ page }) => {
    await page.goto('/app/payment');
    await expect(page.getByRole('heading', { name: 'Paiement repli' })).toBeVisible();
  });

  test('campagnes — chargement', async ({ page }) => {
    await page.goto('/app/campaigns');
    await expect(page.getByRole('heading', { name: 'Campagnes' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Créer le brouillon' })).toBeVisible();
  });

  test('journal événements — chargement', async ({ page }) => {
    await page.goto('/app/events');
    await expect(page.getByRole('heading', { name: 'Journal d’événements' })).toBeVisible();
  });

  test('métriques — chargement', async ({ page }) => {
    await page.goto('/app/metrics');
    await expect(page.getByRole('heading', { name: 'Métriques' })).toBeVisible();
  });
});
