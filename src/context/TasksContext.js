import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import {
  createMovingTask,
  getTaskStats,
  toggleTaskCompletion,
  updateMovingTask,
} from '../models/movingTask';
import {
  getTasksStorageKey,
  loadUserTasks,
  saveUserTasks,
} from '../services/taskStorage';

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
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [state, dispatch] = useReducer(tasksReducer, initialState);
  const [storageError, setStorageError] = useState(null);

  const storageKey = isAuthenticated ? getTasksStorageKey(user) : null;

  // Tracks which user storage key finished hydrating before allowing writes
  const hydratedKeyRef = useRef(null);
  // Prevents stale async writes from showing outdated state after user switch
  const activeKeyRef = useRef(storageKey);
  activeKeyRef.current = storageKey;

  const reloadTasks = useCallback(async () => {
    if (isAuthLoading) {
      return;
    }

    if (!isAuthenticated || !user) {
      hydratedKeyRef.current = null;
      setStorageError(null);
      dispatch({ type: TASK_ACTIONS.SET_TASKS, payload: [] });
      return;
    }

    const requestKey = getTasksStorageKey(user);
    dispatch({ type: TASK_ACTIONS.SET_LOADING, payload: true });

    const result = await loadUserTasks(user);

    // Ignore stale loads if the user logged out or switched accounts mid-flight
    if (activeKeyRef.current !== requestKey) {
      return;
    }

    hydratedKeyRef.current = requestKey;
    setStorageError(result.ok ? null : result.error);
    dispatch({ type: TASK_ACTIONS.SET_TASKS, payload: result.tasks });
  }, [isAuthLoading, isAuthenticated, user]);

  useEffect(() => {
    reloadTasks();
  }, [reloadTasks]);

  useEffect(() => {
    if (
      !isAuthenticated ||
      !user ||
      !storageKey ||
      hydratedKeyRef.current !== storageKey
    ) {
      return;
    }

    let cancelled = false;
    saveUserTasks(user, state.tasks).then((result) => {
      if (cancelled || activeKeyRef.current !== storageKey) return;
      if (result.ok) {
        setStorageError(null);
      } else {
        setStorageError(result.error);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [state.tasks, isAuthenticated, user, storageKey]);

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

  const clearStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  const stats = useMemo(() => getTaskStats(state.tasks), [state.tasks]);

  const value = useMemo(
    () => ({
      tasks: state.tasks,
      stats,
      isLoading: state.isLoading,
      storageError,
      clearStorageError,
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
      storageError,
      clearStorageError,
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
