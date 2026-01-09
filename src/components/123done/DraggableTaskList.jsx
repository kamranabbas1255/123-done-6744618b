import React from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import OutlineTaskRow from './OutlineTaskRow';
import { cn } from '@/lib/utils';

export default function DraggableTaskList({
    tasks,
    droppableId,
    onDragEnd,
    onTaskComplete,
    onTaskEdit,
    onTaskDelete,
    onTaskAI,
    onTaskStatusChange,
    emptyMessage = "No tasks"
}) {
    if (!tasks || tasks.length === 0) {
        return (
            <div className="py-8 text-center text-sm text-muted-foreground">
                {emptyMessage}
            </div>
        );
    }

    return (
        <Droppable droppableId={droppableId}>
            {(provided, snapshot) => (
                <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={cn(
                        "min-h-[40px] transition-colors",
                        snapshot.isDraggingOver && "bg-accent/30"
                    )}
                >
                    {tasks.map((task, index) => (
                        <Draggable key={task.id} draggableId={task.id} index={index}>
                            {(provided, snapshot) => (
                                <div
                                    ref={provided.innerRef}
                                    {...provided.draggableProps}
                                    {...provided.dragHandleProps}
                                    className={cn(
                                        snapshot.isDragging && "shadow-lg rounded-lg bg-card border border-border"
                                    )}
                                >
                                    <OutlineTaskRow
                                        task={task}
                                        onComplete={onTaskComplete}
                                        onEdit={onTaskEdit}
                                        onDelete={onTaskDelete}
                                        onAI={onTaskAI}
                                        onStatusChange={onTaskStatusChange}
                                    />
                                </div>
                            )}
                        </Draggable>
                    ))}
                    {provided.placeholder}
                </div>
            )}
        </Droppable>
    );
}