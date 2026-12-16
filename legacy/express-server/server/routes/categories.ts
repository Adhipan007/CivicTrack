import { Router } from 'express';
import { db } from '../store';
import { AuthenticatedRequest, authenticate, requireRole, requireString } from '../security';

export const categoriesRouter = Router();

categoriesRouter.get('/', (req, res) => {
  const onlyActive = req.query.active === 'true';
  const categories = db
    .getCategories()
    .filter((c) => (onlyActive ? c.active : true))
    .map((c) => ({
      id: c._id,
      name: c.name,
      description: c.description,
      active: c.active,
      createdAt: c.createdAt,
    }));

  res.json({ success: true, data: categories });
});

categoriesRouter.post(
  '/',
  authenticate,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res) => {
    const name = requireString(req.body?.name);
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const active = req.body?.active !== false;

    if (!name || name.length < 3 || name.length > 80) {
      res.status(400).json({ success: false, message: 'Category name must be between 3 and 80 characters.' });
      return;
    }

    const duplicate = db
      .getCategories()
      .find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (duplicate) {
      res.status(409).json({ success: false, message: 'A category with this name already exists.' });
      return;
    }

    const created = db.insertCategory({
      _id: db.newId('cat'),
      name,
      description,
      active,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      data: {
        id: created._id,
        name: created.name,
        description: created.description,
        active: created.active,
        createdAt: created.createdAt,
      },
    });
  }
);

categoriesRouter.put(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res) => {
    const existing = db.findCategoryById(req.params.id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Category not found.' });
      return;
    }

    const name = requireString(req.body?.name) ?? existing.name;
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : existing.description;
    const active = typeof req.body?.active === 'boolean' ? req.body.active : existing.active;

    const updated = db.updateCategory(existing._id, { name, description, active })!;
    res.json({
      success: true,
      message: 'Category updated successfully.',
      data: {
        id: updated._id,
        name: updated.name,
        description: updated.description,
        active: updated.active,
        createdAt: updated.createdAt,
      },
    });
  }
);

categoriesRouter.delete(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res) => {
    const inUse = db.getReports().some((r) => r.categoryId === req.params.id);
    if (inUse) {
      res.status(409).json({
        success: false,
        message: 'Cannot delete a category referenced by existing reports. Deactivate it instead.',
      });
      return;
    }
    const deleted = db.deleteCategory(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Category not found.' });
      return;
    }
    res.json({ success: true, message: 'Category deleted.' });
  }
);
