import { useState } from 'react';

export function TodoItem({ todo, onToggle, onRename, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(todo.title);

  async function handleSave(e) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (trimmed !== todo.title) {
      await onRename(todo.id, trimmed);
    }
    setIsEditing(false);
  }

  return (
    <li className={`todo-item ${todo.completed ? 'completed' : ''}`}>
      <label className="todo-check">
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={() => onToggle(todo)}
        />
        <span className="checkmark" aria-hidden="true" />
      </label>

      {isEditing ? (
        <form className="edit-form" onSubmit={handleSave}>
          <input
            className="edit-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={255}
            autoFocus
          />
          <button type="submit" className="btn btn-sm btn-primary">
            Save
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => {
              setDraft(todo.title);
              setIsEditing(false);
            }}
          >
            Cancel
          </button>
        </form>
      ) : (
        <>
          <span
            className="todo-title"
            onDoubleClick={() => {
              setDraft(todo.title);
              setIsEditing(true);
            }}
            title="Double-click to edit"
          >
            {todo.title}
          </span>
          <div className="todo-actions">
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => {
                setDraft(todo.title);
                setIsEditing(true);
              }}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => onDelete(todo.id)}
            >
              Delete
            </button>
          </div>
        </>
      )}
    </li>
  );
}

