import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import {
  createMovingTask,
  createSampleTasks,
  getTaskStats,
  toggleTaskCompletion,
  updateMovingTask,
} from '../models/movingTask';

export const TASK_ACTIONS = {
  SET_TASKS: 'SET_TASKS',
  SET_LOADING: 'SET_LOADING',
  ADD_TASK: 'ADD_TASK',
  UPDATE_TASK: 'UPDATE_TASK',
  DELETE_TASK: 'DELETE_TASK',
  TOGGLE_COMPLETE: 'TOGGLE_COMPLETE',
};

const initialState = {
  tasks: [],
  isLoading: true,
};

export function tasksReducer(state, action) {
  switch (action.type) {
    case TASK_ACTIONS.SET_LOADING:
      return {
        ...state,
        isLoading: Boolean(action.payload),
      };

    case TASK_ACTIONS.SET_TASKS:
      return {
        ...state,
        tasks: Array.isArray(action.payload) ? action.payload : [],
        isLoading: false,
      };

    case TASK_ACTIONS.ADD_TASK: {
      const nextTask = createMovingTask(action.payload);
      return {
        ...state,
        tasks: [...state.tasks, nextTask],
      };
    }

    case TASK_ACTIONS.UPDATE_TASK: {
      const { id, updates } = action.payload || {};
      if (!id) return state;
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === id ? updateMovingTask(task, updates) : task
        ),
      };
    }

    case TASK_ACTIONS.DELETE_TASK: {
      const targetId =
        typeof action.payload === 'string'
          ? action.payload
          : action.payload?.id;
      if (!targetId) return state;
      return {
        ...state,
        tasks: state.tasks.filter((task) => task.id !== targetId),
      };
    }

    case TASK_ACTIONS.TOGGLE_COMPLETE: {
      const targetId =
        typeof action.payload === 'string'
          ? action.payload
          : action.payload?.id;
      if (!targetId) return state;
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === targetId ? toggleTaskCompletion(task) : task
        ),
      };
    }

    default:
      return state;
  }
}

const TasksContext = createContext(null);

export function TasksProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [state, dispatch] = useReducer(tasksReducer, initialState);

  const userKey = user?.id || user?.email || 'guest';
  const tasksStorageKey = `@movingmate/tasks/${userKey}`;
  const moveDateStorageKey = `@movingmate/moveDate/${userKey}`;

  // Track which storage key has finished hydrating before persisting writes
  const hydratedKeyRef = useRef(null);

  const reloadTasks = useCallback(async () => {
    if (!isAuthenticated) {
      hydratedKeyRef.current = null;
      dispatch({ type: TASK_ACTIONS.SET_TASKS, payload: [] });
      return;
    }

    dispatch({ type: TASK_ACTIONS.SET_LOADING, payload: true });
    try {
      const [savedTasksRaw, savedMoveDate] = await Promise.all([
        AsyncStorage.getItem(tasksStorageKey),
        AsyncStorage.getItem(moveDateStorageKey),
      ]);

      if (savedTasksRaw) {
        const parsed = JSON.parse(savedTasksRaw);
        if (Array.isArray(parsed)) {
          hydratedKeyRef.current = tasksStorageKey;
          dispatch({ type: TASK_ACTIONS.SET_TASKS, payload: parsed });
          return;
        }
      }

      const seededTasks = createSampleTasks(savedMoveDate || undefined);
      await AsyncStorage.setItem(tasksStorageKey, JSON.stringify(seededTasks));
      hydratedKeyRef.current = tasksStorageKey;
      dispatch({ type: TASK_ACTIONS.SET_TASKS, payload: seededTasks });
    } catch {
      const fallback = createSampleTasks();
      hydratedKeyRef.current = tasksStorageKey;
      dispatch({ type: TASK_ACTIONS.SET_TASKS, payload: fallback });
    }
  }, [isAuthenticated, tasksStorageKey, moveDateStorageKey]);

  useEffect(() => {
    reloadTasks();
  }, [reloadTasks]);

  useEffect(() => {
    if (!isAuthenticated || hydratedKeyRef.current !== tasksStorageKey) {
      return;
    }
    AsyncStorage.setItem(tasksStorageKey, JSON.stringify(state.tasks)).catch(
      () => {}
    );
  }, [state.tasks, isAuthenticated, tasksStorageKey]);

  const addTask = useCallback((taskInput) => {
    const newTask = createMovingTask(taskInput);
    dispatch({ type: TASK_ACTIONS.ADD_TASK, payload: newTask });
    return newTask;
  }, []);

  const updateTask = useCallback((id, updates) => {
    dispatch({ type: TASK_ACTIONS.UPDATE_TASK, payload: { id, updates } });
  }, []);

  const deleteTask = useCallback((id) => {
    dispatch({ type: TASK_ACTIONS.DELETE_TASK, payload: { id } });
  }, []);

  const toggleComplete = useCallback((id) => {
    dispatch({ type: TASK_ACTIONS.TOGGLE_COMPLETE, payload: { id } });
  }, []);

  const stats = useMemo(() => getTaskStats(state.tasks), [state.tasks]);

  const value = useMemo(
    () => ({
      tasks: state.tasks,
      stats,
      isLoading: state.isLoading,
      dispatch,
      addTask,
      updateTask,
      deleteTask,
      toggleComplete,
      reloadTasks,
    }),
    [
      state.tasks,
      state.isLoading,
      stats,
      addTask,
      updateTask,
      deleteTask,
      toggleComplete,
      reloadTasks,
    ]
  );

  return (
    <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
  );
}

export function useTasks() {
  const context = useContext(TasksContext);
  if (!context) {
    throw new Error('useTasks must be used within a TasksProvider.');
  }
  return context;
}

export default TasksContext;
