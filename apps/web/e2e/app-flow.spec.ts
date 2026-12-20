import { expect, test, type Page } from '@playwright/test';

test('a new teammate can create a project, comment, move work, and search', async ({ page }) => {
  test.skip(!process.env.DATABASE_URL, 'Set DATABASE_URL and apply migrations to run authenticated browser tests.');
  const tag = `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
  const email = `teamflow-${tag}@example.test`;
  const workspaceName = `Flow ${tag}`;
  const projectName = `Website ${tag}`;
  const taskName = `Review launch checklist ${tag}`;

  await page.goto('/signup');
  await page.getByLabel('Your name').fill('Flow Tester');
  await page.getByLabel('Work email').fill(email);
  await page.getByLabel('Create password').fill('FlowPassword123!');
  await page.getByRole('button', { name: 'Create your account' }).click();
  await expect(page).toHaveURL(/\/app/);

  await page.getByRole('textbox', { name: 'Workspace name' }).first().fill(workspaceName);
  await page.getByRole('button', { name: /Create workspace/ }).first().click();
  await page.getByRole('link', { name: /Open projects/ }).click();

  await page.getByRole('textbox', { name: 'Project name' }).fill(projectName);
  await page.getByRole('button', { name: 'New project' }).click();
  await page.getByRole('link', { name: new RegExp(projectName) }).click();
  await page.getByRole('textbox', { name: 'New task title' }).fill(taskName);
  await page.getByRole('button', { name: 'Add task' }).click();
  await expect(page.getByText(taskName, { exact: true })).toBeVisible();

  await page.getByRole('button', { name: '0 comments' }).click();
  await page.getByRole('textbox', { name: 'Comment' }).fill('Ready for one last review.');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Ready for one last review.')).toBeVisible();

  const uploaded = [{ id: 'attachment-e2e', name: 'launch-notes.txt', mimeType: 'text/plain', size: 20, createdAt: new Date().toISOString(), uploadedBy: 'e2e-user', previewUrl: null }];
  page.route(/\/api\/workspaces\/[^/]+\/projects\/[^/]+\/tasks\/[^/]+\/attachments$/, async (route) => {
    if (route.request().method() === 'POST') await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ uploadUrl: 'https://r2.mock/upload', storageKey: 'workspace/task/e2e' }) });
    else await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ attachments: uploaded }) });
  });
  page.route(/\/api\/workspaces\/[^/]+\/projects\/[^/]+\/tasks\/[^/]+\/attachments\/confirm$/, async (route) => route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ attachment: uploaded[0] }) }));
  page.route('https://r2.mock/upload', async (route) => route.fulfill({ status: 200 }));
  await page.locator('input[type="file"][accept^="image/jpeg"]').setInputFiles({ name: 'launch-notes.txt', mimeType: 'text/plain', buffer: Buffer.from('Ready for launch notes') });
  await expect(page.getByText('launch-notes.txt')).toBeVisible();

  await page.getByRole('button', { name: 'Board' }).click();
  const draggableTask = page.locator('[role="button"][tabindex="0"]').filter({ hasText: taskName });
  await draggableTask.focus();
  await draggableTask.press('Space');
  await draggableTask.press('ArrowRight');
  await draggableTask.press('Space');
  await expect(page.getByRole('region', { name: 'In progress tasks' }).getByText(taskName)).toBeVisible();

  await page.keyboard.press('/');
  const palette = page.getByRole('dialog', { name: 'TeamFlow command palette' });
  await expect(palette).toBeVisible();
  await palette.getByPlaceholder('Search projects and tasks, or jump to…').fill(projectName);
  await expect(palette.getByRole('option', { name: new RegExp(projectName) })).toBeVisible();

  const isDark = await page.locator('html').evaluate((node) => node.classList.contains('dark'));
  if (!isDark) await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('two workspace members see live task updates and mention notifications', async ({ page, browser }) => {
  test.skip(!process.env.DATABASE_URL, 'Set DATABASE_URL and apply migrations to run authenticated browser tests.');
  const tag = `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
  const ownerEmail = `owner-${tag}@example.test`;
  const memberEmail = `member-${tag}@example.test`;
  const workspaceName = `Realtime ${tag}`;
  const projectName = `Launch ${tag}`;
  const taskName = `Prepare release ${tag}`;
  const password = 'FlowPassword123!';
  await createAccount(page, 'Workspace Owner', ownerEmail, password);
  await page.getByRole('textbox', { name: 'Workspace name' }).first().fill(workspaceName);
  await page.getByRole('button', { name: /Create workspace/ }).first().click();
  await page.getByRole('link', { name: /Open projects/ }).click();
  const workspaceUrl = new URL(page.url());
  const workspaceId = workspaceUrl.pathname.split('/')[3]!;
  await page.getByRole('textbox', { name: 'Project name' }).fill(projectName);
  await page.getByRole('button', { name: 'New project' }).click();
  await page.getByRole('link', { name: new RegExp(projectName) }).click();
  const projectId = new URL(page.url()).pathname.split('/')[5]!;
  await page.getByRole('textbox', { name: 'New task title' }).fill(taskName);
  await page.getByRole('button', { name: 'Add task' }).click();
  await expect(page.getByText(taskName, { exact: true })).toBeVisible();

  const inviteResponse = await page.request.post(`/api/workspaces/${workspaceId}/invites`, { data: { email: memberEmail, role: 'MEMBER' } });
  expect(inviteResponse.ok()).toBe(true);
  const inviteData = await inviteResponse.json() as { url: string };
  const memberContext = await browser.newContext();
  const memberPage = await memberContext.newPage();
  try {
    await createAccount(memberPage, 'Workspace Member', memberEmail, password);
    await memberPage.goto(inviteData.url);
    await memberPage.getByRole('button', { name: 'Accept invite' }).click();
    await expect(memberPage).toHaveURL(new RegExp(`/app/workspaces/${workspaceId}`));
    await memberPage.goto(`/app/workspaces/${workspaceId}/projects/${projectId}`);
    await expect(memberPage.getByText(taskName, { exact: true })).toBeVisible();
    await expect(memberPage.getByText('Live', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Live', { exact: true })).toBeVisible({ timeout: 20_000 });

    await page.getByLabel(`Status for ${taskName}`).selectOption('IN_PROGRESS');
    await expect(memberPage.getByLabel(`Status for ${taskName}`)).toHaveValue('IN_PROGRESS', { timeout: 10_000 });

    await memberPage.getByRole('button', { name: '0 comments' }).click();
    await memberPage.getByRole('textbox', { name: 'Comment' }).fill(`@${ownerEmail} Please review this release.`);
    await memberPage.getByRole('button', { name: 'Send' }).click();
    await expect(memberPage.getByText(`@${ownerEmail} Please review this release.`)).toBeVisible();
    await expect(page.getByRole('button', { name: /Notifications, 1 unread/ })).toBeVisible({ timeout: 15_000 });
  } finally {
    await memberContext.close();
  }
});

async function createAccount(page: Page, name: string, email: string, password: string) {
  await page.goto('/signup');
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('Work email').fill(email);
  await page.getByLabel('Create password').fill(password);
  await page.getByRole('button', { name: 'Create your account' }).click();
  await expect(page).toHaveURL(/\/app/);
}
