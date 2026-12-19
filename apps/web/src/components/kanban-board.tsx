'use client';

import { useMemo, useState } from 'react';
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CalendarDays, GripVertical } from 'lucide-react';
import { positionBetween } from '@teamflow/shared';
import { Badge, Card } from '@/components/ui';
import type { Status, Task } from '@/components/task-list';

const columns: Array<{ status: Status; title: string; tone: string }> = [
  { status: 'BACKLOG', title: 'Backlog', tone: 'bg-cream-dark' },
  { status: 'TODO', title: 'To do', tone: 'bg-cream-dark' },
  { status: 'IN_PROGRESS', title: 'In progress', tone: 'bg-amber/25' },
  { status: 'IN_REVIEW', title: 'In review', tone: 'bg-coral/12' },
  { status: 'DONE', title: 'Done', tone: 'bg-lime/20' },
];

export function KanbanBoard({ tasks, canWrite, onMove }: { tasks: Task[]; canWrite: boolean; onMove: (task: Task, status: Status, position: string) => void }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const roots = useMemo(() => tasks.filter((task) => !task.parentId), [tasks]);
  const active = roots.find((task) => task.id === activeId);
  function endDrag(event: DragEndEvent) {
    setActiveId(null);
    if (!canWrite || !event.over) return;
    const task = roots.find((item) => item.id === String(event.active.id));
    if (!task) return;
    const overId = String(event.over.id);
    const targetStatus = columns.some(({ status }) => status === overId) ? overId as Status : roots.find((item) => item.id === overId)?.status;
    if (!targetStatus) return;
    const siblings = roots.filter((item) => item.status === targetStatus && item.id !== task.id).sort((left, right) => left.position < right.position ? -1 : left.position > right.position ? 1 : 0);
    const foundIndex = siblings.findIndex((item) => item.id === overId);
    const index = columns.some(({ status }) => status === overId) || foundIndex < 0 ? siblings.length : foundIndex;
    onMove(task, targetStatus, positionBetween(siblings[index - 1]?.position ?? null, siblings[index]?.position ?? null));
  }
  return <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={(event) => setActiveId(String(event.active.id))} onDragCancel={() => setActiveId(null)} onDragEnd={endDrag}>
    <div className="-mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 sm:-mx-7 sm:px-7">
      {columns.map((column) => <BoardColumn key={column.status} status={column.status} title={column.title} tone={column.tone} tasks={roots.filter((task) => task.status === column.status)} canWrite={canWrite} />)}
    </div>
    <DragOverlay>{active ? <TaskTile task={active} overlay /> : null}</DragOverlay>
  </DndContext>;
}

function BoardColumn({ status, title, tone, tasks, canWrite }: { status: Status; title: string; tone: string; tasks: Task[]; canWrite: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return <section ref={setNodeRef} aria-label={`${title} tasks`} className={`w-[min(82vw,17rem)] shrink-0 snap-start rounded-[22px] p-3 transition ${isOver ? 'border-2 border-dashed border-lime-hover bg-lime/10' : 'border border-line bg-cream-dark/75'}`}>
    <header className="mb-3 flex items-center justify-between gap-2 px-1"><div className="flex items-center gap-2"><span className={`size-2.5 rounded-full ${tone}`}/><h3 className="text-sm font-bold">{title}</h3></div><Badge variant="outline" className="bg-paper">{tasks.length}</Badge></header>
    <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
      <div className="min-h-32 space-y-2">
        {tasks.map((task) => <SortableTask key={task.id} task={task} canWrite={canWrite}/>)}
        {tasks.length === 0 ? <div className="flex min-h-28 items-center justify-center rounded-2xl border border-dashed border-line bg-paper/50 px-3 text-center text-xs text-muted">Drop a task here</div> : null}
      </div>
    </SortableContext>
  </section>;
}

function SortableTask({ task, canWrite }: { task: Task; canWrite: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id, disabled: !canWrite });
  return <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} {...attributes} {...listeners} className={isDragging ? 'opacity-35' : ''}>
    <TaskTile task={task} />
  </div>;
}

function TaskTile({ task, overlay = false }: { task: Task; overlay?: boolean }) {
  const priorityTone = task.priority === 'URGENT' || task.priority === 'HIGH' ? 'bg-coral' : task.priority === 'MEDIUM' ? 'bg-amber' : 'bg-lime-hover';
  return <Card className={`rounded-2xl border-transparent p-3.5 ${overlay ? 'rotate-2 shadow-[0_16px_36px_rgba(17,17,17,.18)]' : 'shadow-sm'}`}>
    <div className="flex items-start gap-2"><span className={`mt-1.5 size-2 shrink-0 rounded-full ${priorityTone}`} aria-label={`${task.priority.toLowerCase()} priority`}/><p className="min-w-0 flex-1 text-sm font-semibold leading-5">{task.title}</p><GripVertical size={15} className="shrink-0 text-muted" aria-hidden="true"/></div>
    <div className="mt-3 flex flex-wrap items-center gap-1.5">{task.assignee ? <span className="rounded-full bg-cream-dark px-2 py-1 text-[10px] font-semibold text-body">{task.assignee.name ?? task.assignee.email}</span> : null}{task.dueDate ? <Badge variant="outline" className="px-2 py-0.5 text-[10px]"><CalendarDays size={11}/>{new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Badge> : null}{task.subtasks.length ? <Badge variant="lime" className="px-2 py-0.5 text-[10px]">{task.subtasks.filter((subtask) => subtask.status === 'DONE').length}/{task.subtasks.length} subtasks</Badge> : null}</div>
  </Card>;
}
