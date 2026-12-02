import { useCallback, useEffect, useRef, useState } from 'react';
import { AccountGate } from './features/account/AccountGate';
import { supabase } from './features/account/client';
import { Sparkles } from 'lucide-react';
import { AppShell, type View } from './components/AppShell';
import { Workspace } from './pages/Workspace';
import { Wardrobe } from './pages/Wardrobe';
import type { EquippedItems } from './components/Mascot';
import { FocusRoom } from './pages/FocusRoom';
import { Dialog } from './components/Dialog';
import { TaskDialog } from './features/tasks/TaskDialog';
import type { Task, Status } from './features/tasks/model';
import { purchaseItem } from './features/wardrobe/progression';
import { useTimer } from './hooks/useTimer';
import { appConfig, sessionReward, type ItemId } from './config';
import {
  deleteTask,
  moveTask as moveTaskToStatus,
  saveTask,
} from './features/tasks/operations';
export function App() {
  return (
    <AccountGate>
      {(userId) => <WorkspaceApp key={userId ?? 'local'} userId={userId} />}
    </AccountGate>
  );
}
function WorkspaceApp({ userId }: { userId: string | null }) {
  const [equippedItems, setEquippedItems] = useState<EquippedItems>({});
  const [view, setView] = useState<View>('workspace');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [points, setPoints] = useState(0);
  const [xp, setXp] = useState(0);
  const [ownedItemIds, setOwnedItemIds] = useState<ItemId[]>(['jersey']);
  const [celebrate, setCelebrate] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>();
  const [deletingTask, setDeletingTask] = useState<Task>();
  const [modal, setModal] = useState(false);
  const [night, setNight] = useState(false);
  const [notice, setNotice] = useState('');
  const [dataLoading, setDataLoading] = useState(!!userId);
  const [dataError, setDataError] = useState('');
  const [loaded, setLoaded] = useState(!userId);
  const [retryAction, setRetryAction] = useState<{
    name: string;
    args: Record<string, unknown>;
  }>();
  const queue = useRef(Promise.resolve());
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const load = useCallback(async () => {
    if (!supabase || !userId) return;
    const init = await supabase.rpc('ensure_progress');
    if (init.error) throw init.error;
    const [progress, taskRows] = await Promise.all([
      supabase.from('progress').select('*').eq('user_id', userId).single(),
      supabase.from('tasks').select('*').eq('user_id', userId),
    ]);
    if (progress.error) throw progress.error;
    if (taskRows.error) throw taskRows.error;
    setLoaded(true);
    setPoints(progress.data.points);
    setXp(progress.data.xp);
    setOwnedItemIds(progress.data.owned);
    setEquippedItems(progress.data.equipped);
    setTasks(
      taskRows.data.map((row) => ({
        id: row.id,
        title: row.title,
        notes: row.notes ?? undefined,
        subject: row.subject,
        status: row.status,
        rewarded: row.rewarded,
        dueDate: row.due_date ?? undefined,
      })),
    );
  }, [userId]);
  useEffect(() => {
    let active = true;
    if (userId)
      void load()
        .catch((error: Error) => {
          if (active) setDataError(error.message);
        })
        .finally(() => {
          if (active) setDataLoading(false);
        });
    return () => {
      active = false;
    };
  }, [userId, load]);
  const mutate = useCallback(
    (name: string, args: Record<string, unknown>) => {
      if (!supabase || !userId) return;
      const client = supabase;
      queue.current = queue.current.then(async () => {
        if (!active.current) return;
        const { data: sessionData } = await client.auth.getSession();
        if (!active.current || sessionData.session?.user.id !== userId) return;
        setDataError('');
        const { error } = await client.rpc(name, { ...args, p_user: userId });
        if (!active.current) return;
        if (error) {
          setRetryAction({ name, args });
          setDataError(`Could not save: ${error.message}`);
          return;
        }
        setRetryAction(undefined);
        if (name === 'complete_session')
          setNotice(`Session complete. You earned ${args.p_minutes} points.`);
        try {
          await load();
        } catch (error) {
          setDataError(
            `Saved, but could not refresh: ${(error as Error).message}`,
          );
        }
      });
    },
    [userId, load],
  );
  const reward = useCallback((amount: number) => {
    setPoints((points) => points + amount);
    setCelebrate(true);
  }, []);
  const completeSession = useCallback(
    (seconds: number) => {
      const earned = sessionReward(seconds);
      if (userId)
        void mutate('complete_session', {
          p_id: crypto.randomUUID(),
          p_minutes: Math.floor(seconds / 60),
        });
      else reward(earned);
      setNotice(
        userId
          ? 'Session complete. Saving your points…'
          : `Session complete. Take a breath — you earned ${earned} points.`,
      );
    },
    [reward, userId, mutate],
  );
  const timer = useTimer(completeSession);
  const closeDialog = useCallback(() => setModal(false), []);
  useEffect(() => {
    if (!celebrate) return;
    const timeout = setTimeout(() => setCelebrate(false), 3600);
    return () => clearTimeout(timeout);
  }, [celebrate]);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(''), 5000);
    return () => clearTimeout(timeout);
  }, [notice]);
  const moveTask = (task: Task, status: Status) => {
    if (userId) {
      void mutate('move_task', { p_id: task.id, p_status: status });
      return;
    }
    const result = moveTaskToStatus(tasks, task.id, status);
    setTasks(result.tasks);
    if (result.xp) {
      setXp((xp) => xp + result.xp);
      setCelebrate(true);
    }
  };
  if (dataLoading)
    return <main className="account-screen">Loading your progress…</main>;
  if (dataError && !loaded)
    return (
      <main className="account-screen" role="alert">
        {dataError}{' '}
        <button
          onClick={() => {
            setDataLoading(true);
            setDataError('');
            void load()
              .catch((error: Error) => setDataError(error.message))
              .finally(() => setDataLoading(false));
          }}
        >
          Retry
        </button>
      </main>
    );
  return (
    <>
      {dataError && (
        <div className="account-bar" role="alert">
          {dataError}
          {retryAction && (
            <button onClick={() => mutate(retryAction.name, retryAction.args)}>
              Retry save
            </button>
          )}
        </div>
      )}
      <AppShell
        view={view}
        onNavigate={setView}
        running={timer.running}
        points={points}
      >
        {view === 'workspace' ? (
          <Workspace
            equippedItems={equippedItems}
            tasks={tasks}
            celebrate={celebrate}
            onMove={moveTask}
            onDelete={(id) =>
              setDeletingTask(tasks.find((task) => task.id === id))
            }
            onAdd={() => {
              setEditingTask(undefined);
              setModal(true);
            }}
            onEdit={(task) => {
              setEditingTask(task);
              setModal(true);
            }}
          />
        ) : view === 'focus' ? (
          <FocusRoom
            equippedItems={equippedItems}
            timer={timer}
            night={night}
            onToggleNight={() => setNight((night) => !night)}
            celebrate={celebrate}
          />
        ) : (
          <Wardrobe
            equippedItems={equippedItems}
            onEquip={(items) => {
              if (userId) {
                const slot = (['outfit', 'neck', 'head'] as const).find(
                  (key) => items[key] !== equippedItems[key],
                );
                if (slot)
                  void mutate('equip_item', {
                    p_slot: slot,
                    p_item: items[slot] ?? null,
                  });
              } else setEquippedItems(items);
            }}
            points={points}
            xp={xp}
            ownedItemIds={ownedItemIds}
            onPurchase={(id) => {
              if (userId) {
                void mutate('purchase_item', { p_item: id });
                return;
              }
              const result = purchaseItem(points, xp, ownedItemIds, id);
              setPoints(result.points);
              setOwnedItemIds(result.ownedItemIds);
            }}
          />
        )}
      </AppShell>
      {modal && (
        <TaskDialog
          task={editingTask}
          onCreate={(task) => {
            if (userId) {
              void mutate('save_task', {
                p_id: task.id,
                p_title: task.title,
                p_notes: task.notes ?? null,
                p_subject: task.subject,
                p_status: task.status,
                p_due_date: task.dueDate ?? null,
                p_create: !editingTask,
              });
              return;
            }
            setTasks((tasks) => saveTask(tasks, task));
            if (!editingTask && task.status === 'done') {
              setXp((xp) => xp + appConfig.rewards.task);
              setCelebrate(true);
            }
          }}
          onClose={closeDialog}
        />
      )}
      {deletingTask && (
        <Dialog
          titleId="delete-title"
          onClose={() => setDeletingTask(undefined)}
        >
          <h2 id="delete-title">Delete task?</h2>
          <p className="delete-message">
            “{deletingTask.title}” and its notes will be removed. This cannot be
            undone.
          </p>
          <div className="dialog-actions">
            <button
              autoFocus
              className="secondary"
              onClick={() => setDeletingTask(undefined)}
            >
              Keep task
            </button>
            <button
              className="primary danger"
              onClick={() => {
                if (userId)
                  void mutate('delete_task', { p_id: deletingTask.id });
                else setTasks((tasks) => deleteTask(tasks, deletingTask.id));
                setDeletingTask(undefined);
              }}
            >
              Delete task
            </button>
          </div>
        </Dialog>
      )}
      {notice && (
        <div className="toast" role="status">
          <Sparkles size={18} />
          {notice}
        </div>
      )}
    </>
  );
}
