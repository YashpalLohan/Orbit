import { PrismaClient, Priority, Role, TaskStatus } from '@prisma/client';
import { generateNKeysBetween } from 'fractional-indexing';

const prisma = new PrismaClient();

async function main() {
  const people = [
    { email: 'alex@teamflow.demo', name: 'Alex Morgan' },
    { email: 'sam@teamflow.demo', name: 'Sam Rivera' },
    { email: 'jules@teamflow.demo', name: 'Jules Kim' },
  ];
  const users = await Promise.all(
    people.map((person) =>
      prisma.user.upsert({ where: { email: person.email }, update: {}, create: person }),
    ),
  );
  const workspace = await prisma.workspace.upsert({
    where: { slug: 'northstar-studio' },
    update: {},
    create: { name: 'Northstar Studio', slug: 'northstar-studio' },
  });
  for (const [index, user] of users.entries()) {
    await prisma.workspaceMember.upsert({
      where: { workspaceId_userId: { workspaceId: workspace.id, userId: user.id } },
      update: {},
      create: { workspaceId: workspace.id, userId: user.id, role: index === 0 ? Role.OWNER : Role.MEMBER },
    });
  }
  const team = await prisma.team.upsert({
    where: { workspaceId_key: { workspaceId: workspace.id, key: 'STUDIO' } },
    update: {},
    create: { workspaceId: workspace.id, name: 'Studio', key: 'STUDIO', members: { create: users.map((user) => ({ userId: user.id })) } },
  });
  const projects = await Promise.all(
    ['Website Refresh', 'Launch Planning'].map((name, index) =>
      prisma.project.upsert({
        where: { workspaceId_key: { workspaceId: workspace.id, key: index === 0 ? 'WEB' : 'LAUNCH' } },
        update: {},
        create: { workspaceId: workspace.id, teamId: team.id, name, key: index === 0 ? 'WEB' : 'LAUNCH', description: `Plan and deliver ${name.toLowerCase()}.` },
      }),
    ),
  );
  const statuses = [TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW, TaskStatus.DONE, TaskStatus.BACKLOG];
  const priorities = [Priority.LOW, Priority.MEDIUM, Priority.HIGH, Priority.URGENT];
  for (const [projectIndex, project] of projects.entries()) {
    const positions = generateNKeysBetween(null, null, 20);
    for (let index = 0; index < 20; index += 1) {
      const title = `${['Explore', 'Design', 'Review', 'Prepare', 'Share'][index % 5]} ${['ideas', 'the brief', 'key screens', 'feedback', 'next steps'][Math.floor(index / 5)]} ${index + 1}`;
      const task = await prisma.task.upsert({
        where: { id: `demo-${project.key}-${index + 1}` },
        update: { position: positions[index]! },
        create: {
          id: `demo-${project.key}-${index + 1}`,
          workspaceId: workspace.id,
          projectId: project.id,
          title,
          position: positions[index]!,
          status: statuses[index % statuses.length]!,
          priority: priorities[index % priorities.length]!,
          assigneeId: users[index % users.length]!.id,
          dueDate: new Date(Date.now() + (index - 10) * 86_400_000),
        },
      });
      if (index === 0) {
        await prisma.comment.upsert({
          where: { id: `demo-comment-${projectIndex}` },
          update: {},
          create: { id: `demo-comment-${projectIndex}`, workspaceId: workspace.id, projectId: project.id, taskId: task.id, authorId: users[0]!.id, body: 'Great start. Let’s share a first pass with the team.' },
        });
        await prisma.activityLog.createMany({
          data: [{ id: `demo-activity-${project.key}`, workspaceId: workspace.id, actorId: users[0]!.id, entityType: 'task', entityId: task.id, action: 'created', metadata: { title: task.title } }],
          skipDuplicates: true,
        });
      }
    }
  }
  console.info(`Seeded ${users.length} users, 1 workspace, ${projects.length} projects and 40 tasks.`);
}

main().finally(async () => prisma.$disconnect());
