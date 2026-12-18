import express from 'express';

/**
 * Build the /api/todos router with an injected database query interface
 * so route handlers remain clean and easily unit-testable.
 */
export function createTodosRouter(dbPool) {
  const router = express.Router();

  router.get('/', async (_req, res, next) => {
    try {
      const [rows] = await dbPool.query(
        'SELECT id, title, completed, created_at, updated_at FROM todos ORDER BY created_at DESC, id DESC'
      );
      res.json(
        rows.map((row) => ({
          ...row,
          completed: Boolean(row.completed),
        }))
      );
    } catch (error) {
      next(error);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      if (!title) {
        return res.status(400).json({ error: 'Title is required.' });
      }
      if (title.length > 255) {
        return res
          .status(400)
          .json({ error: 'Title must be 255 characters or fewer.' });
      }

      const [result] = await dbPool.execute(
        'INSERT INTO todos (title, completed) VALUES (?, ?)',
        [title, false]
      );
      const [rows] = await dbPool.execute(
        'SELECT id, title, completed, created_at, updated_at FROM todos WHERE id = ?',
        [result.insertId]
      );

      const created = rows[0];
      return res.status(201).json({
        ...created,
        completed: Boolean(created.completed),
      });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid todo id.' });
      }

      const updates = [];
      const values = [];

      if (req.body?.title !== undefined) {
        const title =
          typeof req.body.title === 'string' ? req.body.title.trim() : '';
        if (!title) {
          return res.status(400).json({ error: 'Title cannot be empty.' });
        }
        if (title.length > 255) {
          return res
            .status(400)
            .json({ error: 'Title must be 255 characters or fewer.' });
        }
        updates.push('title = ?');
        values.push(title);
      }

      if (req.body?.completed !== undefined) {
        if (typeof req.body.completed !== 'boolean') {
          return res
            .status(400)
            .json({ error: 'completed must be a boolean.' });
        }
        updates.push('completed = ?');
        values.push(req.body.completed);
      }

      if (updates.length === 0) {
        return res
          .status(400)
          .json({ error: 'Provide title or completed to update.' });
      }

      values.push(id);
      const [result] = await dbPool.execute(
        `UPDATE todos SET ${updates.join(', ')} WHERE id = ?`,
        values
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Todo not found.' });
      }

      const [rows] = await dbPool.execute(
        'SELECT id, title, completed, created_at, updated_at FROM todos WHERE id = ?',
        [id]
      );

      const updated = rows[0];
      return res.json({
        ...updated,
        completed: Boolean(updated.completed),
      });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid todo id.' });
      }

      const [result] = await dbPool.execute('DELETE FROM todos WHERE id = ?', [
        id,
      ]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Todo not found.' });
      }

      return res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  return router;
}

