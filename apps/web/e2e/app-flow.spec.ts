import { expect, test, type Page } from '@playwright/test';

test('a new teammate can create a project, comment, move work, and search', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('teamflow-theme', 'dark'));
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
  await expect(page).toHaveURL(/\/app/, { timeout: 30_000 });

  await page.goto('/app/workspaces');
  await expect(page.getByRole('textbox', { name: 'Workspace name' })).toHaveCount(0);
  await page.getByRole('button', { name: 'New workspace' }).click();
  await page.getByRole('textbox', { name: 'Workspace name' }).first().fill(workspaceName);
  const workspaceResponse = page.waitForResponse((response) => response.request().method() === 'POST' && new URL(response.url()).pathname === '/api/workspaces');
  await page.getByRole('button', { name: 'Create workspace' }).click();
  expect((await workspaceResponse).status()).toBe(201);
  const openProjects = page.getByRole('link', { name: /Open projects/ });
  await expect(openProjects).toHaveCSS('background-color', 'rgb(164, 214, 31)');
  await expect(openProjects).toHaveCSS('color', 'rgb(23, 32, 6)');
  await expect(page.getByRole('heading', { name: workspaceName })).toBeVisible();
  const ownerBadge = page.getByText('owner', { exact: true }).first();
  await expect(ownerBadge).toHaveCSS('color', 'rgb(197, 232, 121)');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Create invite link' }).click();
  await expect(page.getByText('Ready to share')).toBeVisible();
  const inviteUrl = await page.getByRole('textbox', { name: 'Invite link' }).inputValue();
  const workspaceHref = page.url();
  await page.getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  await page.goto(inviteUrl);
  await expect(page.getByTestId('invite-workspace-name')).toHaveText(workspaceName);
  await page.goto(workspaceHref);
  await expect(openProjects).toBeVisible();
  await openProjects.click();
  const workspaceSwitcher = page.locator('aside details[aria-label="Workspace switcher"]');
  await workspaceSwitcher.locator('summary').click();
  const workspaceOption = page.locator('aside').getByRole('navigation', { name: 'Available workspaces' }).getByRole('link', { name: new RegExp(workspaceName) });
  await expect(workspaceOption).toBeVisible();
  await expect(workspaceOption).toHaveAttribute('href', /\/app\/workspaces\//);

  await page.getByRole('button', { name: 'New project' }).click();
  await page.getByRole('textbox', { name: 'Project name' }).fill(projectName);
  await page.getByRole('button', { name: 'Create project' }).click();
  const projectLink = page.getByRole('link', { name: new RegExp(projectName) });
  const projectHref = await projectLink.getAttribute('href');
  expect(projectHref).toBeTruthy();
  await page.goto(projectHref!);
  await expect(page.getByRole('navigation', { name: 'Workspace navigation' }).getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('navigation', { name: 'Workspace navigation' }).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current', 'page');
  await expect(page).toHaveURL(new RegExp(`${projectHref!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByRole('textbox', { name: 'New task title' }).fill(taskName);
  await page.getByRole('button', { name: 'Create task' }).click();
  await expect(page.getByText(taskName, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add subtask' }).click();
  await page.getByRole('textbox', { name: 'New subtask title' }).fill('Confirm task creation uses a dialog');
  await page.getByRole('button', { name: 'Create subtask' }).click();
  await expect(page.getByText('Confirm task creation uses a dialog', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: '0 comments' }).click();
  await page.getByRole('textbox', { name: 'Comment' }).fill('Ready for one last review.');
  const commentResponse = page.waitForResponse((response) => response.request().method() === 'POST' && /\/comments$/.test(response.url()));
  await page.getByRole('button', { name: 'Send' }).click();
  const savedComment = await commentResponse;
  expect(savedComment.ok()).toBeTruthy();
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
  const inProgress = page.getByRole('region', { name: 'In progress tasks' });
  await inProgress.scrollIntoViewIfNeeded();
  const source = await draggableTask.boundingBox();
  const target = await inProgress.boundingBox();
  expect(source).not.toBeNull();
  expect(target).not.toBeNull();
  await page.mouse.move(source!.x + source!.width / 2, source!.y + source!.height / 2);
  await page.mouse.down();
  await page.mouse.move(target!.x + target!.width / 2, target!.y + target!.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(page.getByRole('region', { name: 'In progress tasks' }).getByText(taskName)).toBeVisible();

  await page.getByRole('button', { name: 'Open command search' }).click();
  const palette = page.getByRole('dialog', { name: 'ORBIT command palette' });
  await expect(page.getByPlaceholder('Search projects and tasks, or jump to…')).toBeVisible();
  const searchResponse = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/search');
  await palette.getByPlaceholder('Search projects and tasks, or jump to…').fill(projectName);
  const searchResult = await searchResponse;
  const searchData = await searchResult.json() as { projects: Array<{ name: string }> };
  expect(searchData.projects.some((project) => project.name === projectName)).toBe(true);
  await expect(palette.locator('[cmdk-item]').filter({ hasText: projectName })).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press('Escape');

  const isDark = await page.locator('html').evaluate((node) => node.classList.contains('dark'));
  if (!isDark) await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByRole('button', { name: 'Open command search' }).click();
  const darkPalette = page.getByRole('dialog', { name: 'ORBIT command palette' });
  await expect(darkPalette).toHaveCSS('background-color', 'rgb(30, 28, 23)');
  await expect(page.getByPlaceholder('Search projects and tasks, or jump to…')).toHaveCSS('outline-width', '1px');
  await page.keyboard.press('Escape');
  await expect(darkPalette).not.toBeVisible();
});

test('settings opens, shows account and appearance, and toggles theme', async ({ page }) => {
  const tag = `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
  await createAccount(page, 'Settings Tester', `settings-${tag}@example.test`, 'FlowPassword123!');
  await page.goto('/app/settings');
  await expect(page).toHaveURL('/app/settings');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Account' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Appearance' })).toBeVisible();
  const toggle = page.getByRole('main').getByRole('button', { name: 'Switch to dark mode' });
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('two workspace members see live task updates and mention notifications', async ({ page, browser }) => {
  const tag = `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
  const ownerEmail = `owner-${tag}@example.test`;
  const memberEmail = `member-${tag}@example.test`;
  const workspaceName = `Realtime ${tag}`;
  const projectName = `Launch ${tag}`;
  const taskName = `Prepare release ${tag}`;
  const password = 'FlowPassword123!';
  await createAccount(page, 'Workspace Owner', ownerEmail, password);
  await page.getByRole('button', { name: 'New workspace' }).click();
  await page.getByRole('textbox', { name: 'Workspace name' }).first().fill(workspaceName);
  await page.getByRole('button', { name: /Create workspace/ }).first().click();
  await page.getByRole('link', { name: /Open projects/ }).click();
  const workspaceUrl = new URL(page.url());
  const workspaceId = workspaceUrl.pathname.split('/')[3]!;
  await page.getByRole('button', { name: 'New project' }).click();
  await page.getByRole('textbox', { name: 'Project name' }).fill(projectName);
  await page.getByRole('button', { name: 'Create project' }).click();
  const projectLink = page.getByRole('link', { name: new RegExp(projectName) });
  const projectHref = await projectLink.getAttribute('href');
  expect(projectHref).toBeTruthy();
  await page.goto(projectHref!);
  await expect(page).toHaveURL(new RegExp(`${projectHref!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
  const projectId = projectHref!.split('/').at(-1)!;
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByRole('textbox', { name: 'New task title' }).fill(taskName);
  await page.getByRole('button', { name: 'Create task' }).click();
  await expect(page.getByText(taskName, { exact: true })).toBeVisible();
  const myTasksLink = page.getByRole('navigation', { name: 'Workspace navigation' }).getByRole('link', { name: 'My Tasks' });
  await expect(myTasksLink).toHaveAttribute('href', '/app/my-tasks');
  await page.goto('/app/my-tasks');
  await expect(page).toHaveURL('/app/my-tasks');
  await expect(page.getByRole('heading', { name: 'My Tasks' })).toBeVisible();
  const teamsLink = page.getByRole('navigation', { name: 'Workspace navigation' }).getByRole('link', { name: 'Teams' });
  await expect(teamsLink).toHaveAttribute('href', '/app/teams');
  await page.goto('/app/teams');
  await expect(page).toHaveURL('/app/teams');
  await expect(page.getByRole('heading', { name: 'Teams', exact: true })).toBeVisible();
  const settingsLink = page.getByRole('link', { name: 'Settings' });
  await expect(settingsLink).toHaveAttribute('href', '/app/settings');
  await page.goto('/app/settings');
  await expect(page).toHaveURL('/app/settings');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Appearance' })).toBeVisible();
  await page.goto(`/app/workspaces/${workspaceId}/projects/${projectId}`);

  const inviteResponse = await page.request.post(`/api/workspaces/${workspaceId}/invites`, { data: { email: memberEmail, role: 'MEMBER' } });
  expect(inviteResponse.ok()).toBe(true);
  const inviteData = await inviteResponse.json() as { url: string };
  const memberContext = await browser.newContext();
  const memberPage = await memberContext.newPage();
  try {
    await createAccount(memberPage, 'Workspace Member', memberEmail, password);
    const deniedRead = await memberPage.request.get(`/api/workspaces/${workspaceId}/projects/${projectId}/tasks`);
    expect(deniedRead.status()).toBe(404);
    const deniedWrite = await memberPage.request.post(`/api/workspaces/${workspaceId}/projects/${projectId}/tasks`, { data: { title: 'Unauthorized task' } });
    expect(deniedWrite.status()).toBe(404);
    await memberPage.goto(inviteData.url);
    const acceptInviteResponse = memberPage.waitForResponse((response) => response.request().method() === 'POST' && new URL(response.url()).pathname === '/api/invites/accept');
    await memberPage.getByRole('button', { name: 'Accept invite' }).click();
    expect((await acceptInviteResponse).ok()).toBe(true);
    await memberPage.goto(`/app/workspaces/${workspaceId}/projects/${projectId}`);
    await expect(memberPage.getByText(taskName, { exact: true })).toBeVisible();
    await expect(memberPage.getByText('Live', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Live', { exact: true })).toBeVisible({ timeout: 20_000 });

    await page.getByRole('button', { name: 'Description' }).click();
    await memberPage.getByRole('button', { name: 'Description' }).click();
    const ownerEditor = page.locator('[contenteditable="true"]').first();
    const memberEditor = memberPage.locator('[contenteditable="true"]').first();
    await expect(ownerEditor).toBeVisible({ timeout: 20_000 });
    await expect(memberEditor).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Synced live')).toBeVisible({ timeout: 20_000 });
    await expect(memberPage.getByText('Synced live')).toBeVisible({ timeout: 20_000 });
    await ownerEditor.fill(`Owner edit ${tag}`);
    await expect(memberEditor).toContainText(`Owner edit ${tag}`, { timeout: 15_000 });
    await memberEditor.press('End');
    await memberEditor.pressSequentially(` + member edit ${tag}`);
    await expect(ownerEditor).toContainText(`member edit ${tag}`, { timeout: 15_000 });

    await page.getByLabel(`Status for ${taskName}`).selectOption('IN_PROGRESS');
    await expect(memberPage.getByLabel(`Status for ${taskName}`)).toHaveValue('IN_PROGRESS', { timeout: 10_000 });

    await memberPage.getByRole('button', { name: '0 comments' }).click();
    await memberPage.getByRole('textbox', { name: 'Comment' }).fill(`@${ownerEmail} Please review this release.`);
    const mentionResponse = memberPage.waitForResponse((response) => response.request().method() === 'POST' && /\/comments$/.test(response.url()));
    await memberPage.getByRole('button', { name: 'Send' }).click();
    expect((await mentionResponse).ok()).toBe(true);
    await expect(memberPage.getByText(`@${ownerEmail} Please review this release.`)).toBeVisible();
    await expect(page.getByRole('button', { name: /Notifications, 1 unread/ })).toBeVisible({ timeout: 15_000 });
    const inboxLink = page.getByRole('navigation', { name: 'Workspace navigation' }).getByRole('link', { name: 'Inbox' });
    await expect(inboxLink).toHaveAttribute('href', '/app/inbox');
    await page.goto('/app/inbox');
    await expect(page.getByRole('heading', { name: 'Inbox' })).toBeVisible();
    await expect(page.getByText(`@${ownerEmail} Please review this release.`)).toBeVisible();

    const ownerCannotLeave = await page.request.delete(`/api/workspaces/${workspaceId}/leave`);
    expect(ownerCannotLeave.status()).toBe(409);
    await memberPage.goto(`/app/workspaces/${workspaceId}`);
    await memberPage.getByRole('button', { name: 'Leave workspace' }).first().click();
    await memberPage.getByRole('dialog').getByRole('button', { name: 'Leave workspace' }).click();
    await expect(memberPage).toHaveURL('/app/workspaces');
    expect((await memberPage.request.get(`/api/workspaces/${workspaceId}/projects/${projectId}/tasks`)).status()).toBe(404);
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
  await expect(page).toHaveURL(/\/app/, { timeout: 30_000 });
}
