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
  createPackingItem,
  getPackingStats,
  toggleFragileStatus,
  togglePackedStatus,
} from '../models/packingItem';
import {
  createBox,
  getBoxStats,
  toggleBoxPackedStatus,
  updateBox as applyBoxUpdate,
} from '../models/boxLabel';
import {
  getPackingStorageKey,
  loadUserPackingItems,
  saveUserPackingItems,
} from '../services/packingStorage';
import {
  getBoxesStorageKey,
  loadUserBoxes,
  saveUserBoxes,
} from '../services/boxStorage';

export const PACKING_ACTIONS = {
  SET_ALL: 'SET_ALL',
  SET_LOADING: 'SET_LOADING',
  ADD_ITEM: 'ADD_ITEM',
  UPDATE_ITEM: 'UPDATE_ITEM',
  DELETE_ITEM: 'DELETE_ITEM',
  TOGGLE_ITEM_PACKED: 'TOGGLE_ITEM_PACKED',
  TOGGLE_ITEM_FRAGILE: 'TOGGLE_ITEM_FRAGILE',
  ADD_BOX: 'ADD_BOX',
  UPDATE_BOX: 'UPDATE_BOX',
  DELETE_BOX: 'DELETE_BOX',
  TOGGLE_BOX_PACKED: 'TOGGLE_BOX_PACKED',
};

const initialState = {
  items: [],
  boxes: [],
  isLoading: true,
};

function updateItemHelper(item, updates = {}) {
  const parsedQty =
    updates.quantity !== undefined ? parseInt(updates.quantity, 10) : item.quantity;
  const safeQty =
    Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : item.quantity;

  return {
    ...item,
    name:
      typeof updates.name === 'string' && updates.name.trim()
        ? updates.name.trim()
        : item.name,
    quantity: safeQty,
    room:
      typeof updates.room === 'string' && updates.room.trim()
        ? updates.room.trim()
        : item.room,
    boxNumber:
      typeof updates.boxNumber === 'string'
        ? updates.boxNumber.trim()
        : item.boxNumber,
    fragile:
      typeof updates.fragile === 'boolean' ? updates.fragile : item.fragile,
    packed: typeof updates.packed === 'boolean' ? updates.packed : item.packed,
    updatedAt: new Date().toISOString(),
  };
}

export function packingReducer(state, action) {
  switch (action.type) {
    case PACKING_ACTIONS.SET_LOADING:
      return { ...state, isLoading: Boolean(action.payload) };

    case PACKING_ACTIONS.SET_ALL:
      return {
        items: Array.isArray(action.payload?.items) ? action.payload.items : [],
        boxes: Array.isArray(action.payload?.boxes) ? action.payload.boxes : [],
        isLoading: false,
      };

    case PACKING_ACTIONS.ADD_ITEM:
      return {
        ...state,
        items: [createPackingItem(action.payload), ...state.items],
      };

    case PACKING_ACTIONS.UPDATE_ITEM: {
      const { id, updates } = action.payload || {};
      if (!id) return state;
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === id ? updateItemHelper(item, updates) : item
        ),
      };
    }

    case PACKING_ACTIONS.DELETE_ITEM: {
      const targetId =
        typeof action.payload === 'string'
          ? action.payload
          : action.payload?.id;
      if (!targetId) return state;
      return {
        ...state,
        items: state.items.filter((item) => item.id !== targetId),
      };
    }

    case PACKING_ACTIONS.TOGGLE_ITEM_PACKED: {
      const targetId =
        typeof action.payload === 'string'
          ? action.payload
          : action.payload?.id;
      if (!targetId) return state;
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === targetId ? togglePackedStatus(item) : item
        ),
      };
    }

    case PACKING_ACTIONS.TOGGLE_ITEM_FRAGILE: {
      const targetId =
        typeof action.payload === 'string'
          ? action.payload
          : action.payload?.id;
      if (!targetId) return state;
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === targetId ? toggleFragileStatus(item) : item
        ),
      };
    }

    case PACKING_ACTIONS.ADD_BOX: {
      const newBox = createBox(action.payload, state.boxes);
      return {
        ...state,
        boxes: [newBox, ...state.boxes],
      };
    }

    case PACKING_ACTIONS.UPDATE_BOX: {
      const { id, updates } = action.payload || {};
      if (!id) return state;
      return {
        ...state,
        boxes: state.boxes.map((box) =>
          box.id === id ? applyBoxUpdate(box, updates) : box
        ),
      };
    }

    case PACKING_ACTIONS.DELETE_BOX: {
      const targetId =
        typeof action.payload === 'string'
          ? action.payload
          : action.payload?.id;
      if (!targetId) return state;
      return {
        ...state,
        boxes: state.boxes.filter((box) => box.id !== targetId),
      };
    }

    case PACKING_ACTIONS.TOGGLE_BOX_PACKED: {
      const targetId =
        typeof action.payload === 'string'
          ? action.payload
          : action.payload?.id;
      if (!targetId) return state;
      return {
        ...state,
        boxes: state.boxes.map((box) =>
          box.id === targetId ? toggleBoxPackedStatus(box) : box
        ),
      };
    }

    default:
      return state;
  }
}

const PackingContext = createContext(null);

export function PackingProvider({ children }) {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [state, dispatch] = useReducer(packingReducer, initialState);
  const [storageError, setStorageError] = useState(null);

  const itemsKey = isAuthenticated ? getPackingStorageKey(user) : null;
  const boxesKey = isAuthenticated ? getBoxesStorageKey(user) : null;
  const sessionKey = isAuthenticated ? `${itemsKey}|${boxesKey}` : null;

  const hydratedKeyRef = useRef(null);
  const activeKeyRef = useRef(sessionKey);
  activeKeyRef.current = sessionKey;

  const reloadPacking = useCallback(async () => {
    if (isAuthLoading) return;

    if (!isAuthenticated || !user) {
      hydratedKeyRef.current = null;
      setStorageError(null);
      dispatch({
        type: PACKING_ACTIONS.SET_ALL,
        payload: { items: [], boxes: [] },
      });
      return;
    }

    const requestKey = `${getPackingStorageKey(user)}|${getBoxesStorageKey(user)}`;
    dispatch({ type: PACKING_ACTIONS.SET_LOADING, payload: true });

    const [itemsResult, boxesResult] = await Promise.all([
      loadUserPackingItems(user),
      loadUserBoxes(user),
    ]);

    if (activeKeyRef.current !== requestKey) return;

    hydratedKeyRef.current = requestKey;
    const errorMsg = itemsResult.error || boxesResult.error || null;
    setStorageError(errorMsg);
    dispatch({
      type: PACKING_ACTIONS.SET_ALL,
      payload: {
        items: itemsResult.items,
        boxes: boxesResult.boxes,
      },
    });
  }, [isAuthLoading, isAuthenticated, user]);

  useEffect(() => {
    reloadPacking();
  }, [reloadPacking]);

  useEffect(() => {
    if (
      !isAuthenticated ||
      !user ||
      !sessionKey ||
      hydratedKeyRef.current !== sessionKey
    ) {
      return;
    }

    let cancelled = false;
    saveUserPackingItems(user, state.items).then((res) => {
      if (cancelled || activeKeyRef.current !== sessionKey) return;
      if (!res.ok) setStorageError(res.error);
    });
    return () => {
      cancelled = true;
    };
  }, [state.items, isAuthenticated, user, sessionKey]);

  useEffect(() => {
    if (
      !isAuthenticated ||
      !user ||
      !sessionKey ||
      hydratedKeyRef.current !== sessionKey
    ) {
      return;
    }

    let cancelled = false;
    saveUserBoxes(user, state.boxes).then((res) => {
      if (cancelled || activeKeyRef.current !== sessionKey) return;
      if (!res.ok) setStorageError(res.error);
    });
    return () => {
      cancelled = true;
    };
  }, [state.boxes, isAuthenticated, user, sessionKey]);

  const addItem = useCallback((itemInput) => {
    const item = createPackingItem(itemInput);
    dispatch({ type: PACKING_ACTIONS.ADD_ITEM, payload: item });
    return item;
  }, []);

  const updateItem = useCallback((id, updates) => {
    dispatch({ type: PACKING_ACTIONS.UPDATE_ITEM, payload: { id, updates } });
  }, []);

  const deleteItem = useCallback((id) => {
    dispatch({ type: PACKING_ACTIONS.DELETE_ITEM, payload: id });
  }, []);

  const toggleItemPacked = useCallback((id) => {
    dispatch({ type: PACKING_ACTIONS.TOGGLE_ITEM_PACKED, payload: id });
  }, []);

  const toggleItemFragile = useCallback((id) => {
    dispatch({ type: PACKING_ACTIONS.TOGGLE_ITEM_FRAGILE, payload: id });
  }, []);

  const addBox = useCallback((boxInput) => {
    dispatch({ type: PACKING_ACTIONS.ADD_BOX, payload: boxInput });
  }, []);

  const updateBox = useCallback((id, updates) => {
    dispatch({ type: PACKING_ACTIONS.UPDATE_BOX, payload: { id, updates } });
  }, []);

  const deleteBox = useCallback((id) => {
    dispatch({ type: PACKING_ACTIONS.DELETE_BOX, payload: id });
  }, []);

  const toggleBoxPacked = useCallback((id) => {
    dispatch({ type: PACKING_ACTIONS.TOGGLE_BOX_PACKED, payload: id });
  }, []);

  const clearStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  const itemStats = useMemo(() => getPackingStats(state.items), [state.items]);
  const boxStats = useMemo(() => getBoxStats(state.boxes), [state.boxes]);
  const overallStats = useMemo(() => {
    const total = itemStats.totalItems + boxStats.totalBoxes;
    const completed = itemStats.packedItems + boxStats.packedBoxes;
    const progress = total > 0 ? completed / total : 0;
    return {
      total,
      completed,
      remaining: total - completed,
      progress,
      percent: Math.round(progress * 100),
    };
  }, [itemStats, boxStats]);

  const value = useMemo(
    () => ({
      items: state.items,
      boxes: state.boxes,
      itemStats,
      boxStats,
      overallStats,
      isLoading: state.isLoading,
      storageError,
      clearStorageError,
      reloadPacking,
      addItem,
      updateItem,
      deleteItem,
      toggleItemPacked,
      toggleItemFragile,
      addBox,
      updateBox,
      deleteBox,
      toggleBoxPacked,
    }),
    [
      state.items,
      state.boxes,
      state.isLoading,
      itemStats,
      boxStats,
      overallStats,
      storageError,
      clearStorageError,
      reloadPacking,
      addItem,
      updateItem,
      deleteItem,
      toggleItemPacked,
      toggleItemFragile,
      addBox,
      updateBox,
      deleteBox,
      toggleBoxPacked,
    ]
  );

  return (
    <PackingContext.Provider value={value}>{children}</PackingContext.Provider>
  );
}

export function usePacking() {
  const context = useContext(PackingContext);
  if (!context) {
    throw new Error('usePacking must be used within a PackingProvider.');
  }
  return context;
}

export default PackingContext;
