import { useEffect, useState } from 'react';
import {
  createTodo,
  deleteTodo,
  fetchTodos,
  updateTodo,
} from './api/todos.js';
import { TodoItem } from './components/TodoItem.jsx';

export default function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadTodos();
  }, []);

  async function loadTodos() {
    try {
      setLoading(true);
      setError('');
      const data = await fetchTodos();
      setTodos(data);
    } catch (err) {
      setError(err.message || 'Could not load todos.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    try {
      setSubmitting(true);
      setError('');
      const created = await createTodo(trimmed);
      setTodos((prev) => [created, ...prev]);
      setTitle('');
    } catch (err) {
      setError(err.message || 'Failed to add todo.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(todo) {
    try {
      setError('');
      const updated = await updateTodo(todo.id, { completed: !todo.completed });
      setTodos((prev) => prev.map((t) => (t.id === todo.id ? updated : t)));
    } catch (err) {
      setError(err.message || 'Failed to update todo.');
    }
  }

  async function handleRename(id, newTitle) {
    try {
      setError('');
      const updated = await updateTodo(id, { title: newTitle });
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err) {
      setError(err.message || 'Failed to rename todo.');
    }
  }

  async function handleDelete(id) {
    try {
      setError('');
      await deleteTodo(id);
      setTodos((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete todo.');
    }
  }

  const visibleTodos = todos.filter((todo) => {
    if (filter === 'active') return !todo.completed;
    if (filter === 'completed') return todo.completed;
    return true;
  });

  const remainingCount = todos.filter((t) => !t.completed).length;

  return (
    <main className="page">
      <section className="card">
        <header className="header">
          <div>
            <span className="badge">React + Node + MySQL</span>
            <h1>Todo List</h1>
            <p className="subtitle">
              Containerized full-stack starter built for learning Docker.
            </p>
          </div>
          <div className="stats">
            <strong>{remainingCount}</strong>
            <span>remaining</span>
          </div>
        </header>

        <form className="add-form" onSubmit={handleAdd}>
          <input
            type="text"
            placeholder="What needs to be done?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={255}
            disabled={submitting}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || !title.trim()}
          >
            {submitting ? 'Adding...' : 'Add Todo'}
          </button>
        </form>

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn-sm btn-ghost" onClick={loadTodos}>
              Retry
            </button>
          </div>
        )}

        <div className="toolbar">
          <div className="filters" role="group" aria-label="Filter todos">
            {['all', 'active', 'completed'].map((tab) => (
              <button
                key={tab}
                type="button"
                className={`filter-btn ${filter === tab ? 'active' : ''}`}
                onClick={() => setFilter(tab)}
              >
                {tab[0].toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
          <span className="total-count">{todos.length} total</span>
        </div>

        {loading ? (
          <p className="empty-state">Loading todos from MySQL...</p>
        ) : visibleTodos.length === 0 ? (
          <p className="empty-state">
            {todos.length === 0
              ? 'No todos yet. Add your first task above!'
              : `No ${filter} todos.`}
          </p>
        ) : (
          <ul className="todo-list">
            {visibleTodos.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onToggle={handleToggle}
                onRename={handleRename}
                onDelete={handleDelete}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

