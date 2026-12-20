import { expect, test, type Page } from '@playwright/test';

test('workspace members can exchange direct messages live from Inbox', async ({ page, browser }) => {
  const tag = `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
  const password = 'FlowPassword123!';
  const ownerEmail = `orbit-owner-${tag}@example.test`;
  const memberEmail = `orbit-member-${tag}@example.test`;
  const workspaceName = `Orbit chat ${tag}`;
  await createAccount(page, 'Orbit Owner', ownerEmail, password);
  await page.getByRole('button', { name: 'New workspace' }).click();
  await page.getByRole('textbox', { name: 'Workspace name' }).first().fill(workspaceName);
  await page.getByRole('button', { name: /Create workspace/ }).first().click();
  await expect(page.getByRole('link', { name: /Open projects/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: workspaceName })).toBeVisible();
  const workspaceId = new URL(page.url()).pathname.split('/')[3]!;
  const inviteResponse = await page.request.post(`/api/workspaces/${workspaceId}/invites`, { data: { email: memberEmail, role: 'MEMBER' } });
  expect(inviteResponse.ok()).toBe(true);
  const invite = await inviteResponse.json() as { url: string };

  const memberContext = await browser.newContext();
  const memberPage = await memberContext.newPage();
  try {
    await createAccount(memberPage, 'Orbit Member', memberEmail, password);
    await memberPage.goto(invite.url);
    const accepted = memberPage.waitForResponse((response) => response.request().method() === 'POST' && new URL(response.url()).pathname === '/api/invites/accept');
    await memberPage.getByRole('button', { name: 'Accept invite' }).click();
    expect((await accepted).ok()).toBe(true);

    const ownerTicket = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/realtime-token');
    await page.goto('/app/workspaces');
    await ownerTicket;
    await memberPage.goto('/app/inbox');
    await expect(memberPage.getByRole('heading', { name: 'Choose a conversation' })).toBeVisible();
    await memberPage.getByRole('button', { name: /Orbit Owner/ }).click();
    await expect(memberPage.getByRole('heading', { name: 'Orbit Owner' })).toBeVisible();
    const messagesTab = memberPage.getByRole('tab', { name: /Messages/ });
    await expect(messagesTab).toHaveCSS('display', 'flex');
    await expect(messagesTab).toHaveCSS('align-items', 'center');
    await expect(messagesTab).toHaveCSS('flex-direction', 'row');
    await memberPage.getByRole('tab', { name: /Updates/ }).click();
    await expect(memberPage.getByText('You’re all caught up')).toBeVisible();
    await memberPage.getByRole('tab', { name: /Messages/ }).click();
    const message = `Hello from Orbit ${tag}`;
    await memberPage.getByRole('textbox', { name: 'Direct message' }).fill(message);
    await memberPage.getByRole('button', { name: 'Send direct message' }).click();
    await expect(page.getByRole('link', { name: 'Inbox, 1 unread' })).toBeVisible({ timeout: 20_000 });
    await page.goto('/app/inbox');
    await expect(page.getByText(message, { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('link', { name: 'Inbox' })).toBeVisible();
    await expect(memberPage.getByText(message, { exact: true })).toBeVisible();
    const latestMessage = `Latest message ${tag}`;
    await memberPage.getByRole('textbox', { name: 'Direct message' }).fill(latestMessage);
    await memberPage.getByRole('button', { name: 'Send direct message' }).click();
    await expect(page.getByText(latestMessage, { exact: true })).toBeVisible({ timeout: 20_000 });
    await page.reload();
    await expect(page.getByText(latestMessage, { exact: true })).toBeVisible();
    const scrollPosition = await page.getByLabel('Conversation messages').evaluate((element) => element.scrollHeight - element.clientHeight - element.scrollTop);
    expect(scrollPosition).toBeLessThan(20);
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
