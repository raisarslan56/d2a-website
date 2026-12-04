import { sqliteTable, text } from 'drizzle-orm/sqlite-core';
export const inquiries = sqliteTable('inquiries', {
  id:text('id').primaryKey(), name:text('name').notNull(),email:text('email').notNull(),company:text('company').notNull(),
  services:text('services').notNull(), description:text('description').notNull(),timeline:text('timeline').notNull(),
  budget:text('budget').notNull(),createdAt:text('created_at').notNull(),
  emailStatus:text('email_status').notNull().default(''),
});

import { integer } from 'drizzle-orm/sqlite-core';
export const portfolioProjects = sqliteTable('portfolio_projects', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  summary: text('summary').notNull(),
  description: text('description').notNull(),
  organization: text('organization').notNull().default(''),
  tools: text('tools').notNull().default(''),
  outcome: text('outcome').notNull().default(''),
  note: text('note').notNull().default(''),
  steps: text('steps').notNull(),
  chartType: text('chart_type').notNull(),
  chartTitle: text('chart_title').notNull(),
  chartData: text('chart_data').notNull(),
  isSample: integer('is_sample',{mode:'boolean'}).notNull().default(true),
  featured: integer('featured',{mode:'boolean'}).notNull().default(false),
  status: text('status').notNull().default('draft'),
  primaryAssetId: text('primary_asset_id'),
  coverAssetId: text('cover_asset_id'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const portfolioAssets = sqliteTable('portfolio_assets', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull(),
  filename: text('filename').notNull(),
  contentType: text('content_type').notNull(),
  kind: text('kind').notNull(),
  storageKey: text('storage_key').notNull(),
  isPublished: integer('is_published',{mode:'boolean'}).notNull().default(false),
  size: integer('size').notNull(),
  createdAt: text('created_at').notNull(),
});

export const adminUsers = sqliteTable('admin_users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  lastLoginAt: text('last_login_at'),
});

export const adminSessions = sqliteTable('admin_sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  createdAt: text('created_at').notNull(),
  expiresAt: text('expires_at').notNull(),
});

export const loginAttempts = sqliteTable('login_attempts', {
  id: text('id').primaryKey(),
  key: text('key').notNull(),
  createdAt: text('created_at').notNull(),
});
