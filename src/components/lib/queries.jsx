/**
 * Centralized Query Configuration & Hooks
 * 
 * This file solves the root cause of inconsistent data fetching patterns
 * by providing standardized query keys, stale times, and reusable hooks.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { uniqBy } from 'lodash';
import { STALE_TIMES } from './constants';

// ============================================
// QUERY KEY FACTORY
// ============================================
// Centralized query keys prevent typos and ensure consistency
export const queryKeys = {
    // Tasks
    tasks: {
        all: ['tasks'],
        inbox: () => ['tasks', 'inbox'],
        calendar: () => ['tasks', 'calendar'],
        byProject: (projectId) => ['tasks', 'project', projectId],
        byStatus: (status) => ['tasks', 'status', status],
    },
    // Projects
    projects: {
        all: ['projects'],
        byId: (id) => ['projects', id],
    },
    // Contexts
    contexts: {
        all: ['contexts'],
    },
    // User
    user: {
        current: ['user', 'current'],
        preferences: ['user', 'preferences'],
    },
    // Sidebar
    sidebar: {
        counts: ['sidebar-counts'],
    },
    // Sprints
    sprints: {
        all: ['sprints'],
        sessions: ['sprint-sessions'],
    },
    // Music
    music: {
        preferences: ['music-preferences'],
    },
};

// ============================================
// SHARED DATA FETCHING HOOKS
// ============================================

/**
 * Hook to get current authenticated user
 * Caches user data to avoid repeated auth calls
 */
export function useCurrentUser() {
    return useQuery({
        queryKey: queryKeys.user.current,
        queryFn: () => base44.auth.me(),
        staleTime: STALE_TIMES.USER,
        retry: 2,
    });
}

/**
 * Hook to fetch all tasks for current user (created + assigned)
 * Automatically deduplicates and filters deleted tasks
 */
export function useUserTasks(options = {}) {
    const { select, enabled = true } = options;
    
    return useQuery({
        queryKey: queryKeys.tasks.all,
        queryFn: async () => {
            const user = await base44.auth.me();
            const [createdTasks, assignedTasks] = await Promise.all([
                base44.entities.Task.filter({ created_by: user.email }),
                base44.entities.Task.filter({ assigned_to: user.email })
            ]);
            // Deduplicate by ID
            return uniqBy([...createdTasks, ...assignedTasks], 'id');
        },
        staleTime: STALE_TIMES.TASKS,
        retry: 2,
        select: select || ((data) => data.filter(t => !t.deleted_at)),
        enabled,
    });
}

/**
 * Hook to fetch inbox tasks specifically
 */
export function useInboxTasks(options = {}) {
    const { sortBy = 'newest', filterPriority = 'all' } = options;
    
    return useUserTasks({
        select: (tasks) => {
            let filtered = tasks.filter(t => t.status === 'inbox' && !t.deleted_at);
            
            if (filterPriority !== 'all') {
                filtered = filtered.filter(t => t.priority === filterPriority);
            }

            return filtered.sort((a, b) => {
                if (sortBy === 'newest') return new Date(b.created_date) - new Date(a.created_date);
                if (sortBy === 'oldest') return new Date(a.created_date) - new Date(b.created_date);
                if (sortBy === 'priority') {
                    const pMap = { critical: 3, high: 2, medium: 1, low: 0 };
                    return (pMap[b.priority] || 0) - (pMap[a.priority] || 0);
                }
                return 0;
            });
        },
    });
}

/**
 * Hook to fetch user's projects
 */
export function useUserProjects(options = {}) {
    const { enabled = true } = options;
    
    return useQuery({
        queryKey: queryKeys.projects.all,
        queryFn: async () => {
            const user = await base44.auth.me();
            return base44.entities.Project.filter({ created_by: user.email });
        },
        staleTime: STALE_TIMES.PROJECTS,
        retry: 2,
        enabled,
    });
}

/**
 * Hook to fetch user's contexts
 */
export function useUserContexts(options = {}) {
    const { enabled = true } = options;
    
    return useQuery({
        queryKey: queryKeys.contexts.all,
        queryFn: async () => {
            const user = await base44.auth.me();
            return base44.entities.Context.filter({ created_by: user.email });
        },
        staleTime: STALE_TIMES.CONTEXTS,
        retry: 2,
        enabled,
    });
}

// ============================================
// SHARED MUTATIONS
// ============================================

/**
 * Hook for task mutations (create, update, delete)
 */
export function useTaskMutations() {
    const queryClient = useQueryClient();
    
    const invalidateTasks = () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
        queryClient.invalidateQueries({ queryKey: queryKeys.sidebar.counts });
    };
    
    const createTask = useMutation({
        mutationFn: (data) => base44.entities.Task.create(data),
        onSuccess: invalidateTasks,
    });
    
    const updateTask = useMutation({
        mutationFn: async ({ id, updates }) => {
            if (updates.status === 'done') {
                return base44.functions.invoke('handleTaskCompletion', { taskId: id, status: 'done' });
            }
            return base44.entities.Task.update(id, updates);
        },
        onSuccess: invalidateTasks,
    });
    
    const deleteTask = useMutation({
        mutationFn: (id) => base44.entities.Task.update(id, { deleted_at: new Date().toISOString() }),
        onSuccess: invalidateTasks,
    });
    
    return { createTask, updateTask, deleteTask };
}

/**
 * Hook for project mutations
 */
export function useProjectMutations() {
    const queryClient = useQueryClient();
    
    const invalidateProjects = () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
    };
    
    const createProject = useMutation({
        mutationFn: (data) => base44.entities.Project.create(data),
        onSuccess: invalidateProjects,
    });
    
    const updateProject = useMutation({
        mutationFn: ({ id, updates }) => base44.entities.Project.update(id, updates),
        onSuccess: invalidateProjects,
    });
    
    const deleteProject = useMutation({
        mutationFn: (id) => base44.entities.Project.delete(id),
        onSuccess: invalidateProjects,
    });
    
    return { createProject, updateProject, deleteProject };
}